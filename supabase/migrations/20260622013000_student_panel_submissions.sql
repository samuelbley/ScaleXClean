-- ScaleXClean - student panel submissions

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
      'reassigned'
    )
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

create index if not exists cleaning_submissions_assignment_idx
  on public.cleaning_submissions (assignment_id);

create index if not exists cleaning_submissions_student_idx
  on public.cleaning_submissions (student_id);

create index if not exists cleaning_submissions_submitted_at_idx
  on public.cleaning_submissions (submitted_at desc);

drop trigger if exists set_cleaning_submissions_updated_at on public.cleaning_submissions;
create trigger set_cleaning_submissions_updated_at
  before update on public.cleaning_submissions
  for each row
  execute function public.set_updated_at();

alter table public.cleaning_submissions enable row level security;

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
