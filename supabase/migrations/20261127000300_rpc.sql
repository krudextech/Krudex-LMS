-- Side-effect triggers (completion, certificates, notifications, audit, counters) and RPCs.
-- Custom errors use: 28000 unauthenticated, 42501 forbidden, P0002 not found, 23514 validation, P0001 conflict.
-- The message text is user-facing; src/lib/action.ts maps the code.

-- ---------------------------------------------------------------- enrollment counter
create function public.count_enrollments() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.courses set enrollment_count = enrollment_count + 1 where id = new.course_id;
  else
    update public.courses set enrollment_count = greatest(enrollment_count - 1, 0) where id = old.course_id;
  end if;
  return null;
end $$;
create trigger enrollments_count after insert or delete on public.enrollments
  for each row execute function public.count_enrollments();

-- ---------------------------------------------------------------- completion and certificates
-- A course is complete when every lesson in it is completed (PRD D3). Issues the certificate once.
create function public.check_course_completion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_total int;
  v_done int;
  v_code text;
  v_title text;
  v_slug text;
begin
  if new.status <> 'completed' then
    return null;
  end if;

  select count(*) into v_total from public.lessons where course_id = new.course_id;
  select count(*) into v_done
  from public.lesson_progress p join public.lessons l on l.id = p.lesson_id
  where p.user_id = new.user_id and l.course_id = new.course_id and p.status = 'completed';

  if v_total = 0 or v_done < v_total then
    return null;
  end if;

  update public.enrollments set completed_at = coalesce(completed_at, now())
  where user_id = new.user_id and course_id = new.course_id;

  insert into public.certificates (user_id, course_id) values (new.user_id, new.course_id)
  on conflict (user_id, course_id) do nothing
  returning code into v_code;

  if v_code is not null then
    select title, slug into v_title, v_slug from public.courses where id = new.course_id;
    perform public.notify(new.user_id, 'certificate_issued', 'You completed ' || v_title,
      'Your certificate is ready to view and share.', '/certificates');
  end if;
  return null;
end $$;
create trigger lesson_progress_completion after insert or update of status on public.lesson_progress
  for each row execute function public.check_course_completion();

-- Submitting an assignment completes its lesson (grading does not block, PRD D3).
create function public.complete_on_submission() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.lesson_progress (user_id, lesson_id, status)
  values (new.user_id, new.lesson_id, 'completed')
  on conflict (user_id, lesson_id) do update set status = 'completed';
  return null;
end $$;
create trigger submissions_complete after insert on public.submissions
  for each row execute function public.complete_on_submission();

-- ---------------------------------------------------------------- notifications and audit
create function public.after_submission_graded() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_lesson text;
  v_slug text;
begin
  if new.status = 'graded' and (old.grade is distinct from new.grade or old.feedback is distinct from new.feedback) then
    select l.title, c.slug into v_lesson, v_slug
    from public.lessons l join public.courses c on c.id = l.course_id where l.id = new.lesson_id;
    perform public.notify(new.user_id, 'submission_graded', 'Your assignment was graded',
      v_lesson || ': ' || new.grade || '/100', '/learn/' || v_slug || '/' || new.lesson_id);
  end if;
  return null;
end $$;
create trigger submissions_graded after update on public.submissions
  for each row execute function public.after_submission_graded();

create function public.after_course_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is not distinct from old.status then
    return null;
  end if;
  if new.status = 'published' then
    perform public.notify(new.instructor_id, 'course_published', new.title || ' is live',
      'Learners can now find and enroll in your course.', '/courses/' || new.slug);
  elsif old.status = 'in_review' and new.status = 'draft' then
    perform public.notify(new.instructor_id, 'course_returned', new.title || ' needs changes',
      coalesce(new.review_note, 'An admin returned your course with notes.'), '/studio/courses/' || new.id || '/settings');
  elsif new.status = 'archived' then
    perform public.notify(new.instructor_id, 'course_archived', new.title || ' was archived',
      coalesce(new.review_note, 'It no longer appears in the catalog.'), '/studio/courses/' || new.id || '/settings');
  end if;
  if public.is_admin() then
    perform public.write_audit('course_' || new.status::text, 'courses', new.id,
      jsonb_build_object('from', old.status, 'note', new.review_note));
  end if;
  return null;
