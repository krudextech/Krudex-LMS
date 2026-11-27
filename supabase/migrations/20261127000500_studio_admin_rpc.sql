-- RPCs for the instructor Studio and admin console that must be atomic or need data RLS cannot expose.

-- Replaces a quiz's questions and answer keys in one transaction (a half-saved quiz would lose questions).
-- Runs as the caller: RLS on lessons/quiz_questions/quiz_keys limits it to the course owner or an admin.
-- p_questions: [{"prompt": "...", "kind": "single|multi|true_false", "options": [{"id":"a","text":"..."}],
--                "correct": ["a"], "explanation": "..."}, ...] in display order.
create function public.save_quiz(p_lesson_id uuid, p_pass_score int, p_max_attempts int, p_questions jsonb)
returns int
language plpgsql set search_path = '' as $$
declare
  q record;
  v_qid uuid;
  v_option_ids text[];
  v_correct text[];
begin
  if not exists (select 1 from public.lessons where id = p_lesson_id and kind = 'quiz') then
    raise exception 'Quiz not found' using errcode = 'P0002';
  end if;
  if not (public.owns_lesson(p_lesson_id) or public.is_admin()) then
    raise exception 'You can only edit quizzes in your own courses' using errcode = '42501';
  end if;
  if jsonb_typeof(p_questions) <> 'array' or jsonb_array_length(p_questions) not between 1 and 30 then
    raise exception 'A quiz needs between 1 and 30 questions' using errcode = '23514';
  end if;

  update public.lessons set pass_score = p_pass_score, max_attempts = p_max_attempts where id = p_lesson_id;
  delete from public.quiz_questions where lesson_id = p_lesson_id; -- keys cascade

  for q in select value, ordinality - 1 as pos from jsonb_array_elements(p_questions) with ordinality loop
    v_option_ids := array(select jsonb_array_elements(q.value -> 'options') ->> 'id');
    v_correct := array(select jsonb_array_elements_text(q.value -> 'correct'));
    if cardinality(v_correct) = 0 or not (v_correct <@ v_option_ids) then
      raise exception 'Question % needs at least one correct answer chosen from its options', q.pos + 1 using errcode = '23514';
    end if;
    if q.value ->> 'kind' in ('single', 'true_false') and cardinality(v_correct) <> 1 then
      raise exception 'Question % allows only one correct answer', q.pos + 1 using errcode = '23514';
    end if;

    insert into public.quiz_questions (lesson_id, position, prompt, kind, options, explanation)
    values (p_lesson_id, q.pos, q.value ->> 'prompt', q.value ->> 'kind', q.value -> 'options', nullif(q.value ->> 'explanation', ''))
    returning id into v_qid;
    insert into public.quiz_keys (question_id, correct_ids) values (v_qid, v_correct);
  end loop;
  return jsonb_array_length(p_questions);
end $$;

-- Admin user directory with emails (auth.users is not reachable through RLS). Admin only.
create function public.admin_list_users(
  p_search text default null,
  p_role public.user_role default null,
  p_suspended boolean default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  id uuid, full_name text, email text, role public.user_role, suspended boolean,
  created_at timestamptz, last_sign_in_at timestamptz, enrollments bigint, total_count bigint
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can list users' using errcode = '42501';
  end if;
  return query
  select p.id, p.full_name, u.email::text, p.role, pp.suspended, p.created_at, u.last_sign_in_at,
    (select count(*) from public.enrollments e where e.user_id = p.id),
    count(*) over ()
  from public.profiles p
  join public.profile_private pp on pp.user_id = p.id
  join auth.users u on u.id = p.id
  where (p_search is null or p.full_name ilike '%' || p_search || '%' or u.email ilike '%' || p_search || '%')
    and (p_role is null or p.role = p_role)
    and (p_suspended is null or pp.suspended = p_suspended)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end $$;

revoke execute on function public.save_quiz(uuid, int, int, jsonb) from public, anon;
revoke execute on function public.admin_list_users(text, public.user_role, boolean, int, int) from public, anon;
grant execute on function public.save_quiz(uuid, int, int, jsonb) to authenticated;
grant execute on function public.admin_list_users(text, public.user_role, boolean, int, int) to authenticated;
