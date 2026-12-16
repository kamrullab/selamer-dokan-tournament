create extension if not exists pgcrypto;

create type public.user_role as enum ('admin', 'editor', 'viewer');
create type public.content_status as enum ('draft', 'published', 'archived');
create type public.registration_status as enum ('pending', 'accepted', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role public.user_role not null default 'viewer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  start_date date,
  end_date date,
  status text not null default 'upcoming' check (status in ('upcoming','active','completed')),
  registration_open boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  season_id uuid references public.seasons(id) on delete set null,
  name text not null,
  slug text not null,
  captain_name text,
  logo_url text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (season_id, slug)
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  season_id uuid references public.seasons(id) on delete set null,
  team_id uuid references public.teams(id) on delete set null,
  name text not null,
  position text check (position in ('goalkeeper','defender','midfielder','forward')),
  shirt_number integer check (shirt_number between 1 and 99),
  photo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.fixtures (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  home_team_id uuid not null references public.teams(id) on delete restrict,
  away_team_id uuid not null references public.teams(id) on delete restrict,
  kickoff_at timestamptz not null,
  venue text not null,
  status text not null default 'scheduled' check (status in ('scheduled','live','completed','postponed','cancelled')),
  home_score integer check (home_score >= 0),
  away_score integer check (away_score >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (home_team_id <> away_team_id),
  check ((status = 'completed' and home_score is not null and away_score is not null) or status <> 'completed')
);

create table public.awards (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete cascade,
  player_id uuid references public.players(id) on delete set null,
  recipient_name text not null,
  team_name text,
  award_type text not null,
  photo_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text,
  summary text,
  body_html text not null,
  cover_url text,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gallery (
  id uuid primary key default gen_random_uuid(),
  season_id uuid references public.seasons(id) on delete set null,
  title text not null,
  image_url text not null,
  alt_text text not null,
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sponsor_type text not null default 'official sponsor',
  logo_url text,
  website_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  season_id uuid references public.seasons(id) on delete set null,
  team_name text not null check (char_length(team_name) between 2 and 100),
  captain_name text not null check (char_length(captain_name) between 2 and 100),
  phone text not null check (phone ~ '^01[3-9][0-9]{8}$'),
  email text,
  player_count integer not null check (player_count between 5 and 30),
  message text check (char_length(message) <= 1000),
  status public.registration_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index registrations_pending_team_name_idx
  on public.registrations (lower(team_name)) where status = 'pending';

create table public.site_settings (
  id boolean primary key default true check (id),
  tournament_name text not null default 'Selamer Dokan Tournament',
  current_season text not null default 'Season 4',
  registration_open boolean not null default true,
  facebook_url text,
  contact_phone text,
  public_address text,
  map_label text not null default 'Noakhali',
  map_latitude numeric(9,6) not null default 22.869600,
  map_longitude numeric(9,6) not null default 91.099500,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id, facebook_url, public_address)
values (true, 'https://www.facebook.com/selamerdokantournament', 'Selamer Dokan, Mirwarishpur Union, Begumganj, Noakhali, Bangladesh')
on conflict (id) do nothing;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array['profiles','seasons','teams','players','fixtures','awards','news','gallery','sponsors','registrations','site_settings']
  loop
    execute format('create trigger set_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name, table_name);
  end loop;
end $$;

create or replace function public.handle_new_user()
returns trigger security definer set search_path = public language plpgsql as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin','editor')
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.seasons enable row level security;
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.fixtures enable row level security;
alter table public.awards enable row level security;
alter table public.news enable row level security;
alter table public.gallery enable row level security;
alter table public.sponsors enable row level security;
alter table public.registrations enable row level security;
alter table public.site_settings enable row level security;

create policy "profiles read own" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "admins manage profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read seasons" on public.seasons for select to anon, authenticated using (true);
create policy "public read teams" on public.teams for select to anon, authenticated using (status = 'active');
create policy "public read players" on public.players for select to anon, authenticated using (is_active);
create policy "public read fixtures" on public.fixtures for select to anon, authenticated using (true);
create policy "public read awards" on public.awards for select to anon, authenticated using (true);
create policy "public read published news" on public.news for select to anon, authenticated using (status = 'published');
create policy "public read published gallery" on public.gallery for select to anon, authenticated using (status = 'published');
create policy "public read active sponsors" on public.sponsors for select to anon, authenticated using (is_active);
create policy "public read settings" on public.site_settings for select to anon, authenticated using (true);

create policy "admins manage seasons" on public.seasons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage teams" on public.teams for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage players" on public.players for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage fixtures" on public.fixtures for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage awards" on public.awards for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage news" on public.news for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage gallery" on public.gallery for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage sponsors" on public.sponsors for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage settings" on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public submit registration" on public.registrations for insert to anon, authenticated
with check (status = 'pending' and reviewed_by is null and reviewed_at is null);
create policy "admins manage registrations" on public.registrations for all to authenticated
using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('player-photos','player-photos',true,5242880,array['image/jpeg','image/png','image/webp']),
  ('gallery','gallery',true,10485760,array['image/jpeg','image/png','image/webp']),
  ('sponsor-logos','sponsor-logos',true,5242880,array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "public view tournament media" on storage.objects for select to anon, authenticated
using (bucket_id in ('player-photos','gallery','sponsor-logos'));
create policy "admins upload tournament media" on storage.objects for insert to authenticated
with check (bucket_id in ('player-photos','gallery','sponsor-logos') and public.is_admin());
create policy "admins update tournament media" on storage.objects for update to authenticated
using (bucket_id in ('player-photos','gallery','sponsor-logos') and public.is_admin())
with check (bucket_id in ('player-photos','gallery','sponsor-logos') and public.is_admin());
create policy "admins delete tournament media" on storage.objects for delete to authenticated
using (bucket_id in ('player-photos','gallery','sponsor-logos') and public.is_admin());

create index teams_season_id_idx on public.teams(season_id);
create index players_team_id_idx on public.players(team_id);
create index players_season_id_idx on public.players(season_id);
create index fixtures_season_kickoff_idx on public.fixtures(season_id, kickoff_at);
create index awards_season_idx on public.awards(season_id, sort_order);
create index news_status_published_idx on public.news(status, published_at desc);
create index gallery_status_sort_idx on public.gallery(status, sort_order);
create index registrations_status_created_idx on public.registrations(status, created_at desc);