end $$;
create trigger courses_status_changed after update of status on public.courses
  for each row execute function public.after_course_status();

-- Approving an application makes the applicant an instructor.
create function public.after_application_decided() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is not distinct from old.status then
    return null;
  end if;
  if new.status = 'approved' then
    update public.profiles set role = 'instructor' where id = new.user_id and role = 'learner';
    perform public.notify(new.user_id, 'application_approved', 'You can now teach on Krudex',
      'Your instructor application was approved. Start your first course in the Studio.', '/studio');
  elsif new.status = 'declined' then
    perform public.notify(new.user_id, 'application_declined', 'Your instructor application was declined',
      coalesce(new.note, 'You can apply again with more detail about your experience.'), '/teach');
  end if;
  perform public.write_audit('application_' || new.status::text, 'instructor_applications', new.id,
    jsonb_build_object('user_id', new.user_id, 'note', new.note));
  return null;
end $$;
create trigger applications_decided after update of status on public.instructor_applications
  for each row execute function public.after_application_decided();

-- One function per table: PL/pgSQL does not short-circuit AND, so a shared function would read columns the row lacks.
create function public.audit_role_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role then
    perform public.write_audit('role_changed', 'profiles', new.id, jsonb_build_object('from', old.role, 'to', new.role));
  end if;
  return null;
end $$;
create trigger profiles_audit after update of role on public.profiles
  for each row execute function public.audit_role_change();

create function public.audit_suspension_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.suspended is distinct from old.suspended then
    perform public.write_audit(case when new.suspended then 'suspended' else 'restored' end, 'profile_private', new.user_id);
  end if;
  return null;
end $$;
create trigger profile_private_audit after update of suspended on public.profile_private
  for each row execute function public.audit_suspension_change();

