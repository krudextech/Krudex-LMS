-- Launch basics (docs/PRD.md P-33 to P-35): certificates that keep the name they were issued to, a contact form with an
-- admin inbox, a roster that is right for courses of any size, and owners able to remove their own public files.

-- ---------------------------------------------------------------- certificates: a record, not a live view
-- Names used to be read from the profile and course at view time, so renaming an account renamed its certificates.
alter table public.certificates
  add column learner_name text,
  add column course_title text,
  add column instructor_name text;

update public.certificates cert
set learner_name = lp.full_name, course_title = c.title, instructor_name = ip.full_name
from public.profiles lp, public.courses c, public.profiles ip
where lp.id = cert.user_id and c.id = cert.course_id and ip.id = c.instructor_id;

alter table public.certificates
  alter column learner_name set not null,
  alter column course_title set not null,
  alter column instructor_name set not null;

create function public.stamp_certificate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select full_name into new.learner_name from public.profiles where id = new.user_id;
  select c.title, p.full_name into new.course_title, new.instructor_name
  from public.courses c join public.profiles p on p.id = c.instructor_id
  where c.id = new.course_id;
  return new;
end $$;
revoke execute on function public.stamp_certificate() from public, anon, authenticated;
create trigger certificates_stamp before insert on public.certificates
  for each row execute function public.stamp_certificate();

create or replace function public.verify_certificate(p_code text)
returns table (learner_name text, course_title text, instructor_name text, issued_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select cert.learner_name, cert.course_title, cert.instructor_name, cert.issued_at
  from public.certificates cert
  where cert.code = upper(trim(p_code))
$$;

-- ---------------------------------------------------------------- contact form
create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254 and email like '%_@_%'),
  topic text not null check (topic in ('account', 'course', 'certificate', 'teaching', 'organisation', 'other')),
  body text not null check (char_length(body) between 10 and 4000),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid references public.profiles (id) on delete set null
);
create index support_messages_open on public.support_messages (created_at) where closed_at is null;
create index support_messages_email on public.support_messages (lower(email), created_at);

alter table public.support_messages enable row level security;
create policy support_messages_read on public.support_messages for select to authenticated using (public.is_admin());
-- Messages arrive through send_support_message() and change through close_support_message() only.
revoke insert, update, delete on public.support_messages from anon, authenticated;

/* Open to visitors and suspended users on purpose: it is how someone locked out of their account reaches a person. */
create function public.send_support_message(p_name text, p_email text, p_topic text, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.support_messages
      where lower(email) = lower(trim(p_email)) and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You have sent 5 messages today. We will answer those first; try again tomorrow.' using errcode = 'P0001';
  end if;
  -- A flood from many addresses must not fill the inbox.
  if (select count(*) from public.support_messages where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'We are receiving a lot of messages right now. Try again in an hour.' using errcode = 'P0001';
  end if;

  insert into public.support_messages (user_id, name, email, topic, body)
  values ((select auth.uid()), trim(p_name), trim(p_email), p_topic, trim(p_body));

  perform public.notify(p.id, 'support_message', 'New message from ' || trim(p_name), left(trim(p_body), 140), '/admin/messages')
  from public.profiles p join public.profile_private pp on pp.user_id = p.id
  where p.role = 'admin' and not pp.suspended;
end $$;
revoke execute on function public.send_support_message(text, text, text, text) from public;
grant execute on function public.send_support_message(text, text, text, text) to anon, authenticated;

create function public.close_support_message(p_id uuid, p_closed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can do this' using errcode = '42501';
  end if;
  update public.support_messages
  set closed_at = case when p_closed then now() end,
      closed_by = case when p_closed then (select auth.uid()) end
  where id = p_id;
  if not found then
    raise exception 'That message no longer exists' using errcode = 'P0002';
  end if;
end $$;
revoke execute on function public.close_support_message(uuid, boolean) from public, anon;
grant execute on function public.close_support_message(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------- roster
-- The app used to load every progress row of a course and add them up. The API returns at most 1,000 rows, and a course
-- has one row per lesson and learner, so a 93-lesson course showed wrong progress from about 11 learners.
create function public.course_roster(
  p_course_id uuid,
  p_search text default null,
  p_sort text default 'active',
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  user_id uuid, full_name text, avatar_path text, enrolled_at timestamptz, completed_at timestamptz,
  progress int, last_active timestamptz, quiz_average int, total_count bigint
)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_lessons int;
begin
  if not (public.owns_course(p_course_id) or public.is_admin()) then
    raise exception 'You can only see learners of your own courses' using errcode = '42501';
  end if;
  select count(*) into v_lessons from public.lessons where course_id = p_course_id;

  return query
  with done as (
    select lp.user_id, count(*) filter (where lp.status = 'completed') as n, max(lp.updated_at) as last_active
    from public.lesson_progress lp where lp.course_id = p_course_id group by lp.user_id
  ), scores as (
    select qa.user_id, round(avg(qa.score))::int as average
    from public.quiz_attempts qa where qa.course_id = p_course_id group by qa.user_id
  ), roster as (
    select e.user_id, p.full_name, p.avatar_path, e.created_at, e.completed_at,
      case when v_lessons = 0 then 0 else least(100, round(100.0 * coalesce(d.n, 0) / v_lessons))::int end as progress,
      d.last_active, s.average
    from public.enrollments e
    join public.profiles p on p.id = e.user_id
    left join done d on d.user_id = e.user_id
    left join scores s on s.user_id = e.user_id
    where e.course_id = p_course_id
      and (coalesce(p_search, '') = '' or position(lower(p_search) in lower(p.full_name)) > 0)
  )
  select r.user_id, r.full_name, r.avatar_path, r.created_at, r.completed_at, r.progress, r.last_active, r.average, count(*) over ()
  from roster r
  order by
    case when p_sort = 'progress' then r.progress end desc nulls last,
    case when p_sort = 'active' then r.last_active end desc nulls last,
    lower(r.full_name), r.user_id
  limit least(greatest(p_limit, 1), 1000) offset greatest(p_offset, 0);
end $$;
revoke execute on function public.course_roster(uuid, text, text, int, int) from public, anon;
grant execute on function public.course_roster(uuid, text, text, int, int) to authenticated;
