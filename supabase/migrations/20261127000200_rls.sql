-- Authorization: helper predicates, guard triggers, and row-level security for every table.
-- RLS is the source of truth for access; app route guards are UX only. See docs/TRD.md §5.

-- ---------------------------------------------------------------- predicates
-- security definer so policies can consult other tables without recursive RLS; search_path pinned.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.profile_private pp on pp.user_id = p.id
    where p.id = (select auth.uid()) and p.role = 'admin' and not pp.suspended
  )
$$;

create function public.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profile_private where user_id = (select auth.uid()) and not suspended)
$$;

create function public.is_instructor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.profile_private pp on pp.user_id = p.id
    where p.id = (select auth.uid()) and p.role in ('instructor', 'admin') and not pp.suspended
  )
$$;

create function public.owns_course(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.courses where id = cid and instructor_id = (select auth.uid()))
$$;

create function public.owns_lesson(lid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.lessons l join public.courses c on c.id = l.course_id
    where l.id = lid and c.instructor_id = (select auth.uid())
  )
$$;

create function public.is_enrolled(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.enrollments where course_id = cid and user_id = (select auth.uid()))
$$;

-- Course row and syllabus: published, or you own it, are enrolled in it, or are admin.
create function public.can_view_course(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.courses where id = cid and status = 'published')
    or public.owns_course(cid) or public.is_enrolled(cid) or public.is_admin()
$$;

-- Lesson body, media, resources, quiz questions.
create function public.can_view_lesson_content(lid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.lessons l join public.courses c on c.id = l.course_id
    where l.id = lid and (
      (c.status = 'published' and l.is_preview)
      or (c.status in ('published', 'archived') and public.is_enrolled(c.id))
      or c.instructor_id = (select auth.uid())
    )
  ) or public.is_admin()
$$;

-- True for trusted contexts: service role, migrations/psql, security definer functions, or an admin user.
-- Deliberately NOT security definer: it must see the caller's current_user.
create function public.is_privileged() returns boolean
language sql stable set search_path = '' as $$
  select current_user not in ('authenticated', 'anon') or public.is_admin()
$$;

create function public.write_audit(p_action text, p_table text, p_target uuid, p_meta jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, action, target_table, target_id, meta)
  values ((select auth.uid()), p_action, p_table, p_target, coalesce(p_meta, '{}'))
$$;

create function public.notify(p_user uuid, p_kind text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, link) values (p_user, p_kind, p_title, p_body, p_link)
$$;