-- ---------------------------------------------------------------- RPC: quizzes
-- p_answers: {"<question_id>": ["<option_id>", ...], ...}. Correct answers never leave the database.
create function public.submit_quiz_attempt(p_lesson_id uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_lesson public.lessons%rowtype;
  v_used int;
  v_total int := 0;
  v_correct int := 0;
  v_results jsonb := '[]'::jsonb;
  v_ok boolean;
  v_score int;
  v_passed boolean;
  v_attempt uuid;
  q record;
begin
  if v_uid is null then
    raise exception 'Log in to take this quiz' using errcode = '28000';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Answers are missing or malformed' using errcode = '23514';
  end if;

  select * into v_lesson from public.lessons where id = p_lesson_id;
  if not found or v_lesson.kind <> 'quiz' then
    raise exception 'Quiz not found' using errcode = 'P0002';
  end if;
  if not public.is_active() then
    raise exception 'Your account is suspended' using errcode = '42501';
  end if;
  if not public.is_enrolled(v_lesson.course_id) then
    raise exception 'Enroll in this course to take the quiz' using errcode = '42501';
  end if;

  if v_lesson.max_attempts > 0 then
    select count(*) into v_used from public.quiz_attempts where user_id = v_uid and lesson_id = p_lesson_id;
    if v_used >= v_lesson.max_attempts then
      raise exception 'You have used all % attempts for this quiz', v_lesson.max_attempts using errcode = 'P0001';
    end if;
  end if;

  for q in
    select qq.id, qq.explanation, k.correct_ids
    from public.quiz_questions qq join public.quiz_keys k on k.question_id = qq.id
    where qq.lesson_id = p_lesson_id order by qq.position
  loop
    v_total := v_total + 1;
    v_ok := array(
      select distinct x from jsonb_array_elements_text(
        case when jsonb_typeof(p_answers -> q.id::text) = 'array' then p_answers -> q.id::text else '[]'::jsonb end
      ) x order by x
    ) = array(select distinct x from unnest(q.correct_ids) x order by x);
    if v_ok then
      v_correct := v_correct + 1;
    end if;
    v_results := v_results || jsonb_build_object('question_id', q.id, 'correct', v_ok, 'explanation', q.explanation);
  end loop;

  if v_total = 0 then
    raise exception 'This quiz has no questions yet' using errcode = 'P0002';
  end if;

  v_score := round(100.0 * v_correct / v_total);
  v_passed := v_score >= coalesce(v_lesson.pass_score, 70);

  insert into public.quiz_attempts (user_id, lesson_id, course_id, answers, score, passed)
  values (v_uid, p_lesson_id, v_lesson.course_id, p_answers, v_score, v_passed)
  returning id into v_attempt;

  if v_passed then
    insert into public.lesson_progress (user_id, lesson_id, status)
    values (v_uid, p_lesson_id, 'completed')
    on conflict (user_id, lesson_id) do update set status = 'completed';
  end if;

  return jsonb_build_object(
    'attempt_id', v_attempt,
    'score', v_score,
    'passed', v_passed,
    'pass_score', coalesce(v_lesson.pass_score, 70),
    'correct', v_correct,
    'total', v_total,
    'attempts_left', case when v_lesson.max_attempts = 0 then null
                          else v_lesson.max_attempts - coalesce(v_used, 0) - 1 end,
    'results', v_results
  );
end $$;

-- ---------------------------------------------------------------- RPC: curriculum order
-- p_modules: [{"id": "<module_id>", "lesson_ids": ["<lesson_id>", ...]}, ...] in display order.
-- Runs as the caller, so RLS also applies; position uniqueness is checked at commit (deferred constraints).
create function public.reorder_curriculum(p_course_id uuid, p_modules jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  m record;
  l record;
begin
  if not (public.owns_course(p_course_id) or public.is_admin()) then
    raise exception 'You can only reorder your own courses' using errcode = '42501';
  end if;
  if jsonb_typeof(p_modules) <> 'array' then
    raise exception 'Curriculum order is malformed' using errcode = '23514';
  end if;

  for m in select value, ordinality - 1 as pos from jsonb_array_elements(p_modules) with ordinality loop
    update public.modules set position = m.pos
    where id = (m.value ->> 'id')::uuid and course_id = p_course_id;
    if not found then
      raise exception 'A module in the new order no longer exists. Reload and try again.' using errcode = 'P0002';
    end if;
    for l in select value, ordinality - 1 as pos from jsonb_array_elements_text(m.value -> 'lesson_ids') with ordinality loop
      update public.lessons set module_id = (m.value ->> 'id')::uuid, position = l.pos
      where id = l.value::uuid and course_id = p_course_id;
      if not found then
        raise exception 'A lesson in the new order no longer exists. Reload and try again.' using errcode = 'P0002';
      end if;
    end loop;
  end loop;
end $$;

-- ---------------------------------------------------------------- RPC: analytics (runs as caller; RLS scopes the data)
create function public.course_analytics(p_course_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v jsonb;
begin
  if not (public.owns_course(p_course_id) or public.is_admin()) then
    raise exception 'You can only view analytics for your own courses' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'enrolled', (select count(*) from public.enrollments where course_id = p_course_id),
    'completed', (select count(*) from public.enrollments where course_id = p_course_id and completed_at is not null),
    'enrollments_by_week', coalesce((
      select jsonb_agg(jsonb_build_object('week', w.week, 'count', w.n) order by w.week)
      from (
        select date_trunc('week', created_at)::date as week, count(*) as n
        from public.enrollments where course_id = p_course_id and created_at > now() - interval '12 weeks'
        group by 1
      ) w), '[]'),
    'lessons', coalesce((
      select jsonb_agg(jsonb_build_object(
        'lesson_id', l.id, 'title', l.title, 'kind', l.kind,
        'started', (select count(*) from public.lesson_progress p where p.lesson_id = l.id),
        'completed', (select count(*) from public.lesson_progress p where p.lesson_id = l.id and p.status = 'completed')
      ) order by m.position, l.position)
      from public.lessons l join public.modules m on m.id = l.module_id
      where l.course_id = p_course_id), '[]'),
    'quiz_scores', coalesce((
      select jsonb_agg(jsonb_build_object('bucket', b.bucket, 'count', b.n) order by b.bucket)
      from (
        select least(score / 10, 9) * 10 as bucket, count(*) as n
        from public.quiz_attempts where course_id = p_course_id group by 1
      ) b), '[]')
  ) into v;
  return v;
end $$;

create function public.platform_report(p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only admins can view platform reports' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'signups_by_week', coalesce((
      select jsonb_agg(jsonb_build_object('week', w.week, 'count', w.n) order by w.week)
      from (
        select date_trunc('week', created_at)::date as week, count(*) as n
        from public.profiles where created_at between p_from and p_to group by 1
      ) w), '[]'),
    'enrollments', (select count(*) from public.enrollments where created_at between p_from and p_to),
    'completions', (select count(*) from public.enrollments where completed_at between p_from and p_to),
    'active_7d', (select count(distinct user_id) from public.lesson_progress where updated_at > now() - interval '7 days'),
    'active_30d', (select count(distinct user_id) from public.lesson_progress where updated_at > now() - interval '30 days'),
    'top_courses', coalesce((
      select jsonb_agg(t order by t.enrollments desc)
      from (
        select c.id, c.title, c.slug, c.enrollment_count as enrollments,
          (select count(*) from public.enrollments e where e.course_id = c.id and e.completed_at is not null) as completions
        from public.courses c where c.status = 'published'
        order by c.enrollment_count desc limit 10
      ) t), '[]')
  ) into v;
  return v;
