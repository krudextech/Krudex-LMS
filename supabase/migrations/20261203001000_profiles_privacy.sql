-- Learner profiles were readable by anyone (names and bios of every learner, enumerable with the public API key).
-- Instructors and admins stay public (course pages show the instructor); a learner's profile is visible only to the
-- learner, admins, and instructors of a course the learner is enrolled in (roster, grading).
drop policy profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to anon, authenticated
  using (
    role <> 'learner'
    or id = (select auth.uid())
    or public.is_admin()
    or exists (
      select 1 from public.enrollments e
      where e.user_id = profiles.id and public.owns_course(e.course_id)
    )
  );
