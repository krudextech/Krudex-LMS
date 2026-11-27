-- Storage buckets and object policies. Path conventions (docs/TRD.md §5.3):
--   avatars/{user_id}/...            public read, owner write
--   covers/{course_id}/...           public read, course owner write
--   course-media/{course_id}/{lesson_id}/...   private: enrolled, preview, owner, admin
--   submissions/{course_id}/{user_id}/...      private: uploader, course owner, admin

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('covers', 'covers', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('course-media', 'course-media', false, 524288000,
    array['video/mp4', 'video/webm', 'application/pdf', 'application/zip', 'image/png', 'image/jpeg', 'image/webp']),
  ('submissions', 'submissions', false, 26214400,
    array['application/pdf', 'application/zip', 'image/png', 'image/jpeg', 'image/webp']);

-- avatars
create policy avatars_write on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_active());
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- covers
create policy covers_write on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and public.is_active()
    and (public.owns_course(public.path_uuid((storage.foldername(name))[1])) or public.is_admin()));
create policy covers_update on storage.objects for update to authenticated
  using (bucket_id = 'covers'
    and (public.owns_course(public.path_uuid((storage.foldername(name))[1])) or public.is_admin()));
create policy covers_delete on storage.objects for delete to authenticated
  using (bucket_id = 'covers'
    and (public.owns_course(public.path_uuid((storage.foldername(name))[1])) or public.is_admin()));

-- course-media: reading requires the same right as reading the lesson body; signed URLs are created per user.
create policy course_media_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'course-media' and (
    public.can_view_lesson_content(public.path_uuid((storage.foldername(name))[2]))
    or public.owns_course(public.path_uuid((storage.foldername(name))[1]))
    or public.is_admin()
  ));
create policy course_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'course-media' and public.is_active()
    and (public.owns_course(public.path_uuid((storage.foldername(name))[1])) or public.is_admin()));
create policy course_media_update on storage.objects for update to authenticated
  using (bucket_id = 'course-media'
    and (public.owns_course(public.path_uuid((storage.foldername(name))[1])) or public.is_admin()));
create policy course_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'course-media'
    and (public.owns_course(public.path_uuid((storage.foldername(name))[1])) or public.is_admin()));

-- submissions
create policy submissions_files_read on storage.objects for select to authenticated
  using (bucket_id = 'submissions' and (
    (storage.foldername(name))[2] = (select auth.uid())::text
    or public.owns_course(public.path_uuid((storage.foldername(name))[1]))
    or public.is_admin()
  ));
create policy submissions_files_write on storage.objects for insert to authenticated
  with check (bucket_id = 'submissions' and public.is_active()
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_enrolled(public.path_uuid((storage.foldername(name))[1])));
create policy submissions_files_update on storage.objects for update to authenticated
  using (bucket_id = 'submissions' and (storage.foldername(name))[2] = (select auth.uid())::text);