end $$;

-- ---------------------------------------------------------------- RPC: public certificate check
create function public.verify_certificate(p_code text)
returns table (learner_name text, course_title text, instructor_name text, issued_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select lp.full_name, c.title, ip.full_name, cert.issued_at
  from public.certificates cert
  join public.profiles lp on lp.id = cert.user_id
  join public.courses c on c.id = cert.course_id
  join public.profiles ip on ip.id = c.instructor_id
  where cert.code = upper(trim(p_code))
$$;

-- ---------------------------------------------------------------- RPC grants
revoke execute on function public.submit_quiz_attempt(uuid, jsonb) from public, anon;
revoke execute on function public.reorder_curriculum(uuid, jsonb) from public, anon;
revoke execute on function public.course_analytics(uuid) from public, anon;
revoke execute on function public.platform_report(timestamptz, timestamptz) from public, anon;
grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated;
grant execute on function public.reorder_curriculum(uuid, jsonb) to authenticated;
grant execute on function public.course_analytics(uuid) to authenticated;
grant execute on function public.platform_report(timestamptz, timestamptz) to authenticated;
grant execute on function public.verify_certificate(text) to anon, authenticated;

-- Trigger functions are not callable as RPCs.
revoke execute on function public.count_enrollments() from public, anon, authenticated;
revoke execute on function public.check_course_completion() from public, anon, authenticated;
revoke execute on function public.complete_on_submission() from public, anon, authenticated;
revoke execute on function public.after_submission_graded() from public, anon, authenticated;
revoke execute on function public.after_course_status() from public, anon, authenticated;
revoke execute on function public.after_application_decided() from public, anon, authenticated;
revoke execute on function public.audit_role_change() from public, anon, authenticated;
revoke execute on function public.audit_suspension_change() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_course_id_from_lesson() from public, anon, authenticated;
