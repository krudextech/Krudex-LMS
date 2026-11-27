-- INSERT ... RETURNING on courses must pass the SELECT policy against the new row. can_view_course(id) queries
-- courses and cannot see a row inserted by the same statement, so creating a course failed with 42501.
-- Check the row's own columns first; the helper still covers enrolled learners of archived courses.
drop policy courses_read on public.courses;
create policy courses_read on public.courses for select to anon, authenticated
  using (
    status = 'published'
    or instructor_id = (select auth.uid())
    or public.is_admin()
    or public.is_enrolled(id)
  );