-- Called only from security definer triggers/RPCs, never by users directly.
revoke execute on function public.write_audit(text, text, uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.notify(uuid, text, text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- new users
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)));
  insert into public.profile_private (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- guard triggers
create function public.guard_profiles() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role then
    if not public.is_privileged() then
      raise exception 'Only an admin can change roles' using errcode = '42501';
    end if;
    if old.id = (select auth.uid()) and old.role = 'admin' then
      raise exception 'You cannot remove your own admin role' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profiles();

create function public.guard_profile_private() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.suspended is distinct from old.suspended then
    if not public.is_privileged() then
      raise exception 'Only an admin can suspend accounts' using errcode = '42501';
    end if;
    if old.user_id = (select auth.uid()) then
      raise exception 'You cannot suspend yourself' using errcode = '42501';
    end if;
    new.suspended_at := case when new.suspended then now() end;
  end if;
  return new;
end $$;
create trigger profile_private_guard before update on public.profile_private for each row execute function public.guard_profile_private();

-- Instructors create drafts and may only move draft -> in_review; everything else is an admin decision.
create function public.guard_courses() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_privileged() then
      new.status := 'draft';
      new.published_at := null;
      new.review_note := null;
      new.enrollment_count := 0;
    end if;
    return new;
  end if;

  if not public.is_privileged() then
    if new.instructor_id is distinct from old.instructor_id then
      raise exception 'Course owner cannot be changed' using errcode = '42501';
    end if;
    if new.status is distinct from old.status and not (old.status = 'draft' and new.status = 'in_review') then
      raise exception 'Only an admin can publish, return or archive a course' using errcode = '42501';
    end if;
    new.published_at := old.published_at;
    new.review_note := old.review_note;
    new.enrollment_count := old.enrollment_count;
  elsif new.status = 'published' and old.status is distinct from 'published' then
    new.published_at := coalesce(old.published_at, now());
  end if;
  return new;
end $$;
create trigger courses_guard before insert or update on public.courses for each row execute function public.guard_courses();

create function public.guard_applications() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_privileged() then
      new.status := 'pending';
      new.decided_by := null;
      new.decided_at := null;
      new.note := null;
    end if;
    return new;
  end if;
  if new.status is distinct from old.status then
    if old.status <> 'pending' then
      raise exception 'This application has already been decided' using errcode = 'P0001';
    end if;
    new.decided_by := (select auth.uid());
    new.decided_at := now();
  end if;
  return new;
end $$;
create trigger applications_guard before insert or update on public.instructor_applications
  for each row execute function public.guard_applications();

-- Learners may only move last_lesson_id; completion is set by the completion trigger.
create function public.guard_enrollments() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_privileged() then
      new.completed_at := null;
    end if;
    return new;
  end if;
  if not public.is_privileged() then
    new.user_id := old.user_id;
    new.course_id := old.course_id;
    new.completed_at := old.completed_at;
  end if;
  return new;
end $$;
create trigger enrollments_guard before insert or update on public.enrollments for each row execute function public.guard_enrollments();

-- Completed lessons stay completed; quizzes complete only after a passed attempt, assignments after a submission.
create function public.guard_lesson_progress() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_kind public.lesson_kind;
begin
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id;
    new.lesson_id := old.lesson_id;
    new.course_id := old.course_id;
    if old.status = 'completed' then
      new.status := 'completed';
      new.completed_at := old.completed_at;
      return new;
    end if;
  end if;

  if new.status = 'completed' then
    new.completed_at := coalesce(new.completed_at, now());
    if not public.is_privileged() then
      select kind into v_kind from public.lessons where id = new.lesson_id;
      if v_kind = 'quiz' then
        raise exception 'Pass the quiz to complete this lesson' using errcode = '23514';
      elsif v_kind = 'assignment' then
        raise exception 'Submit the assignment to complete this lesson' using errcode = '23514';
      end if;
    end if;
  else
    new.completed_at := null;
  end if;
  return new;
end $$;
create trigger lesson_progress_guard before insert or update on public.lesson_progress
  for each row execute function public.guard_lesson_progress();

-- Learners edit their own text/file until graded; course owners only set grade and feedback.
create function public.guard_submissions() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if not exists (select 1 from public.lessons where id = new.lesson_id and kind = 'assignment') then
      raise exception 'This lesson does not take submissions' using errcode = '23514';
    end if;
    if not public.is_privileged() then
      new.status := 'submitted';
      new.grade := null;
      new.feedback := null;
      new.graded_by := null;
      new.graded_at := null;
    end if;
    return new;
  end if;

  new.user_id := old.user_id;
  new.lesson_id := old.lesson_id;
  new.course_id := old.course_id;

  if public.owns_course(old.course_id) or public.is_privileged() then
    if not public.is_privileged() and old.user_id <> (select auth.uid())
       and (new.body_text is distinct from old.body_text or new.file_path is distinct from old.file_path) then
      raise exception 'Only the learner can change their submission' using errcode = '42501';
    end if;
    if new.grade is not null and (new.grade is distinct from old.grade or new.feedback is distinct from old.feedback) then
      new.status := 'graded';
      new.graded_by := coalesce((select auth.uid()), new.graded_by);
      new.graded_at := now();
    end if;
  else
    if old.status <> 'submitted' then
      raise exception 'This submission has been graded and can no longer be edited' using errcode = 'P0001';
    end if;
    new.status := old.status;
    new.grade := old.grade;
    new.feedback := old.feedback;
    new.graded_by := old.graded_by;
    new.graded_at := old.graded_at;
  end if;
  return new;
end $$;
create trigger submissions_guard before insert or update on public.submissions for each row execute function public.guard_submissions();

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.instructor_applications enable row level security;
alter table public.categories enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_content enable row level security;
alter table public.lesson_resources enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_keys enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.notes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.submissions enable row level security;
alter table public.certificates enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;

-- profiles: public read; self update (role guarded); admin update.
create policy profiles_read on public.profiles for select to anon, authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

-- profile_private: self and admin.
create policy profile_private_read on public.profile_private for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy profile_private_update on public.profile_private for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

-- instructor_applications
create policy applications_insert on public.instructor_applications for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active());
create policy applications_read on public.instructor_applications for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy applications_decide on public.instructor_applications for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- categories
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy categories_admin on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- courses
create policy courses_read on public.courses for select to anon, authenticated using (public.can_view_course(id));
create policy courses_insert on public.courses for insert to authenticated
  with check (instructor_id = (select auth.uid()) and public.is_instructor());
