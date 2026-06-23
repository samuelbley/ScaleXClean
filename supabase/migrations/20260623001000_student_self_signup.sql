-- ScaleXClean - student self signup

create or replace function public.handle_new_student_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_student_id uuid;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), '');

  if v_full_name is null then
    v_full_name := coalesce(new.email, 'Aluno');
  end if;

  insert into public.students (full_name, is_active)
  values (v_full_name, true)
  on conflict (full_name) do update
    set is_active = true
  returning id into v_student_id;

  insert into public.user_profiles (
    auth_user_id,
    student_id,
    role,
    full_name
  )
  values (
    new.id,
    v_student_id,
    'student',
    v_full_name
  )
  on conflict (auth_user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists create_student_profile_after_auth_signup on auth.users;
create trigger create_student_profile_after_auth_signup
  after insert on auth.users
  for each row
  execute function public.handle_new_student_signup();
