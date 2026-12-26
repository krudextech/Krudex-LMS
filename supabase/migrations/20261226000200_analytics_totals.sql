-- The Studio analytics page added up raw quiz attempts and progress rows, and the API returns at most 1,000 of them.
-- The database now returns the two totals it needs. The rest of the function is unchanged.
create or replace function public.course_analytics(p_course_id uuid) returns jsonb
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
    'active_7d', (select count(distinct user_id) from public.lesson_progress where course_id = p_course_id and updated_at >= now() - interval '7 days'),
    'quiz_average', (select round(avg(score)) from public.quiz_attempts where course_id = p_course_id),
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
