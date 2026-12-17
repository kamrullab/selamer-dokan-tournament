alter table public.site_settings
  add column if not exists map_url text;

alter table public.site_settings
  add constraint site_settings_map_url_valid
  check (map_url is null or map_url ~* '^https://');
