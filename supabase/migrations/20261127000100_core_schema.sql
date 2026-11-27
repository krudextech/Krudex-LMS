-- Krudex core schema: types, tables, indexes, the catalog view and integrity triggers.
-- Authorization (RLS) is in 20261127000200_rls.sql; RPCs in 20261127000300_rpc.sql; storage in 20261127000400_storage.sql.

-- ---------------------------------------------------------------- enums
create type public.user_role as enum ('learner', 'instructor', 'admin');
create type public.course_status as enum ('draft', 'in_review', 'published', 'archived');
create type public.course_level as enum ('beginner', 'intermediate', 'advanced');
create type public.lesson_kind as enum ('video', 'article', 'quiz', 'assignment');
create type public.progress_status as enum ('in_progress', 'completed');
create type public.submission_status as enum ('submitted', 'graded');
create type public.application_status as enum ('pending', 'approved', 'declined');

-- ---------------------------------------------------------------- shared helpers
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Parses a storage path segment as a uuid; null when it is not one (keeps storage policies from erroring).
create function public.path_uuid(p text) returns uuid
language sql immutable set search_path = '' as $$
  select case when p ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then p::uuid end
$$;

-- ---------------------------------------------------------------- people
-- Public profile: everything here is visible to everyone (instructor cards, rosters).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  avatar_path text,
  bio text check (char_length(bio) <= 1000),
  role public.user_role not null default 'learner',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Private account data: readable only by the user and admins.
create table public.profile_private (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  interests uuid[] not null default '{}',
  weekly_goal_min int check (weekly_goal_min in (30, 60, 120, 180)),
  onboarded_at timestamptz,
  suspended boolean not null default false,
  suspended_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.instructor_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  headline text not null check (char_length(headline) between 3 and 120),
  expertise text not null check (char_length(expertise) between 10 and 2000),
  sample_url text check (sample_url ~ '^https?://'),
  status public.application_status not null default 'pending',
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create unique index instructor_applications_one_pending on public.instructor_applications (user_id) where status = 'pending';
create index instructor_applications_status on public.instructor_applications (status, created_at);

-- ---------------------------------------------------------------- catalog
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 60),
  glyph text not null default 'book-open',
  position int not null default 0
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.profiles (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null check (char_length(title) between 3 and 120),
  subtitle text check (char_length(subtitle) <= 200),
  summary text not null default '' check (char_length(summary) <= 5000),
  outcomes text[] not null default '{}',
  level public.course_level not null default 'beginner',
  cover_path text,
  cover_seed int not null default floor(random() * 2147483647)::int,
  status public.course_status not null default 'draft',
  review_note text check (char_length(review_note) <= 2000),
  published_at timestamptz,
  enrollment_count int not null default 0, -- maintained by trigger; visitors cannot read enrollments
  search tsvector generated always as (
    setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english'::regconfig, coalesce(subtitle, '')), 'B') ||
    setweight(to_tsvector('english'::regconfig, coalesce(summary, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index courses_status_published on public.courses (status, published_at desc);
create index courses_instructor on public.courses (instructor_id);
create index courses_category on public.courses (category_id);
create index courses_search on public.courses using gin (search);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  position int not null check (position >= 0),
  created_at timestamptz not null default now(),
  constraint modules_position_unique unique (course_id, position) deferrable initially deferred
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade, -- copied from module by trigger, used by RLS
  title text not null check (char_length(title) between 1 and 120),
  kind public.lesson_kind not null,
  position int not null check (position >= 0),
  duration_sec int not null default 0 check (duration_sec >= 0),
  is_preview boolean not null default false,
  pass_score int check (pass_score between 0 and 100),
  max_attempts int not null default 0 check (max_attempts >= 0), -- 0 = unlimited
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lessons_position_unique unique (module_id, position) deferrable initially deferred
);
create index lessons_course on public.lessons (course_id);

-- Gated lesson body, split from lessons so the syllabus can be public while content is not.
create table public.lesson_content (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  body_md text check (char_length(body_md) <= 100000),
  video_path text,
  video_url text check (video_url ~ '^https://'),
  updated_at timestamptz not null default now()
);

create table public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  file_path text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  created_at timestamptz not null default now()
);
create index lesson_resources_lesson on public.lesson_resources (lesson_id);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  position int not null check (position >= 0),
  prompt text not null check (char_length(prompt) between 1 and 2000),
  kind text not null check (kind in ('single', 'multi', 'true_false')),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 8),
  explanation text check (char_length(explanation) <= 2000),
  created_at timestamptz not null default now()
);
create index quiz_questions_lesson on public.quiz_questions (lesson_id, position);

-- Answer keys: never readable by learners; grading happens inside submit_quiz_attempt().
create table public.quiz_keys (
  question_id uuid primary key references public.quiz_questions (id) on delete cascade,
  correct_ids text[] not null check (cardinality(correct_ids) >= 1)
);

-- ---------------------------------------------------------------- learning
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  last_lesson_id uuid references public.lessons (id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index enrollments_course on public.enrollments (course_id, created_at);

create table public.lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade, -- set by trigger
  status public.progress_status not null default 'in_progress',
  position_sec int not null default 0 check (position_sec >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index lesson_progress_course_user on public.lesson_progress (course_id, user_id);
create index lesson_progress_user_updated on public.lesson_progress (user_id, updated_at desc);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  position_sec int check (position_sec >= 0),
  created_at timestamptz not null default now()
);
create index notes_user_lesson on public.notes (user_id, lesson_id, created_at);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  answers jsonb not null,
  score int not null check (score between 0 and 100),
  passed boolean not null,
  created_at timestamptz not null default now()
);
create index quiz_attempts_user_lesson on public.quiz_attempts (user_id, lesson_id);
create index quiz_attempts_course on public.quiz_attempts (course_id);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade, -- set by trigger
  body_text text check (char_length(body_text) <= 20000),
  file_path text,
  status public.submission_status not null default 'submitted',
  grade int check (grade between 0 and 100),
  feedback text check (char_length(feedback) <= 5000),
  graded_by uuid references public.profiles (id) on delete set null,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id),
  check (body_text is not null or file_path is not null)
);
create index submissions_grading_queue on public.submissions (course_id, status, created_at);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user on public.notifications (user_id, created_at desc, id);
create index notifications_unread on public.notifications (user_id) where read_at is null;

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_table text not null,
  target_id uuid,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_created on public.audit_log (created_at desc);

