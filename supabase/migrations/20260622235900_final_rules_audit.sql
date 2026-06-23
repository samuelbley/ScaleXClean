-- ScaleXClean - final business rules, audit and production hardening

alter table public.cleaning_assignments
  add column if not exists deadline_start_at timestamptz,
  add column if not exists deadline_end_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancellation_reason text;

alter table public.cleaning_schedules
  add column if not exists revision integer not null default 1,
  add column if not exists generated_by_auth_user_id uuid,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancellation_reason text;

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
      'reassigned',
      'cancelled'
    )
  );

drop index if exists cleaning_schedules_unique_period_idx;
create index if not exists cleaning_schedules_period_history_idx
  on public.cleaning_schedules (starts_on, ends_on, created_at desc);

drop index if exists cleaning_assignments_unique_student_per_schedule_idx;
with duplicated_active_assignments as (
  select
    id,
    row_number() over (
      partition by schedule_id, student_id
      order by
        case status
          when 'submitted' then 1
          when 'scheduled' then 2
          when 'reassigned' then 3
          else 4
        end,
        assigned_on,
        created_at,
        id
    ) as duplicate_position
  from public.cleaning_assignments
  where student_id is not null
    and status in ('scheduled', 'submitted', 'reassigned')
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
    and status in ('scheduled', 'submitted', 'reassigned');

update public.cleaning_assignments
set deadline_start_at = coalesce(
      deadline_start_at,
      ((assigned_on::timestamp + time '12:00') at time zone 'America/Sao_Paulo')
    ),
    deadline_end_at = coalesce(
      deadline_end_at,
      ((assigned_on::timestamp + interval '1 day' + time '12:00') at time zone 'America/Sao_Paulo')
    )
where deadline_start_at is null
   or deadline_end_at is null;

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_auth_user_id uuid,
  actor_profile_id uuid,
  actor_role text,
  action text not null,
  entity_table text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),

  constraint audit_logs_action_not_blank check (length(trim(action)) > 0),
  constraint audit_logs_entity_table_not_blank check (length(trim(entity_table)) > 0)
);

create index if not exists audit_logs_created_at_idx
  on public.audit_logs (created_at desc);

create index if not exists audit_logs_actor_idx
  on public.audit_logs (actor_auth_user_id, created_at desc);

alter table public.audit_logs enable row level security;

drop policy if exists "Admins can read audit logs" on public.audit_logs;
create policy "Admins can read audit logs"
  on public.audit_logs
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Students can create their submissions" on public.cleaning_submissions;
drop policy if exists "Students can create their submission photos" on public.cleaning_submission_photos;
drop policy if exists "Students can accept volunteerings" on public.student_volunteerings;

