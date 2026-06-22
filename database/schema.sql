-- ScaleXClean - Supabase PostgreSQL schema
-- Execute este arquivo no SQL editor do Supabase ou via migration.

create extension if not exists "pgcrypto";

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint students_full_name_not_blank check (length(trim(full_name)) > 0),
  constraint students_full_name_unique unique (full_name)
);

create table if not exists public.cleaning_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  display_order integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cleaning_locations_name_not_blank check (length(trim(name)) > 0),
  constraint cleaning_locations_name_unique unique (name),
  constraint cleaning_locations_display_order_unique unique (display_order),
  constraint cleaning_locations_display_order_positive check (display_order > 0)
);

create table if not exists public.cleaning_schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_on date not null,
  ends_on date not null,
  status text not null default 'draft',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cleaning_schedules_title_not_blank check (length(trim(title)) > 0),
  constraint cleaning_schedules_valid_period check (ends_on >= starts_on),
  constraint cleaning_schedules_status_valid check (
    status in ('draft', 'published', 'completed', 'cancelled')
  )
);

create table if not exists public.cleaning_assignments (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null,
  location_id uuid not null,
  student_id uuid,
  assigned_on date not null,
  status text not null default 'scheduled',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cleaning_assignments_status_valid check (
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
  ),
  constraint cleaning_assignments_schedule_fk foreign key (schedule_id)
    references public.cleaning_schedules (id)
    on update cascade
    on delete cascade,
  constraint cleaning_assignments_location_fk foreign key (location_id)
    references public.cleaning_locations (id)
    on update cascade
    on delete restrict,
  constraint cleaning_assignments_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete restrict,
  constraint cleaning_assignments_unique_slot unique (
    schedule_id,
    location_id,
    assigned_on
  )
);

create table if not exists public.cleaning_attendance_logs (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  status text not null,
  registered_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now(),

  constraint cleaning_attendance_logs_status_valid check (
    status in ('completed', 'missed', 'excused')
  ),
  constraint cleaning_attendance_logs_assignment_fk foreign key (assignment_id)
    references public.cleaning_assignments (id)
    on update cascade
    on delete cascade
);

create table if not exists public.student_absences (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  starts_on date not null,
  ends_on date not null,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint student_absences_valid_period check (ends_on >= starts_on),
  constraint student_absences_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete cascade
);

create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null,
  student_id uuid,
  role text not null,
  full_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint user_profiles_auth_user_unique unique (auth_user_id),
  constraint user_profiles_student_unique unique (student_id),
  constraint user_profiles_full_name_not_blank check (length(trim(full_name)) > 0),
  constraint user_profiles_role_valid check (role in ('admin', 'student')),
  constraint user_profiles_student_role_consistency check (
    (role = 'student' and student_id is not null)
    or (role = 'admin' and student_id is null)
  ),
  constraint user_profiles_auth_user_fk foreign key (auth_user_id)
    references auth.users (id)
    on update cascade
    on delete cascade,
  constraint user_profiles_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete restrict
);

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
  warning_type text not null default 'manual',
  threshold_count integer,
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint student_warnings_reason_not_blank check (length(trim(reason)) > 0),
  constraint student_warnings_severity_valid check (
    severity in ('low', 'medium', 'high')
  ),
  constraint student_warnings_type_valid check (
    warning_type in ('manual', 'absence_threshold')
  ),
  constraint student_warnings_threshold_valid check (
    (warning_type = 'manual' and threshold_count is null)
    or (warning_type = 'absence_threshold' and threshold_count is not null and threshold_count > 0)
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
  student_id uuid,
  assignment_id uuid,
  schedule_id uuid,
  location_id uuid,
  volunteered_on date not null default current_date,
  status text not null default 'available',
  accepted_at timestamptz,
  due_at timestamptz,
  completed_at timestamptz,
  credit_used_at timestamptz,
  removed_absence_assignment_id uuid,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint student_volunteerings_status_valid check (
    status in ('available', 'accepted', 'completed', 'expired', 'cancelled')
  ),
  constraint student_volunteerings_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete cascade,
  constraint student_volunteerings_assignment_fk foreign key (assignment_id)
    references public.cleaning_assignments (id)
    on update cascade
    on delete cascade,
  constraint student_volunteerings_removed_absence_assignment_fk foreign key (
    removed_absence_assignment_id
  )
    references public.cleaning_assignments (id)
    on update cascade
    on delete set null,
  constraint student_volunteerings_schedule_fk foreign key (schedule_id)
    references public.cleaning_schedules (id)
    on update cascade
    on delete set null,
  constraint student_volunteerings_location_fk foreign key (location_id)
    references public.cleaning_locations (id)
    on update cascade
    on delete set null
);

