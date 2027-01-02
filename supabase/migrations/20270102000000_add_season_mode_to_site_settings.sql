alter table public.site_settings
  add column if not exists season_mode text not null default 'off'
  check (season_mode in ('winter', 'spring', 'summer', 'autumn', 'off'));
