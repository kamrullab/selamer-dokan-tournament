create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create table public.health_checks (
  id bigint generated always as identity primary key,
  checked_at timestamptz not null default now(),
  status text not null default 'healthy' check (status in ('healthy','warning','failed')),
  source text not null default 'daily-cron',
  message text not null default 'Website and database scheduled ping completed.'
);

alter table public.health_checks enable row level security;
create policy "admins read health history" on public.health_checks for select to authenticated using (public.is_admin());

create or replace function public.run_daily_health_check()
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.health_checks (status,source,message)
  values ('healthy','daily-cron','Daily database check completed and website ping requested.');
  perform net.http_get(url := 'https://selamerdokantournament.xyz/api/health', timeout_milliseconds := 10000);
  delete from public.health_checks where checked_at < now() - interval '90 days';
end;
$$;

do $$
declare existing_job bigint;
begin
  select jobid into existing_job from cron.job where jobname = 'sdt-daily-health-check' limit 1;
  if existing_job is not null then perform cron.unschedule(existing_job); end if;
  perform cron.schedule('sdt-daily-health-check','15 2 * * *','select public.run_daily_health_check();');
end $$;

select public.run_daily_health_check();

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='health_checks') then
    alter publication supabase_realtime add table public.health_checks;
  end if;
end $$;
