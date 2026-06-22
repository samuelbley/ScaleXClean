-- ScaleXClean - multiple photos per cleaning submission

alter table public.cleaning_submissions
  drop constraint if exists cleaning_submissions_image_mime_type_valid;

alter table public.cleaning_submissions
  add constraint cleaning_submissions_image_mime_type_valid check (
    image_mime_type in ('image/jpeg', 'image/png', 'image/webp')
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

create index if not exists cleaning_submission_photos_submission_idx
  on public.cleaning_submission_photos (submission_id);

create index if not exists cleaning_submission_photos_student_idx
  on public.cleaning_submission_photos (student_id);

create index if not exists cleaning_submission_photos_assignment_idx
  on public.cleaning_submission_photos (assignment_id);

alter table public.cleaning_submission_photos enable row level security;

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
