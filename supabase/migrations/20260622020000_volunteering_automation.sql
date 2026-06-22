-- ScaleXClean - volunteering automation

alter table public.student_volunteerings
  alter column student_id drop not null;

alter table public.student_volunteerings
  add column if not exists assignment_id uuid,
  add column if not exists accepted_at timestamptz,
  add column if not exists due_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists credit_used_at timestamptz,
  add column if not exists removed_absence_assignment_id uuid;

alter table public.student_volunteerings
  drop constraint if exists student_volunteerings_status_valid;

alter table public.student_volunteerings
  add constraint student_volunteerings_status_valid check (
    status in ('available', 'accepted', 'completed', 'expired', 'cancelled')
  );

alter table public.student_volunteerings
  drop constraint if exists student_volunteerings_assignment_fk;

alter table public.student_volunteerings
  add constraint student_volunteerings_assignment_fk foreign key (assignment_id)
    references public.cleaning_assignments (id)
    on update cascade
    on delete cascade;

alter table public.student_volunteerings
  drop constraint if exists student_volunteerings_removed_absence_assignment_fk;

alter table public.student_volunteerings
  add constraint student_volunteerings_removed_absence_assignment_fk foreign key (
    removed_absence_assignment_id
  )
    references public.cleaning_assignments (id)
    on update cascade
    on delete set null;

drop index if exists student_volunteerings_assignment_unique_idx;
create unique index student_volunteerings_assignment_unique_idx
  on public.student_volunteerings (assignment_id);

drop index if exists student_volunteerings_available_idx;
create index student_volunteerings_available_idx
  on public.student_volunteerings (status, due_at);

drop index if exists cleaning_assignments_unique_student_per_schedule_idx;