-- ---------------------------------------------------------------- updated_at
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger profile_private_touch before update on public.profile_private for each row execute function public.touch_updated_at();
create trigger courses_touch before update on public.courses for each row execute function public.touch_updated_at();
create trigger lessons_touch before update on public.lessons for each row execute function public.touch_updated_at();
create trigger lesson_content_touch before update on public.lesson_content for each row execute function public.touch_updated_at();
create trigger lesson_progress_touch before update on public.lesson_progress for each row execute function public.touch_updated_at();
create trigger submissions_touch before update on public.submissions for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- denormalised course_id
-- Rows that hang off a lesson carry course_id for cheap RLS checks; it is always derived, never trusted from the client.
create function public.set_course_id_from_module() returns trigger
language plpgsql set search_path = '' as $$
begin
  select m.course_id into new.course_id from public.modules m where m.id = new.module_id;
  if new.course_id is null then
    raise exception 'Module not found' using errcode = 'P0002';
  end if;
  return new;
end $$;
create trigger lessons_course_id before insert or update of module_id on public.lessons
  for each row execute function public.set_course_id_from_module();

create function public.set_course_id_from_lesson() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select l.course_id into new.course_id from public.lessons l where l.id = new.lesson_id;
  if new.course_id is null then
    raise exception 'Lesson not found' using errcode = 'P0002';
  end if;
  return new;
end $$;
create trigger lesson_progress_course_id before insert on public.lesson_progress
  for each row execute function public.set_course_id_from_lesson();
create trigger submissions_course_id before insert on public.submissions
  for each row execute function public.set_course_id_from_lesson();
create trigger quiz_attempts_course_id before insert on public.quiz_attempts
  for each row execute function public.set_course_id_from_lesson();

-- ---------------------------------------------------------------- catalog view
-- security_invoker: callers only see courses their RLS allows (published, own, or admin).
create view public.course_cards with (security_invoker = true) as
select
  c.id, c.slug, c.title, c.subtitle, c.summary, c.level, c.status, c.cover_path, c.cover_seed,
  c.published_at, c.enrollment_count, c.search, c.category_id, c.instructor_id,
  cat.slug as category_slug, cat.name as category_name, cat.glyph as category_glyph,
  p.full_name as instructor_name,
  coalesce(ls.lesson_count, 0) as lesson_count,
  coalesce(ls.duration_sec, 0) as duration_sec
from public.courses c
join public.profiles p on p.id = c.instructor_id
left join public.categories cat on cat.id = c.category_id
left join lateral (
  select count(*)::int as lesson_count, sum(l.duration_sec)::int as duration_sec
  from public.lessons l where l.course_id = c.id
) ls on true;