create table if not exists public.cleaning_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  student_id uuid not null,
  description text not null,
  image_path text not null,
  image_size_bytes integer not null,
  image_mime_type text not null,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cleaning_submissions_description_not_blank check (length(trim(description)) > 0),
  constraint cleaning_submissions_image_size_valid check (
    image_size_bytes > 0 and image_size_bytes <= 20971520
  ),
  constraint cleaning_submissions_image_mime_type_valid check (
    image_mime_type in ('image/jpeg', 'image/png', 'image/webp')
  ),
  constraint cleaning_submissions_assignment_fk foreign key (assignment_id)
    references public.cleaning_assignments (id)
    on update cascade
    on delete cascade,
  constraint cleaning_submissions_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete cascade
);

create table if not exists public.cleaning_submission_photos (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null,
  student_id uuid not null,
  assignment_id uuid not null,
  image_path text not null,
  image_size_bytes integer not null,
  image_mime_type text not null,
  uploaded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),

  constraint cleaning_submission_photos_image_path_unique unique (image_path),
  constraint cleaning_submission_photos_image_size_valid check (
    image_size_bytes > 0 and image_size_bytes <= 20971520
  ),
  constraint cleaning_submission_photos_image_mime_type_valid check (
    image_mime_type in ('image/jpeg', 'image/png', 'image/webp')
  ),
  constraint cleaning_submission_photos_submission_fk foreign key (submission_id)
    references public.cleaning_submissions (id)
    on update cascade
    on delete cascade,
  constraint cleaning_submission_photos_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete cascade,
  constraint cleaning_submission_photos_assignment_fk foreign key (assignment_id)
    references public.cleaning_assignments (id)
    on update cascade
    on delete cascade
);

create index if not exists students_active_name_idx
  on public.students (is_active, full_name);

create index if not exists cleaning_locations_active_order_idx
  on public.cleaning_locations (is_active, display_order);

create index if not exists cleaning_schedules_period_idx
  on public.cleaning_schedules (starts_on, ends_on);

create index if not exists cleaning_schedules_status_idx
  on public.cleaning_schedules (status);

create unique index if not exists cleaning_schedules_unique_period_idx
  on public.cleaning_schedules (starts_on, ends_on);

create index if not exists cleaning_assignments_schedule_idx
  on public.cleaning_assignments (schedule_id);

create index if not exists cleaning_assignments_student_date_idx
  on public.cleaning_assignments (student_id, assigned_on);

create index if not exists cleaning_assignments_location_date_idx
  on public.cleaning_assignments (location_id, assigned_on);

create index if not exists cleaning_assignments_status_idx
  on public.cleaning_assignments (status);

create index if not exists cleaning_attendance_logs_assignment_idx
  on public.cleaning_attendance_logs (assignment_id);

create index if not exists student_absences_student_period_idx
  on public.student_absences (student_id, starts_on, ends_on);

create index if not exists user_profiles_role_idx
  on public.user_profiles (role);

create index if not exists user_profiles_student_idx
  on public.user_profiles (student_id);

create index if not exists cleaning_justifications_status_idx
  on public.cleaning_justifications (status);

create index if not exists cleaning_justifications_student_idx
  on public.cleaning_justifications (student_id);

create index if not exists student_warnings_student_idx
  on public.student_warnings (student_id);

create index if not exists student_warnings_issued_at_idx
  on public.student_warnings (issued_at desc);

create unique index if not exists student_warnings_absence_threshold_unique_idx
  on public.student_warnings (student_id, threshold_count)
  where warning_type = 'absence_threshold';

create index if not exists student_volunteerings_student_idx
  on public.student_volunteerings (student_id);

create index if not exists student_volunteerings_date_idx
  on public.student_volunteerings (volunteered_on desc);

create unique index if not exists student_volunteerings_assignment_unique_idx
  on public.student_volunteerings (assignment_id);

create index if not exists student_volunteerings_available_idx
  on public.student_volunteerings (status, due_at);

create index if not exists cleaning_submissions_assignment_idx
  on public.cleaning_submissions (assignment_id);