create or replace function public.create_volunteering_opportunity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'unassigned' and new.student_id is null then
    insert into public.student_volunteerings (
      assignment_id,
      schedule_id,
      location_id,
      volunteered_on,
      status,
      notes
    )
    values (
      new.id,
      new.schedule_id,
      new.location_id,
      new.assigned_on,
      'available',
      'Oportunidade criada automaticamente para local sem responsável.'
    )
    on conflict (assignment_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists create_volunteering_opportunity_after_assignment_insert
  on public.cleaning_assignments;
create trigger create_volunteering_opportunity_after_assignment_insert
  after insert on public.cleaning_assignments
  for each row
  execute function public.create_volunteering_opportunity();

create or replace function public.accept_volunteering(p_volunteering_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id uuid;
  v_assignment_id uuid;
begin
  select student_id
    into v_student_id
  from public.user_profiles
  where auth_user_id = auth.uid()
    and role = 'student';

  if v_student_id is null then
    raise exception 'Apenas alunos podem aceitar voluntariados.';
  end if;

  update public.student_volunteerings
    set student_id = v_student_id,
        status = 'accepted',
        accepted_at = now(),
        due_at = now() + interval '24 hours',
        notes = 'Voluntariado aceito pelo aluno.'
  where id = p_volunteering_id
    and status = 'available'
    and student_id is null
  returning assignment_id into v_assignment_id;

  if v_assignment_id is null then
    raise exception 'Voluntariado indisponível.';
  end if;

  update public.cleaning_assignments
    set student_id = v_student_id,
        status = 'scheduled',
        notes = 'Local assumido via voluntariado. Prazo de 24 horas para conclusão.'
  where id = v_assignment_id
    and status = 'unassigned';

  if not found then
    raise exception 'Local indisponível para voluntariado.';
  end if;

  return p_volunteering_id;
end;
$$;

create or replace function public.expire_overdue_volunteerings()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expired_count integer;
begin
  with expired as (
    update public.student_volunteerings
      set status = 'expired',
          notes = 'Voluntariado expirado automaticamente após 24 horas.'
    where status = 'accepted'
      and due_at < now()
    returning assignment_id
  )
  update public.cleaning_assignments ca
    set status = 'unassigned',
        student_id = null,
        notes = 'Voluntariado expirado. Local voltou a ficar sem responsável.'
  from expired
  where ca.id = expired.assignment_id;

  get diagnostics v_expired_count = row_count;
  return v_expired_count;
end;
$$;

create or replace function public.apply_volunteering_credit(p_student_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_completed_credit_ids uuid[];
  v_absence_assignment_id uuid;
begin
  select array_agg(id order by completed_at)
    into v_completed_credit_ids
  from (
    select id, completed_at
    from public.student_volunteerings
    where student_id = p_student_id
      and status = 'completed'
      and credit_used_at is null
    order by completed_at
    limit 3
  ) credits;

  if coalesce(array_length(v_completed_credit_ids, 1), 0) < 3 then
    return;
  end if;

  select id
    into v_absence_assignment_id
  from public.cleaning_assignments
  where student_id = p_student_id
    and status = 'missed'
  order by assigned_on
  limit 1;

  if v_absence_assignment_id is null then
    return;
  end if;

  update public.cleaning_assignments
    set status = 'excused',
        notes = 'Falta removida automaticamente por 3 voluntariados concluídos.'
  where id = v_absence_assignment_id;

  update public.student_volunteerings
    set credit_used_at = now(),
        removed_absence_assignment_id = v_absence_assignment_id
  where id = any(v_completed_credit_ids);
end;
$$;

create or replace function public.complete_volunteering_after_assignment_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id uuid;
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    update public.student_volunteerings
      set status = 'completed',
          completed_at = now(),
          notes = 'Voluntariado concluído e validado.'
    where assignment_id = new.id
      and status = 'accepted'
      and due_at >= now()
    returning student_id into v_student_id;

    if v_student_id is not null then
      perform public.apply_volunteering_credit(v_student_id);
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists complete_volunteering_after_assignment_completion
  on public.cleaning_assignments;
create trigger complete_volunteering_after_assignment_completion
  after update on public.cleaning_assignments
  for each row
  execute function public.complete_volunteering_after_assignment_completion();

create or replace function public.apply_existing_volunteering_credit_after_miss()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'missed'
    and old.status is distinct from 'missed'
    and new.student_id is not null then
    perform public.apply_volunteering_credit(new.student_id);
  end if;

  return new;
end;
$$;

drop trigger if exists apply_existing_volunteering_credit_after_miss
  on public.cleaning_assignments;
create trigger apply_existing_volunteering_credit_after_miss
  after update on public.cleaning_assignments
  for each row
  execute function public.apply_existing_volunteering_credit_after_miss();

do $$
begin
  if exists (
    select 1
    from pg_extension
    where extname = 'pg_cron'
  ) then
    perform cron.unschedule('expire-overdue-volunteerings');
  end if;
exception
  when others then
    null;
end;
$$;

select cron.schedule(
  'expire-overdue-volunteerings',
  '*/15 * * * *',
  $$select public.expire_overdue_volunteerings();$$
);

drop policy if exists "Students can accept volunteerings" on public.student_volunteerings;
drop policy if exists "Students can read available volunteerings" on public.student_volunteerings;
create policy "Students can read available volunteerings"
  on public.student_volunteerings
  for select
  to authenticated
  using (
    status = 'available'
    and public.is_student()
  );

drop policy if exists "Students can accept volunteerings" on public.student_volunteerings;
create policy "Students can accept volunteerings"
  on public.student_volunteerings
  for update
  to authenticated
  using (status = 'available')
  with check (
    status = 'accepted'
    and exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = student_volunteerings.student_id
    )
  );

grant execute on function public.accept_volunteering(uuid) to authenticated;

insert into public.student_volunteerings (
  assignment_id,
  schedule_id,
  location_id,
  volunteered_on,
  status,
  notes
)
select
  ca.id,
  ca.schedule_id,
  ca.location_id,
  ca.assigned_on,
  'available',
  'Oportunidade criada automaticamente para local sem responsável.'
from public.cleaning_assignments ca
where ca.status = 'unassigned'
  and ca.student_id is null
on conflict (assignment_id) do nothing;
