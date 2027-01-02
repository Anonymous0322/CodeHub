-- Promote course categories to learning tracks and link each course to one track.
alter table public.course_categories
  add column if not exists icon text not null default '💻';

alter table public.courses
  add column if not exists category_id uuid;

update public.courses as course
set category_id = category.id
from public.course_categories as category
where course.category_id is null
  and course.category_slug = category.slug;

insert into public.course_categories (slug, name, description, icon, order_index)
select 'general', 'General', 'Other learning tracks and courses.', '📚',
       coalesce((select max(order_index) + 1 from public.course_categories), 0)
where exists (select 1 from public.courses where category_id is null)
on conflict (slug) do nothing;

update public.courses
set category_id = (select id from public.course_categories where slug = 'general')
where category_id is null;

alter table public.courses
  alter column category_id set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'courses_category_id_fkey'
      and conrelid = 'public.courses'::regclass
  ) then
    alter table public.courses
      add constraint courses_category_id_fkey
      foreign key (category_id) references public.course_categories(id);
  end if;
end;
$$;

create index if not exists courses_category_order_idx
  on public.courses (category_id, order_index);

alter table public.profiles
  add column if not exists selected_category_id uuid
  references public.course_categories(id) on delete set null;

grant update (selected_category_id) on public.profiles to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'course_categories'
    ) then
    alter publication supabase_realtime add table public.course_categories;
  end if;
end;
$$;
