-- ScaleXClean - absence rules and automatic warnings

alter table public.cleaning_assignments
  drop constraint if exists cleaning_assignments_status_valid;

alter table public.cleaning_assignments
  add constraint cleaning_assignments_status_valid check (
    status in (
      'scheduled',
      'submitted',
      'unassigned',
      'completed',
      'missed',
      'excused',
      'justification_denied',
      'reassigned'
    )
  );

alter table public.student_warnings
  add column if not exists warning_type text not null default 'manual',
  add column if not exists threshold_count integer;

alter table public.student_warnings
  drop constraint if exists student_warnings_type_valid;

alter table public.student_warnings
  add constraint student_warnings_type_valid check (
    warning_type in ('manual', 'absence_threshold')
  );

alter table public.student_warnings
  drop constraint if exists student_warnings_threshold_valid;

alter table public.student_warnings
  add constraint student_warnings_threshold_valid check (
    (warning_type = 'manual' and threshold_count is null)
    or (warning_type = 'absence_threshold' and threshold_count is not null and threshold_count > 0)
  );

drop index if exists student_warnings_absence_threshold_unique_idx;
create unique index student_warnings_absence_threshold_unique_idx
  on public.student_warnings (student_id, threshold_count)
  where warning_type = 'absence_threshold';

create or replace function public.apply_absence_warning(p_student_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_valid_absence_count integer;
  v_threshold integer;
begin
  if p_student_id is null then
    return;
  end if;

  select count(*)
    into v_valid_absence_count
  from public.cleaning_assignments
  where student_id = p_student_id
    and status in ('missed', 'justification_denied');

  if v_valid_absence_count < 3 then
    return;
  end if;

  for v_threshold in
    select generate_series(3, (v_valid_absence_count / 3) * 3, 3)
  loop
    insert into public.student_warnings (
      student_id,
      reason,
      severity,
      warning_type,
      threshold_count
    )
    values (
      p_student_id,
      format('Advertencia automatica por atingir %s faltas validas.', v_threshold),
      'high',
      'absence_threshold',
      v_threshold
    )
    on conflict (student_id, threshold_count)
      where warning_type = 'absence_threshold'
    do nothing;
  end loop;
end;
$$;

create or replace function public.apply_absence_warning_after_assignment_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.student_id is not null
    and new.status in ('missed', 'justification_denied') then
    if tg_op = 'INSERT' then
      perform public.apply_absence_warning(new.student_id);
    elsif old.status is distinct from new.status then
      perform public.apply_absence_warning(new.student_id);
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists apply_absence_warning_after_assignment_status
  on public.cleaning_assignments;
drop trigger if exists zz_apply_absence_warning_after_assignment_status
  on public.cleaning_assignments;
create trigger zz_apply_absence_warning_after_assignment_status
  after insert or update on public.cleaning_assignments
  for each row
  execute function public.apply_absence_warning_after_assignment_status();

create or replace function public.prevent_automatic_warning_deletion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.warning_type = 'absence_threshold' then
    raise exception 'Advertencias automaticas por faltas sao permanentes.';
  end if;

  return old;
end;
$$;

drop trigger if exists prevent_automatic_warning_deletion
  on public.student_warnings;
create trigger prevent_automatic_warning_deletion
  before delete on public.student_warnings
  for each row
  execute function public.prevent_automatic_warning_deletion();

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
    and status in ('missed', 'justification_denied')
  order by assigned_on
  limit 1;

  if v_absence_assignment_id is null then
    return;
  end if;

  update public.cleaning_assignments
    set status = 'excused',
        notes = 'Falta removida automaticamente por 3 voluntariados concluidos.'
  where id = v_absence_assignment_id;

  update public.student_volunteerings
    set credit_used_at = now(),
        removed_absence_assignment_id = v_absence_assignment_id
  where id = any(v_completed_credit_ids);
end;
$$;

create or replace function public.apply_existing_volunteering_credit_after_miss()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('missed', 'justification_denied')
    and old.status is distinct from new.status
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

select public.apply_absence_warning(student_id)
from public.students;
