-- ScaleXClean - admin panel support tables

create table if not exists public.cleaning_justifications (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  student_id uuid not null,
  reason text not null,
  status text not null default 'pending',
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cleaning_justifications_reason_not_blank check (length(trim(reason)) > 0),
  constraint cleaning_justifications_status_valid check (
    status in ('pending', 'approved', 'denied')
  ),
  constraint cleaning_justifications_assignment_fk foreign key (assignment_id)
    references public.cleaning_assignments (id)
    on update cascade
    on delete cascade,
  constraint cleaning_justifications_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete cascade,
  constraint cleaning_justifications_reviewer_fk foreign key (reviewed_by)
    references public.user_profiles (id)
    on update cascade
    on delete set null
);

create table if not exists public.student_warnings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  assignment_id uuid,
  reason text not null,
  severity text not null default 'medium',
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint student_warnings_reason_not_blank check (length(trim(reason)) > 0),
  constraint student_warnings_severity_valid check (
    severity in ('low', 'medium', 'high')
  ),
  constraint student_warnings_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete cascade,
  constraint student_warnings_assignment_fk foreign key (assignment_id)
    references public.cleaning_assignments (id)
    on update cascade
    on delete set null
);

create table if not exists public.student_volunteerings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  schedule_id uuid,
  location_id uuid,
  volunteered_on date not null default current_date,
  status text not null default 'registered',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint student_volunteerings_status_valid check (
    status in ('registered', 'approved', 'cancelled')
  ),
  constraint student_volunteerings_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete cascade,
  constraint student_volunteerings_schedule_fk foreign key (schedule_id)
    references public.cleaning_schedules (id)
    on update cascade
    on delete set null,
  constraint student_volunteerings_location_fk foreign key (location_id)
    references public.cleaning_locations (id)
    on update cascade
    on delete set null
);

create index if not exists cleaning_justifications_status_idx
  on public.cleaning_justifications (status);

create index if not exists cleaning_justifications_student_idx
  on public.cleaning_justifications (student_id);

create index if not exists student_warnings_student_idx
  on public.student_warnings (student_id);

create index if not exists student_warnings_issued_at_idx
  on public.student_warnings (issued_at desc);

create index if not exists student_volunteerings_student_idx
  on public.student_volunteerings (student_id);

create index if not exists student_volunteerings_date_idx
  on public.student_volunteerings (volunteered_on desc);

drop trigger if exists set_cleaning_justifications_updated_at on public.cleaning_justifications;
create trigger set_cleaning_justifications_updated_at
  before update on public.cleaning_justifications
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_student_warnings_updated_at on public.student_warnings;
create trigger set_student_warnings_updated_at
  before update on public.student_warnings
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_student_volunteerings_updated_at on public.student_volunteerings;
create trigger set_student_volunteerings_updated_at
  before update on public.student_volunteerings
  for each row
  execute function public.set_updated_at();

alter table public.cleaning_justifications enable row level security;
alter table public.student_warnings enable row level security;
alter table public.student_volunteerings enable row level security;

drop policy if exists "Admins can manage justifications" on public.cleaning_justifications;
create policy "Admins can manage justifications"
  on public.cleaning_justifications
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Students can read their justifications" on public.cleaning_justifications;
create policy "Students can read their justifications"
  on public.cleaning_justifications
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = cleaning_justifications.student_id
    )
  );

drop policy if exists "Admins can manage warnings" on public.student_warnings;
create policy "Admins can manage warnings"
  on public.student_warnings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Students can read their warnings" on public.student_warnings;
create policy "Students can read their warnings"
  on public.student_warnings
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = student_warnings.student_id
    )
  );

drop policy if exists "Admins can manage volunteerings" on public.student_volunteerings;
create policy "Admins can manage volunteerings"
  on public.student_volunteerings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Students can read their volunteerings" on public.student_volunteerings;
create policy "Students can read their volunteerings"
  on public.student_volunteerings
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = student_volunteerings.student_id
    )
  );
