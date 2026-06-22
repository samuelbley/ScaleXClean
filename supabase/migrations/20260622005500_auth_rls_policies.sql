-- ScaleXClean - role based database access

create or replace function public.is_student()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.user_profiles
    where auth_user_id = auth.uid()
      and role = 'student'
  );
$$;

alter table public.students enable row level security;
alter table public.cleaning_locations enable row level security;
alter table public.cleaning_schedules enable row level security;
alter table public.cleaning_assignments enable row level security;
alter table public.cleaning_attendance_logs enable row level security;
alter table public.student_absences enable row level security;

drop policy if exists "Admins can manage students" on public.students;
create policy "Admins can manage students"
  on public.students
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Students can read their own student record" on public.students;
create policy "Students can read their own student record"
  on public.students
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = students.id
    )
  );

drop policy if exists "Authenticated users can read active locations" on public.cleaning_locations;
create policy "Authenticated users can read active locations"
  on public.cleaning_locations
  for select
  to authenticated
  using (is_active = true);

drop policy if exists "Admins can manage locations" on public.cleaning_locations;
create policy "Admins can manage locations"
  on public.cleaning_locations
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated users can read published schedules" on public.cleaning_schedules;
create policy "Authenticated users can read published schedules"
  on public.cleaning_schedules
  for select
  to authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "Admins can manage schedules" on public.cleaning_schedules;
create policy "Admins can manage schedules"
  on public.cleaning_schedules
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users can read visible assignments" on public.cleaning_assignments;
create policy "Users can read visible assignments"
  on public.cleaning_assignments
  for select
  to authenticated
  using (
    public.is_admin()
    or student_id in (
      select student_id
      from public.user_profiles
      where auth_user_id = auth.uid()
    )
  );

drop policy if exists "Admins can manage assignments" on public.cleaning_assignments;
create policy "Admins can manage assignments"
  on public.cleaning_assignments
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can manage attendance logs" on public.cleaning_attendance_logs;
create policy "Admins can manage attendance logs"
  on public.cleaning_attendance_logs
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Students can read their attendance logs" on public.cleaning_attendance_logs;
create policy "Students can read their attendance logs"
  on public.cleaning_attendance_logs
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.cleaning_assignments ca
      join public.user_profiles up on up.student_id = ca.student_id
      where ca.id = cleaning_attendance_logs.assignment_id
        and up.auth_user_id = auth.uid()
    )
  );

drop policy if exists "Admins can manage student absences" on public.student_absences;
create policy "Admins can manage student absences"
  on public.student_absences
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Students can read their absences" on public.student_absences;
create policy "Students can read their absences"
  on public.student_absences
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = student_absences.student_id
    )
  );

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
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Apenas administradores podem gerar escalas manualmente.';
  end if;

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

revoke all on function public.generate_weekly_cleaning_schedule(date, boolean) from anon;
grant execute on function public.generate_weekly_cleaning_schedule(date, boolean) to authenticated;
