-- ScaleXClean - student panel RLS updates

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
