-- ScaleXClean - Supabase Auth profiles and route roles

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

create index if not exists user_profiles_role_idx
  on public.user_profiles (role);

create index if not exists user_profiles_student_idx
  on public.user_profiles (student_id);

drop trigger if exists set_user_profiles_updated_at on public.user_profiles;
create trigger set_user_profiles_updated_at
  before update on public.user_profiles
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
