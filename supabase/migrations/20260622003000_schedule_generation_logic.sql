-- ScaleXClean - weekly schedule generation logic

alter table public.cleaning_assignments
  alter column student_id drop not null;

alter table public.cleaning_assignments
  drop constraint if exists cleaning_assignments_status_valid;

alter table public.cleaning_assignments
  add constraint cleaning_assignments_status_valid check (
    status in ('scheduled', 'unassigned', 'completed', 'missed', 'excused', 'reassigned')
  );

drop index if exists cleaning_assignments_unique_student_per_schedule_idx;
with duplicated_active_assignments as (
  select
    id,
    row_number() over (
      partition by schedule_id, student_id
      order by assigned_on, created_at, id
    ) as duplicate_position
  from public.cleaning_assignments
  where student_id is not null
    and status in ('scheduled', 'reassigned')
)
update public.cleaning_assignments ca
  set student_id = null,
      status = 'unassigned',
      notes = concat_ws(
        ' ',
        nullif(ca.notes, ''),
        'Aluno removido automaticamente para corrigir duplicidade antiga na mesma escala.'
      )
from duplicated_active_assignments duplicated
where ca.id = duplicated.id
  and duplicated.duplicate_position > 1;

create unique index cleaning_assignments_unique_student_per_schedule_idx
  on public.cleaning_assignments (schedule_id, student_id)
  where student_id is not null
    and status in ('scheduled', 'reassigned');

drop index if exists cleaning_schedules_unique_period_idx;
create unique index cleaning_schedules_unique_period_idx
  on public.cleaning_schedules (starts_on, ends_on);

create or replace function public.get_next_week_start(p_base_date date default current_date)
returns date
language sql
stable
as $$
  select (
    p_base_date
    + (((8 - extract(isodow from p_base_date)::integer) % 7))::integer
  )::date;
$$;

create or replace function public.generate_weekly_cleaning_schedule(
  p_week_start date default public.get_next_week_start(current_date),
  p_force boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_schedule_id uuid;
  v_week_end date;
  v_total_slots integer;
  v_total_students integer;
  v_unassigned_slots integer;
begin
  if extract(isodow from p_week_start)::integer <> 1 then
    raise exception 'A escala deve iniciar em uma segunda-feira. Data recebida: %', p_week_start;
  end if;

  v_week_end := p_week_start + 4;

  select count(*)
    into v_total_slots
  from public.cleaning_locations
  where is_active = true;

  v_total_slots := v_total_slots * 5;

  select count(*)
    into v_total_students
  from public.students
  where is_active = true;

  if v_total_slots <> 45 then
    raise exception 'A geração exige 45 limpezas semanais, mas encontrou %.', v_total_slots;
  end if;

  if v_total_students <> 41 then
    raise exception 'A geração exige 41 alunos ativos, mas encontrou %.', v_total_students;
  end if;

  v_unassigned_slots := v_total_slots - v_total_students;

  if v_unassigned_slots <> 4 then
    raise exception 'A geração exige 4 locais sem responsável, mas calculou %.', v_unassigned_slots;
  end if;

  select id
    into v_schedule_id
  from public.cleaning_schedules
  where starts_on = p_week_start
    and ends_on = v_week_end;

  if v_schedule_id is not null and not p_force then
    return v_schedule_id;
  end if;

  if v_schedule_id is null then
    insert into public.cleaning_schedules (title, starts_on, ends_on, status, notes)
    values (
      'Escala semanal - ' || to_char(p_week_start, 'DD/MM/YYYY'),
      p_week_start,
      v_week_end,
      'published',
      'Gerada automaticamente pelo algoritmo ScaleXClean.'
    )
    returning id into v_schedule_id;
  else
    update public.cleaning_schedules
      set title = 'Escala semanal - ' || to_char(p_week_start, 'DD/MM/YYYY'),
          status = 'published',
          notes = 'Regenerada manualmente pelo algoritmo ScaleXClean.'
    where id = v_schedule_id;

    delete from public.cleaning_assignments
    where schedule_id = v_schedule_id;
  end if;

  with week_days as (
    select (p_week_start + day_offset)::date as assigned_on
    from generate_series(0, 4) as day_offset
  ),
  slots as (
    select
      row_number() over (order by wd.assigned_on, cl.display_order) as slot_number,
      wd.assigned_on,
      cl.id as location_id
    from week_days wd
    cross join public.cleaning_locations cl
    where cl.is_active = true
  ),
  unassigned_slots as (
    select slot_number
    from slots
    order by random()
    limit v_unassigned_slots
  ),
  assignable_slots as (
    select
      row_number() over (order by random()) as assignment_number,
      s.assigned_on,
      s.location_id
    from slots s
    where not exists (
      select 1
      from unassigned_slots us
      where us.slot_number = s.slot_number
    )
  ),
  shuffled_students as (
    select
      row_number() over (order by random()) as assignment_number,
      id as student_id
    from public.students
    where is_active = true
  )
  insert into public.cleaning_assignments (
    schedule_id,
    location_id,
    student_id,
    assigned_on,
    status,
    notes
  )
  select
    v_schedule_id,
    s.location_id,
    st.student_id,
    s.assigned_on,
    'scheduled',
    null
  from assignable_slots s
  join shuffled_students st using (assignment_number)
  union all
  select
    v_schedule_id,
    s.location_id,
    null,
    s.assigned_on,
    'unassigned',
    'Local sem responsável definido automaticamente.'
  from slots s
  join unassigned_slots us using (slot_number);

  return v_schedule_id;
end;
$$;

create extension if not exists pg_cron with schema extensions;

do $$
begin
  if exists (
    select 1
    from pg_extension
    where extname = 'pg_cron'
  ) then
    perform cron.unschedule('generate-weekly-cleaning-schedule');
  end if;
exception
  when others then
    null;
end;
$$;

select cron.schedule(
  'generate-weekly-cleaning-schedule',
  '0 3 * * 0',
  $$select public.generate_weekly_cleaning_schedule(public.get_next_week_start(current_date), false);$$
);