create index if not exists cleaning_submissions_student_idx
  on public.cleaning_submissions (student_id);

create index if not exists cleaning_submissions_submitted_at_idx
  on public.cleaning_submissions (submitted_at desc);

create index if not exists cleaning_submission_photos_submission_idx
  on public.cleaning_submission_photos (submission_id);

create index if not exists cleaning_submission_photos_student_idx
  on public.cleaning_submission_photos (student_id);

create index if not exists cleaning_submission_photos_assignment_idx
  on public.cleaning_submission_photos (assignment_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_students_updated_at on public.students;
create trigger set_students_updated_at
  before update on public.students
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_cleaning_locations_updated_at on public.cleaning_locations;
create trigger set_cleaning_locations_updated_at
  before update on public.cleaning_locations
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_cleaning_schedules_updated_at on public.cleaning_schedules;
create trigger set_cleaning_schedules_updated_at
  before update on public.cleaning_schedules
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_cleaning_assignments_updated_at on public.cleaning_assignments;
create trigger set_cleaning_assignments_updated_at
  before update on public.cleaning_assignments
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_student_absences_updated_at on public.student_absences;
create trigger set_student_absences_updated_at
  before update on public.student_absences
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_user_profiles_updated_at on public.user_profiles;
create trigger set_user_profiles_updated_at
  before update on public.user_profiles
  for each row
  execute function public.set_updated_at();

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

drop trigger if exists set_cleaning_submissions_updated_at on public.cleaning_submissions;
create trigger set_cleaning_submissions_updated_at
  before update on public.cleaning_submissions
  for each row
  execute function public.set_updated_at();

alter table public.user_profiles enable row level security;

create or replace function public.is_admin()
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
      and role = 'admin'
  );
$$;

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

drop policy if exists "Users can read their own profile" on public.user_profiles;
create policy "Users can read their own profile"
  on public.user_profiles
  for select
  to authenticated
  using (auth.uid() = auth_user_id);

drop policy if exists "Admins can read all profiles" on public.user_profiles;
create policy "Admins can read all profiles"
  on public.user_profiles
  for select
  to authenticated
  using (public.is_admin());

alter table public.students enable row level security;
alter table public.cleaning_locations enable row level security;
alter table public.cleaning_schedules enable row level security;
alter table public.cleaning_assignments enable row level security;
alter table public.cleaning_attendance_logs enable row level security;
alter table public.student_absences enable row level security;
alter table public.cleaning_justifications enable row level security;
alter table public.student_warnings enable row level security;
alter table public.student_volunteerings enable row level security;
alter table public.cleaning_submissions enable row level security;
alter table public.cleaning_submission_photos enable row level security;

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

drop policy if exists "Students can submit their assignments" on public.cleaning_assignments;
create policy "Students can submit their assignments"
  on public.cleaning_assignments
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = cleaning_assignments.student_id
    )
  )
  with check (
    status = 'submitted'
    and exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = cleaning_assignments.student_id
    )
  );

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

drop policy if exists "Students can create their justifications" on public.cleaning_justifications;
create policy "Students can create their justifications"
  on public.cleaning_justifications
  for insert
  to authenticated
  with check (
    status = 'pending'
    and exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = cleaning_justifications.student_id
    )
    and exists (
      select 1
      from public.cleaning_assignments
      where id = cleaning_justifications.assignment_id
        and student_id = cleaning_justifications.student_id
        and status = 'missed'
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

drop policy if exists "Admins can manage submissions" on public.cleaning_submissions;
create policy "Admins can manage submissions"
  on public.cleaning_submissions
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Students can read their submissions" on public.cleaning_submissions;
create policy "Students can read their submissions"
  on public.cleaning_submissions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = cleaning_submissions.student_id
    )
  );

drop policy if exists "Students can create their submissions" on public.cleaning_submissions;
create policy "Students can create their submissions"
  on public.cleaning_submissions
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = cleaning_submissions.student_id
    )
    and exists (
      select 1
      from public.cleaning_assignments
      where id = cleaning_submissions.assignment_id
        and student_id = cleaning_submissions.student_id
    )
  );

drop policy if exists "Admins can manage submission photos" on public.cleaning_submission_photos;
create policy "Admins can manage submission photos"
  on public.cleaning_submission_photos
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Students can read their submission photos" on public.cleaning_submission_photos;
create policy "Students can read their submission photos"
  on public.cleaning_submission_photos
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = cleaning_submission_photos.student_id
    )
  );

