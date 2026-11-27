-- Fixes found by the pgTAP suite (supabase/tests).

-- 1. Suspended users can read but not write (PRD §2). Exception: clearing their own notifications
--    (mark read / delete) stays allowed — it affects nobody else.
drop policy profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using ((id = (select auth.uid()) and public.is_active()) or public.is_admin())
  with check ((id = (select auth.uid()) and public.is_active()) or public.is_admin());

drop policy profile_private_update on public.profile_private;
create policy profile_private_update on public.profile_private for update to authenticated
  using ((user_id = (select auth.uid()) and public.is_active()) or public.is_admin())
  with check ((user_id = (select auth.uid()) and public.is_active()) or public.is_admin());

drop policy enrollments_update on public.enrollments;
create policy enrollments_update on public.enrollments for update to authenticated
  using ((user_id = (select auth.uid()) and public.is_active()) or public.is_admin())
  with check ((user_id = (select auth.uid()) and public.is_active()) or public.is_admin());

-- notes_own covered select and writes with one USING clause, so suspended users could still delete.
drop policy notes_own on public.notes;
create policy notes_read on public.notes for select to authenticated using (user_id = (select auth.uid()));
create policy notes_insert on public.notes for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.can_view_lesson_content(lesson_id));
create policy notes_update on public.notes for update to authenticated
  using (user_id = (select auth.uid()) and public.is_active())
  with check (user_id = (select auth.uid()) and public.is_active());
create policy notes_delete on public.notes for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_active());

-- 2. Progress is tracked for enrolled learners only (a free preview does not start progress).
drop policy progress_insert on public.lesson_progress;
create policy progress_insert on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.is_enrolled(course_id));

-- 3. Storage needs SELECT on the owner's objects for uploads that return the row, and for replace/delete.
--    Public reads of the files themselves go through the public bucket URL and don't use these policies.
create policy avatars_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy covers_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'covers'
    and (public.owns_course(public.path_uuid((storage.foldername(name))[1])) or public.is_admin()));