create policy courses_update on public.courses for update to authenticated
  using ((instructor_id = (select auth.uid()) and public.is_active()) or public.is_admin())
  with check ((instructor_id = (select auth.uid()) and public.is_active()) or public.is_admin());
create policy courses_delete on public.courses for delete to authenticated
  using ((instructor_id = (select auth.uid()) and status = 'draft' and public.is_active()) or public.is_admin());

-- modules and lessons: readable with the course; writable by owner or admin.
create policy modules_read on public.modules for select to anon, authenticated using (public.can_view_course(course_id));
create policy modules_write on public.modules for all to authenticated
  using ((public.owns_course(course_id) and public.is_active()) or public.is_admin())
  with check ((public.owns_course(course_id) and public.is_active()) or public.is_admin());

create policy lessons_read on public.lessons for select to anon, authenticated using (public.can_view_course(course_id));
create policy lessons_write on public.lessons for all to authenticated
  using ((public.owns_course(course_id) and public.is_active()) or public.is_admin())
  with check ((public.owns_course(course_id) and public.is_active()) or public.is_admin());

-- gated content
create policy lesson_content_read on public.lesson_content for select to anon, authenticated
  using (public.can_view_lesson_content(lesson_id));
create policy lesson_content_write on public.lesson_content for all to authenticated
  using ((public.owns_lesson(lesson_id) and public.is_active()) or public.is_admin())
  with check ((public.owns_lesson(lesson_id) and public.is_active()) or public.is_admin());

create policy lesson_resources_read on public.lesson_resources for select to anon, authenticated
  using (public.can_view_lesson_content(lesson_id));
create policy lesson_resources_write on public.lesson_resources for all to authenticated
  using ((public.owns_lesson(lesson_id) and public.is_active()) or public.is_admin())
  with check ((public.owns_lesson(lesson_id) and public.is_active()) or public.is_admin());

create policy quiz_questions_read on public.quiz_questions for select to anon, authenticated
  using (public.can_view_lesson_content(lesson_id));
create policy quiz_questions_write on public.quiz_questions for all to authenticated
  using ((public.owns_lesson(lesson_id) and public.is_active()) or public.is_admin())
  with check ((public.owns_lesson(lesson_id) and public.is_active()) or public.is_admin());

create policy quiz_keys_owner on public.quiz_keys for all to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.quiz_questions q where q.id = question_id and public.owns_lesson(q.lesson_id) and public.is_active()
    )
  )
  with check (
    public.is_admin() or exists (
      select 1 from public.quiz_questions q where q.id = question_id and public.owns_lesson(q.lesson_id) and public.is_active()
    )
  );

-- enrollments
create policy enrollments_read on public.enrollments for select to authenticated
  using (user_id = (select auth.uid()) or public.owns_course(course_id) or public.is_admin());
create policy enrollments_insert on public.enrollments for insert to authenticated
  with check (
    user_id = (select auth.uid()) and public.is_active()
    and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published')
  );
create policy enrollments_update on public.enrollments for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

-- lesson_progress
create policy progress_read on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()) or public.owns_course(course_id) or public.is_admin());
create policy progress_insert on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.can_view_lesson_content(lesson_id));
create policy progress_update on public.lesson_progress for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_active());

-- notes: private to the learner
create policy notes_own on public.notes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_active() and public.can_view_lesson_content(lesson_id));

-- quiz_attempts: inserted only by submit_quiz_attempt()
create policy attempts_read on public.quiz_attempts for select to authenticated
  using (user_id = (select auth.uid()) or public.owns_course(course_id) or public.is_admin());

-- submissions
create policy submissions_read on public.submissions for select to authenticated
  using (user_id = (select auth.uid()) or public.owns_course(course_id) or public.is_admin());
create policy submissions_insert on public.submissions for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active() and public.is_enrolled(course_id));
create policy submissions_update on public.submissions for update to authenticated
  using ((user_id = (select auth.uid()) or public.owns_course(course_id)) and public.is_active() or public.is_admin())
  with check ((user_id = (select auth.uid()) or public.owns_course(course_id)) and public.is_active() or public.is_admin());

-- certificates: issued by the completion trigger; public lookup only through verify_certificate()
create policy certificates_read on public.certificates for select to authenticated
  using (user_id = (select auth.uid()) or public.owns_course(course_id) or public.is_admin());

-- notifications
create policy notifications_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notifications_mark on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

-- audit_log
create policy audit_admin_read on public.audit_log for select to authenticated using (public.is_admin());