drop policy if exists "Students can create their submission photos" on public.cleaning_submission_photos;
create policy "Students can create their submission photos"
  on public.cleaning_submission_photos
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id = cleaning_submission_photos.student_id
    )
    and exists (
      select 1
      from public.cleaning_submissions
      where id = cleaning_submission_photos.submission_id
        and student_id = cleaning_submission_photos.student_id
        and assignment_id = cleaning_submission_photos.assignment_id
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cleaning-submissions',
  'cleaning-submissions',
  false,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types,
    public = false;

drop policy if exists "Students can upload their cleaning images" on storage.objects;
create policy "Students can upload their cleaning images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'cleaning-submissions'
    and exists (
      select 1
      from public.user_profiles
      where auth_user_id = auth.uid()
        and student_id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists "Users can read related cleaning images" on storage.objects;
create policy "Users can read related cleaning images"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'cleaning-submissions'
    and (
      public.is_admin()
      or exists (
        select 1
        from public.user_profiles
        where auth_user_id = auth.uid()
          and student_id::text = (storage.foldername(name))[1]
      )
    )
  );

create or replace function public.get_current_user_profile()
returns table (
  id uuid,
  auth_user_id uuid,
  student_id uuid,
  role text,
  full_name text
)
language sql
security definer
set search_path = public
stable
as $$
  select
    user_profiles.id,
    user_profiles.auth_user_id,
    user_profiles.student_id,
    user_profiles.role,
    user_profiles.full_name
  from public.user_profiles
  where user_profiles.auth_user_id = auth.uid()
  limit 1;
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
    and status in ('missed', 'justification_denied')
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

insert into public.cleaning_locations (name, display_order)
values
  ('Lavanderia / Porta de Entrada', 1),
  ('Área Externa / Águas', 2),
  ('Corredor 3', 3),
  ('Corredor 2', 4),
  ('Corredor 1', 5),
  ('Escadas', 6),
  ('Banheiros / Sala de Estudo', 7),
  ('Hall', 8),
  ('Cozinha', 9)
on conflict (name) do update
set display_order = excluded.display_order,
    is_active = true;

insert into public.students (full_name)
values
  ('Adrian Cailan Friedrich'),
  ('André Ferrera Seco'),
  ('Artur Minussi da Costa'),
  ('Augusto Borges dos Anjos'),
  ('Augusto da Rosa Hamester'),
  ('Benhur Silva de Oliveira'),
  ('Bruno Andres Silveira Pereira'),
  ('Bruno Marques Trojan'),
  ('Carlos Daniel Henckes de Souza'),
  ('Celso Mathias Fabris Espírito Santo'),
  ('Davi Richardt Berger'),
  ('Enzo Arthur Hammes Hendges'),
  ('Fernando Produratti Kemmerich'),
  ('Francisco Toscani Vielmo'),
  ('Gabriel Pedra da Silva'),
  ('Guilherme Willian Carpowiski de Lima'),
  ('Guilherme Worm da Costa'),
  ('Gustavo Carvalho Campos'),
  ('João Arthur Schneider de Oliveira'),
  ('João Gabriel Munhós de Campos'),
  ('João Pedro Porto de Almeida'),
  ('João Vitor Nardes Ssibet'),
  ('Kauã Adolfo Zago'),
  ('Kauã Ariel Siqueira de Almeida'),
  ('Kauê Machado de Munhoz'),
  ('Kaue Schoenfeldt Zimermann'),
  ('Leonidas do Amarante de Assis Brasil'),
  ('Luis Eduardo de Moraes Ferrão'),
  ('Luciano Telles Fagundes Filho'),
  ('Marcos Emanuel Medeiros Gonçalves'),
  ('Mathias Almeida de Siqueira'),
  ('Matheus Almeida de Siqueira'),
  ('Murilo Henrique Gehlen'),
  ('Pedro Machado Barbosa'),
  ('Pedro Sales Nicola'),
  ('Ruan Pablo Ceron Morin'),
  ('Samuel Bley Toniasso'),
  ('Talisson Felipe Bugs'),
  ('Thiago Atzler Pivetta'),
  ('Thiago Leonardo Quiteiro Simon'),
  ('Vinícius Gabriel Müller')
on conflict (full_name) do update
set is_active = true;