create or replace function public.write_audit_log(
  p_action text,
  p_entity_table text,
  p_entity_id uuid default null,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid;
  v_role text;
begin
  select id, role
    into v_profile_id, v_role
  from public.user_profiles
  where auth_user_id = auth.uid();

  insert into public.audit_logs (
    actor_auth_user_id,
    actor_profile_id,
    actor_role,
    action,
    entity_table,
    entity_id,
    details
  )
  values (
    auth.uid(),
    v_profile_id,
    v_role,
    p_action,
    p_entity_table,
    p_entity_id,
    coalesce(p_details, '{}'::jsonb)
  );
end;
$$;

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
  v_revision integer;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Apenas administradores podem gerar escalas manualmente.';
  end if;

  if extract(isodow from p_week_start)::integer <> 1 then
    raise exception 'A escala deve iniciar em uma segunda-feira. Data recebida: %', p_week_start;
  end if;

  v_week_end := p_week_start + 4;

  select count(*) * 5
    into v_total_slots
  from public.cleaning_locations
  where is_active = true;

  select count(*)
    into v_total_students
  from public.students
  where is_active = true;

  if v_total_slots <> 45 then
    raise exception 'A geracao exige 45 limpezas semanais, mas encontrou %.', v_total_slots;
  end if;

  if v_total_students <> 41 then
    raise exception 'A geracao exige 41 alunos ativos, mas encontrou %.', v_total_students;
  end if;

  v_unassigned_slots := v_total_slots - v_total_students;

  if v_unassigned_slots <> 4 then
    raise exception 'A geracao exige exatamente 4 locais sem responsavel, mas calculou %.', v_unassigned_slots;
  end if;

  if not p_force then
    select id
      into v_schedule_id
    from public.cleaning_schedules
    where starts_on = p_week_start
      and ends_on = v_week_end
      and status = 'published'
    order by revision desc, created_at desc
    limit 1;

    if v_schedule_id is not null then
      return v_schedule_id;
    end if;
  end if;

  select coalesce(max(revision), 0) + 1
    into v_revision
  from public.cleaning_schedules
  where starts_on = p_week_start
    and ends_on = v_week_end;

  insert into public.cleaning_schedules (
    title,
    starts_on,
    ends_on,
    status,
    notes,
    revision,
    generated_by_auth_user_id
  )
  values (
    'Escala semanal - ' || to_char(p_week_start, 'DD/MM/YYYY') || ' v' || v_revision,
    p_week_start,
    v_week_end,
    'published',
    case when p_force then 'Gerada manualmente mantendo historico anterior.' else 'Gerada automaticamente pelo algoritmo ScaleXClean.' end,
    v_revision,
    auth.uid()
  )
  returning id into v_schedule_id;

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
    deadline_start_at,
    deadline_end_at,
    status,
    notes
  )
  select
    v_schedule_id,
    s.location_id,
    st.student_id,
    s.assigned_on,
    ((s.assigned_on::timestamp + time '12:00') at time zone 'America/Sao_Paulo'),
    ((s.assigned_on::timestamp + interval '1 day' + time '12:00') at time zone 'America/Sao_Paulo'),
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
    ((s.assigned_on::timestamp + time '12:00') at time zone 'America/Sao_Paulo'),
    ((s.assigned_on::timestamp + interval '1 day' + time '12:00') at time zone 'America/Sao_Paulo'),
    'unassigned',
    'Local sem responsavel definido automaticamente.'
  from slots s
  join unassigned_slots us using (slot_number);

  perform public.write_audit_log(
    case when p_force then 'admin_generated_schedule' else 'system_generated_schedule' end,
    'cleaning_schedules',
    v_schedule_id,
    jsonb_build_object('week_start', p_week_start, 'week_end', v_week_end, 'revision', v_revision)
  );

  return v_schedule_id;
end;
$$;

create or replace function public.mark_overdue_cleanings()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  with missed as (
    update public.cleaning_assignments
      set status = 'missed',
          notes = coalesce(notes, 'Falta pendente registrada automaticamente por fim de prazo sem envio.')
    where status = 'scheduled'
      and student_id is not null
      and deadline_end_at <= now()
    returning id
  )
  select count(*) into v_count from missed;

  return v_count;
end;
$$;

create or replace function public.validate_submission_photo_payload(p_photos jsonb)
returns void
language plpgsql
stable
as $$
declare
  v_photo jsonb;
begin
  if jsonb_typeof(p_photos) <> 'array' or jsonb_array_length(p_photos) <> 2 then
    raise exception 'A limpeza deve possuir exatamente 2 fotos.';
  end if;

  for v_photo in select value from jsonb_array_elements(p_photos)
  loop
    if coalesce(v_photo->>'imagePath', '') = '' then
      raise exception 'Caminho da foto ausente.';
    end if;

    if coalesce((v_photo->>'imageSizeBytes')::integer, 0) <= 0
      or (v_photo->>'imageSizeBytes')::integer > 20971520 then
      raise exception 'Cada foto deve ter no maximo 20 MB.';
    end if;

    if coalesce(v_photo->>'imageMimeType', '') not in ('image/jpeg', 'image/png', 'image/webp') then
      raise exception 'Formato de foto invalido.';
    end if;
  end loop;
end;
$$;

