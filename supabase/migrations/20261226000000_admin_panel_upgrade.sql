-- Safe, additive, idempotent migration for the CodeHub Admin Panel upgrade.
-- Preserves all existing tables, records, functions, and policies.

-- 1. Optional metadata columns on public.courses
alter table public.courses
  add column if not exists cover_image_url text,
  add column if not exists category_slug text,
  add column if not exists updated_at timestamptz not null default now();

-- 2. Categories table
create table if not exists public.course_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and char_length(slug) between 1 and 80),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  color text not null default '#3b82f6' check (char_length(color) between 4 and 30),
  order_index integer not null default 0,
  is_active boolean not null default true,
  translations jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.course_categories enable row level security;

drop policy if exists "Course categories readable publicly" on public.course_categories;
create policy "Course categories readable publicly"
  on public.course_categories for select
  using (is_active or (select public.is_admin()));

drop policy if exists "Admins manage course categories" on public.course_categories;
create policy "Admins manage course categories"
  on public.course_categories for all
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on public.course_categories from anon, authenticated;
grant select on public.course_categories to anon, authenticated;
grant insert, update, delete on public.course_categories to authenticated;

-- 3. Website settings table
create table if not exists public.site_settings (
  id text primary key check (id = 'default'),
  site_name text not null default 'CodeHub' check (char_length(site_name) between 1 and 120),
  site_tagline text not null default 'Learn to code interactively' check (char_length(site_tagline) <= 240),
  support_email text not null default '' check (char_length(support_email) <= 200),
  default_language text not null default 'uz' check (default_language in ('uz', 'ru', 'en')),
  registration_enabled boolean not null default true,
  maintenance_mode boolean not null default false,
  announcement_text text not null default '' check (char_length(announcement_text) <= 500),
  announcement_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

alter table public.site_settings enable row level security;

drop policy if exists "Site settings readable publicly" on public.site_settings;
create policy "Site settings readable publicly"
  on public.site_settings for select
  using (true);

drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings"
  on public.site_settings for all
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;

insert into public.site_settings (id)
values ('default')
on conflict (id) do nothing;

-- 4. Admin dashboard statistics RPC (aggregate only, no sensitive auth data)
create or replace function public.get_admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  total_users bigint;
  active_users bigint;
  banned_users bigint;
  admin_users bigint;
  active_last_7_days bigint;
  active_last_30_days bigint;
  total_quiz_attempts bigint;
  total_lesson_completions bigint;
  open_feedback bigint;
  open_reports bigint;
  today date := (now() at time zone 'Asia/Tashkent')::date;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  select
    count(*),
    count(*) filter (where status = 'active'),
    count(*) filter (where status = 'banned'),
    count(*) filter (where role in ('creator', 'admin'))
  into total_users, active_users, banned_users, admin_users
  from public.profiles;

  select
    count(*) filter (
      where exists (
        select 1 from unnest(lp.active_days) as d where d >= today - 6
      )
    ),
    count(*) filter (
      where exists (
        select 1 from unnest(lp.active_days) as d where d >= today - 29
      )
    ),
    coalesce(sum(cardinality(lp.completed_lesson_ids)), 0)
  into active_last_7_days, active_last_30_days, total_lesson_completions
  from public.learning_progress as lp;

  select count(*) into total_quiz_attempts from public.quiz_results;
  select count(*) into open_feedback from public.lesson_feedback where status = 'open';

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'forum_reports') then
    execute 'select count(*) from public.forum_reports where status = ''open''' into open_reports;
  else
    open_reports := 0;
  end if;

  return jsonb_build_object(
    'totalUsers', coalesce(total_users, 0),
    'activeUsers', coalesce(active_users, 0),
    'bannedUsers', coalesce(banned_users, 0),
    'adminUsers', coalesce(admin_users, 0),
    'activeLast7Days', coalesce(active_last_7_days, 0),
    'activeLast30Days', coalesce(active_last_30_days, 0),
    'totalQuizAttempts', coalesce(total_quiz_attempts, 0),
    'totalLessonCompletions', coalesce(total_lesson_completions, 0),
    'openFeedback', coalesce(open_feedback, 0),
    'openReports', coalesce(open_reports, 0)
  );
end;
$$;

revoke all on function public.get_admin_dashboard_stats() from public, anon;
grant execute on function public.get_admin_dashboard_stats() to authenticated;

-- 5. Per-user learning activity summary RPC for Admin User Management
create or replace function public.get_user_activity_summary()
returns table (
  user_id uuid,
  completed_lessons integer,
  active_days_count integer,
  last_active_day date,
  quiz_count bigint,
  avg_quiz_percentage numeric
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  return query
    select
      p.id as user_id,
      coalesce(cardinality(lp.completed_lesson_ids), 0) as completed_lessons,
      coalesce(cardinality(lp.active_days), 0) as active_days_count,
      (select max(d) from unnest(lp.active_days) as d) as last_active_day,
      coalesce(qr.quiz_count, 0) as quiz_count,
      coalesce(round(qr.avg_pct, 1), 0) as avg_quiz_percentage
    from public.profiles as p
    left join public.learning_progress as lp on lp.user_id = p.id
    left join (
      select
        q.user_id,
        count(*)::bigint as quiz_count,
        avg(q.percentage)::numeric as avg_pct
      from public.quiz_results as q
      group by q.user_id
    ) as qr on qr.user_id = p.id;
end;
$$;

revoke all on function public.get_user_activity_summary() from public, anon;
grant execute on function public.get_user_activity_summary() to authenticated;

-- 6. Daily user registrations & activity series (last 14 days) for dashboard charts
create or replace function public.get_admin_activity_series(days_count integer default 14)
returns table (
  day date,
  new_users bigint,
  active_learners bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  safe_days integer := least(greatest(coalesce(days_count, 14), 7), 90);
  today date := (now() at time zone 'Asia/Tashkent')::date;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.';
  end if;

  return query
    with series as (
      select generate_series(today - (safe_days - 1), today, interval '1 day')::date as d
    )
    select
      s.d as day,
      (select count(*)::bigint from public.profiles p where (p.created_at at time zone 'Asia/Tashkent')::date = s.d) as new_users,
      (select count(*)::bigint from public.learning_progress lp where s.d = any(lp.active_days)) as active_learners
    from series s
    order by s.d asc;
end;
$$;

revoke all on function public.get_admin_activity_series(integer) from public, anon;
grant execute on function public.get_admin_activity_series(integer) to authenticated;

-- 7. Course assets storage bucket for cover images & icons (admins upload, public read)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-assets',
  'course-assets',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
)
on conflict (id) do nothing;

drop policy if exists "Course assets are publicly readable" on storage.objects;
create policy "Course assets are publicly readable"
  on storage.objects for select
  using (bucket_id = 'course-assets');

drop policy if exists "Admins upload course assets" on storage.objects;
create policy "Admins upload course assets"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'course-assets' and (select public.is_admin()));

drop policy if exists "Admins update course assets" on storage.objects;
create policy "Admins update course assets"
  on storage.objects for update to authenticated
  using (bucket_id = 'course-assets' and (select public.is_admin()));

drop policy if exists "Admins delete course assets" on storage.objects;
create policy "Admins delete course assets"
  on storage.objects for delete to authenticated
  using (bucket_id = 'course-assets' and (select public.is_admin()));
