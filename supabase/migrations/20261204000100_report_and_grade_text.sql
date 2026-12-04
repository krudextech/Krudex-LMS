-- 1) Grading notification: "Lesson title — 80/100" reads cleanly even when the title ends in "?" or ".".
-- 2) Platform report: Top courses now include archived courses (with their status), so its all-time completions
--    add up to the same set of courses the summary counts.
create or replace function public.after_submission_graded() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_lesson text;
  v_slug text;
begin
  if new.status = 'graded' and (old.grade is distinct from new.grade or old.feedback is distinct from new.feedback) then
    select l.title, c.slug into v_lesson, v_slug
    from public.lessons l join public.courses c on c.id = l.course_id where l.id = new.lesson_id;
    perform public.notify(new.user_id, 'submission_graded', 'Your assignment was graded',
      v_lesson || ' — ' || new.grade || '/100', '/learn/' || v_slug || '/' || new.lesson_id);
  end if;
  return null;
end $$;

create or replace function public.platform_report(p_from timestamptz, p_to timestamptz) returns jsonb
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
        select c.id, c.title, c.slug, c.status, c.enrollment_count as enrollments,
          (select count(*) from public.enrollments e where e.course_id = c.id and e.completed_at is not null) as completions
        from public.courses c where c.status in ('published', 'archived')
        order by c.enrollment_count desc limit 10
      ) t), '[]')
  ) into v;
  return v;
end $$;