create or replace function public.submit_cleaning(
  p_assignment_id uuid,
  p_description text,
  p_photos jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id uuid;
  v_submission_id uuid;
  v_first_photo jsonb;
  v_photo jsonb;
begin
  select student_id
    into v_student_id
  from public.user_profiles
  where auth_user_id = auth.uid()
    and role = 'student';

  if v_student_id is null then
    raise exception 'Apenas alunos podem enviar limpezas.';
  end if;

  if length(trim(coalesce(p_description, ''))) = 0 then
    raise exception 'A descricao da limpeza e obrigatoria.';
  end if;

  perform public.validate_submission_photo_payload(p_photos);

  select value into v_first_photo
  from jsonb_array_elements(p_photos)
  limit 1;

  if not exists (
    select 1
    from public.cleaning_assignments
    where id = p_assignment_id
      and student_id = v_student_id
      and status = 'scheduled'
      and deadline_end_at > now()
  ) then
    raise exception 'Limpeza indisponivel para envio.';
  end if;

  insert into public.cleaning_submissions (
    assignment_id,
    student_id,
    description,
    image_path,
    image_size_bytes,
    image_mime_type
  )
  values (
    p_assignment_id,
    v_student_id,
    p_description,
    v_first_photo->>'imagePath',
    (v_first_photo->>'imageSizeBytes')::integer,
    v_first_photo->>'imageMimeType'
  )
  returning id into v_submission_id;

  for v_photo in select value from jsonb_array_elements(p_photos)
  loop
    insert into public.cleaning_submission_photos (
      submission_id,
      assignment_id,
      student_id,
      image_path,
      image_size_bytes,
      image_mime_type
    )
    values (
      v_submission_id,
      p_assignment_id,
      v_student_id,
      v_photo->>'imagePath',
      (v_photo->>'imageSizeBytes')::integer,
      v_photo->>'imageMimeType'
    );
  end loop;

  update public.cleaning_assignments
    set status = 'submitted',
        notes = p_description
  where id = p_assignment_id;

  perform public.write_audit_log(
    'student_submitted_cleaning',
    'cleaning_submissions',
    v_submission_id,
    jsonb_build_object('assignment_id', p_assignment_id)
  );

  return v_submission_id;
end;
$$;

create or replace function public.validate_cleaning(p_assignment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem validar limpezas.';
  end if;

  update public.cleaning_assignments
    set status = 'completed'
  where id = p_assignment_id
    and status = 'submitted';

  if not found then
    raise exception 'Limpeza nao encontrada ou ainda nao enviada.';
  end if;

  insert into public.cleaning_attendance_logs (assignment_id, status, notes)
  values (p_assignment_id, 'completed', 'Limpeza validada pelo administrador.');

  perform public.write_audit_log('admin_approved_cleaning', 'cleaning_assignments', p_assignment_id);
end;
$$;

create or replace function public.reject_cleaning(p_assignment_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reason text;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem reprovar limpezas.';
  end if;

  v_reason := coalesce(nullif(trim(p_reason), ''), 'Limpeza reprovada pelo administrador.');

  update public.cleaning_assignments
    set status = 'missed',
        notes = v_reason
  where id = p_assignment_id
    and status = 'submitted';

  if not found then
    raise exception 'Limpeza nao encontrada ou ainda nao enviada.';
  end if;

  insert into public.cleaning_attendance_logs (assignment_id, status, notes)
  values (p_assignment_id, 'missed', v_reason);

  perform public.write_audit_log(
    'admin_rejected_cleaning',
    'cleaning_assignments',
    p_assignment_id,
    jsonb_build_object('reason', v_reason)
  );
end;
$$;

create or replace function public.submit_justification(p_assignment_id uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id uuid;
  v_justification_id uuid;
begin
  select student_id
    into v_student_id
  from public.user_profiles
  where auth_user_id = auth.uid()
    and role = 'student';

  if v_student_id is null then
    raise exception 'Apenas alunos podem enviar justificativas.';
  end if;

  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'A justificativa e obrigatoria.';
  end if;

  if not exists (
    select 1
    from public.cleaning_assignments
    where id = p_assignment_id
      and student_id = v_student_id
      and status in ('missed', 'justification_denied')
  ) then
    raise exception 'Falta indisponivel para justificativa.';
  end if;

  insert into public.cleaning_justifications (assignment_id, student_id, reason, status)
  values (p_assignment_id, v_student_id, p_reason, 'pending')
  returning id into v_justification_id;

  perform public.write_audit_log(
    'student_submitted_justification',
    'cleaning_justifications',
    v_justification_id,
    jsonb_build_object('assignment_id', p_assignment_id)
  );

  return v_justification_id;
end;
$$;

create or replace function public.review_justification(
  p_justification_id uuid,
  p_approved boolean,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_assignment_id uuid;
  v_status text;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem revisar justificativas.';
  end if;

  v_status := case when p_approved then 'approved' else 'denied' end;

  update public.cleaning_justifications
    set status = v_status,
        reviewed_by = (
          select id from public.user_profiles where auth_user_id = auth.uid()
        ),
        reviewed_at = now(),
        review_notes = coalesce(p_notes, case when p_approved then 'Justificativa aprovada.' else 'Justificativa rejeitada.' end)
  where id = p_justification_id
    and status = 'pending'
  returning assignment_id into v_assignment_id;

  if v_assignment_id is null then
    raise exception 'Justificativa pendente nao encontrada.';
  end if;

  update public.cleaning_assignments
    set status = case when p_approved then 'excused' else 'justification_denied' end
  where id = v_assignment_id;

  perform public.write_audit_log(
    case when p_approved then 'admin_approved_justification' else 'admin_rejected_justification' end,
    'cleaning_justifications',
    p_justification_id
  );
end;
$$;

create or replace function public.accept_volunteering(p_volunteering_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id uuid;
  v_assignment_id uuid;
  v_schedule_id uuid;
begin
  select student_id
    into v_student_id
  from public.user_profiles
  where auth_user_id = auth.uid()
    and role = 'student';

  if v_student_id is null then
    raise exception 'Apenas alunos podem aceitar voluntariados.';
  end if;

  select assignment_id, schedule_id
    into v_assignment_id, v_schedule_id
  from public.student_volunteerings
  where id = p_volunteering_id
    and status = 'available'
    and student_id is null
  for update;

  if v_assignment_id is null then
    raise exception 'Voluntariado indisponivel.';
  end if;

  if exists (
    select 1
    from public.cleaning_assignments
    where schedule_id = v_schedule_id
      and student_id = v_student_id
      and status <> 'cancelled'
  ) then
    raise exception 'O aluno ja possui uma limpeza nesta semana.';
  end if;

  update public.student_volunteerings
    set student_id = v_student_id,
        status = 'accepted',
        accepted_at = now(),
        due_at = now() + interval '24 hours',
        notes = 'Voluntariado aceito pelo aluno.'
  where id = p_volunteering_id;

  update public.cleaning_assignments
    set student_id = v_student_id,
        status = 'scheduled',
        deadline_start_at = now(),
        deadline_end_at = now() + interval '24 hours',
        notes = 'Local assumido via voluntariado. Prazo de 24 horas para conclusao.'
  where id = v_assignment_id
    and status = 'unassigned';

  perform public.write_audit_log('student_accepted_volunteering', 'student_volunteerings', p_volunteering_id);

  return p_volunteering_id;
end;
$$;

create or replace function public.cancel_my_volunteering(p_volunteering_id uuid)
returns void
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
    raise exception 'Apenas alunos podem desistir de voluntariados.';
  end if;

  select assignment_id
    into v_assignment_id
  from public.student_volunteerings
  where id = p_volunteering_id
    and student_id = v_student_id
    and status = 'accepted'
  for update;

  if v_assignment_id is null then
    raise exception 'Voluntariado aceito nao encontrado.';
  end if;

  if exists (
    select 1
    from public.cleaning_submissions
    where assignment_id = v_assignment_id
  ) then
    raise exception 'Nao e possivel desistir depois de iniciar o envio da limpeza.';
  end if;

  update public.student_volunteerings
    set student_id = null,
        status = 'available',
        accepted_at = null,
        due_at = null,
        notes = 'Voluntariado voltou para a lista apos desistência.'
  where id = p_volunteering_id;

  update public.cleaning_assignments
    set student_id = null,
        status = 'unassigned',
        deadline_start_at = ((assigned_on::timestamp + time '12:00') at time zone 'America/Sao_Paulo'),
        deadline_end_at = ((assigned_on::timestamp + interval '1 day' + time '12:00') at time zone 'America/Sao_Paulo'),
        notes = 'Local sem responsavel apos desistência de voluntariado.'
  where id = v_assignment_id;

  perform public.write_audit_log('student_cancelled_volunteering', 'student_volunteerings', p_volunteering_id);
end;
$$;

create or replace function public.admin_update_assignment(
  p_assignment_id uuid,
  p_student_id uuid default null,
  p_location_id uuid default null,
  p_assigned_on date default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_schedule_id uuid;
  v_new_student_id uuid;
  v_new_location_id uuid;
  v_new_assigned_on date;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem alterar escalas.';
  end if;

  select
    schedule_id,
    coalesce(p_student_id, student_id),
    coalesce(p_location_id, location_id),
    coalesce(p_assigned_on, assigned_on)
  into v_schedule_id, v_new_student_id, v_new_location_id, v_new_assigned_on
  from public.cleaning_assignments
  where id = p_assignment_id
  for update;

  if v_schedule_id is null then
    raise exception 'Limpeza nao encontrada.';
  end if;

  update public.cleaning_assignments
    set student_id = v_new_student_id,
        location_id = v_new_location_id,
        assigned_on = v_new_assigned_on,
        deadline_start_at = ((v_new_assigned_on::timestamp + time '12:00') at time zone 'America/Sao_Paulo'),
        deadline_end_at = ((v_new_assigned_on::timestamp + interval '1 day' + time '12:00') at time zone 'America/Sao_Paulo'),
        status = case when v_new_student_id is null then 'unassigned' else 'scheduled' end,
        notes = 'Escala alterada pelo administrador.'
  where id = p_assignment_id;

  perform public.write_audit_log(
    'admin_updated_assignment',
    'cleaning_assignments',
    p_assignment_id,
    jsonb_build_object('student_id', v_new_student_id, 'location_id', v_new_location_id, 'assigned_on', v_new_assigned_on)
  );
end;
$$;

create or replace function public.admin_cancel_schedule(p_schedule_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem cancelar escalas.';
  end if;

  update public.cleaning_schedules
    set status = 'cancelled',
        cancelled_at = now(),
        cancellation_reason = coalesce(nullif(trim(p_reason), ''), 'Escala cancelada pelo administrador.')
  where id = p_schedule_id;

  update public.cleaning_assignments
    set status = 'cancelled',
        cancelled_at = now(),
        cancellation_reason = coalesce(nullif(trim(p_reason), ''), 'Escala cancelada pelo administrador.')
  where schedule_id = p_schedule_id
    and status not in ('completed', 'missed', 'excused', 'justification_denied');

  perform public.write_audit_log('admin_cancelled_schedule', 'cleaning_schedules', p_schedule_id);
end;
$$;

create or replace function public.admin_regenerate_assignment(p_assignment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_schedule_id uuid;
  v_student_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem regenerar escalas.';
  end if;

  select schedule_id
    into v_schedule_id
  from public.cleaning_assignments
  where id = p_assignment_id
  for update;

  select s.id
    into v_student_id
  from public.students s
  where s.is_active = true
    and not exists (
      select 1
      from public.cleaning_assignments ca
      where ca.schedule_id = v_schedule_id
        and ca.student_id = s.id
        and ca.status <> 'cancelled'
    )
  order by random()
  limit 1;

  update public.cleaning_assignments
    set student_id = v_student_id,
        status = case when v_student_id is null then 'unassigned' else 'scheduled' end,
        notes = 'Local regenerado pelo administrador.'
  where id = p_assignment_id;

  perform public.write_audit_log('admin_regenerated_assignment', 'cleaning_assignments', p_assignment_id);
end;
$$;

create or replace function public.admin_regenerate_day(p_schedule_id uuid, p_assigned_on date)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_assignment record;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem regenerar escalas.';
  end if;

  v_count := 0;

  for v_assignment in
    select id
    from public.cleaning_assignments
    where schedule_id = p_schedule_id
      and assigned_on = p_assigned_on
      and status in ('scheduled', 'unassigned')
  loop
    perform public.admin_regenerate_assignment(v_assignment.id);
    v_count := v_count + 1;
  end loop;

  perform public.write_audit_log(
    'admin_regenerated_day',
    'cleaning_schedules',
    p_schedule_id,
    jsonb_build_object('assigned_on', p_assigned_on, 'count', v_count)
  );

  return v_count;
end;
$$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('generate-weekly-cleaning-schedule');
    perform cron.unschedule('mark-overdue-cleanings');
  end if;
exception
  when others then
    null;
end;
$$;

select cron.schedule(
  'generate-weekly-cleaning-schedule',
  '59 2 * * 1',
  $$select public.generate_weekly_cleaning_schedule(public.get_next_week_start(current_date), false);$$
);

select cron.schedule(
  'mark-overdue-cleanings',
  '*/15 * * * *',
  $$select public.mark_overdue_cleanings();$$
);

grant execute on function public.generate_weekly_cleaning_schedule(date, boolean) to authenticated;
grant execute on function public.submit_cleaning(uuid, text, jsonb) to authenticated;
grant execute on function public.validate_cleaning(uuid) to authenticated;
grant execute on function public.reject_cleaning(uuid, text) to authenticated;
grant execute on function public.submit_justification(uuid, text) to authenticated;
grant execute on function public.review_justification(uuid, boolean, text) to authenticated;
grant execute on function public.accept_volunteering(uuid) to authenticated;
grant execute on function public.cancel_my_volunteering(uuid) to authenticated;
grant execute on function public.admin_update_assignment(uuid, uuid, uuid, date) to authenticated;
grant execute on function public.admin_cancel_schedule(uuid, text) to authenticated;
grant execute on function public.admin_regenerate_assignment(uuid) to authenticated;
grant execute on function public.admin_regenerate_day(uuid, date) to authenticated;
