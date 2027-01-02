alter table public.courses
  add column if not exists category_ids text[];

update public.courses
set category_ids = array[category_id::text]
where category_ids is null or cardinality(category_ids) = 0;

alter table public.courses
  alter column category_ids set default '{}'::text[],
  alter column category_ids set not null;
