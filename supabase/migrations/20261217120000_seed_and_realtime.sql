insert into public.seasons (id,name,slug,start_date,end_date,status,registration_open) values
('11111111-1111-4111-8111-111111111111','Season 1','season-1','2024-01-10','2024-02-10','completed',false),
('11111111-1111-4111-8111-111111111112','Season 2','season-2','2025-01-10','2025-02-12','completed',false),
('11111111-1111-4111-8111-111111111113','Season 3','season-3','2026-01-10','2026-02-12','completed',false),
('11111111-1111-4111-8111-111111111114','Season 4','season-4',null,null,'upcoming',true)
on conflict (slug) do nothing;

insert into public.teams (id,season_id,name,slug,captain_name,status) values
('22222222-2222-4222-8222-222222222221','11111111-1111-4111-8111-111111111113','Team Dominators','team-dominators','Rifat Rahman Roki','active'),
('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111113','Fire OSB','fire-osb','Md Shanto','active'),
('22222222-2222-4222-8222-222222222223','11111111-1111-4111-8111-111111111112','Bangla Tiger','bangla-tiger','Reshan Rupom','inactive'),
('22222222-2222-4222-8222-222222222224','11111111-1111-4111-8111-111111111113','Fighter Boys','fighter-boys','Md Sojib','active')
on conflict (season_id,slug) do nothing;

insert into public.players (id,season_id,team_id,name,position,shirt_number) values
('33333333-3333-4333-8333-333333333331','11111111-1111-4111-8111-111111111113','22222222-2222-4222-8222-222222222221','Rifat Rahman Roki','forward',10),
('33333333-3333-4333-8333-333333333332','11111111-1111-4111-8111-111111111113','22222222-2222-4222-8222-222222222222','Md Shanto','midfielder',8),
('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111113','22222222-2222-4222-8222-222222222222','Mostakim Mahmud Rauf','goalkeeper',1),
('33333333-3333-4333-8333-333333333334','11111111-1111-4111-8111-111111111112','22222222-2222-4222-8222-222222222223','Md Sojib','forward',9)
on conflict (id) do nothing;

insert into public.fixtures (id,season_id,home_team_id,away_team_id,kickoff_at,venue,status,home_score,away_score) values
('44444444-4444-4444-8444-444444444441','11111111-1111-4111-8111-111111111114','22222222-2222-4222-8222-222222222221','22222222-2222-4222-8222-222222222222','2027-01-10 15:30:00+06','Selamer Dokan Field','scheduled',null,null),
('44444444-4444-4444-8444-444444444442','11111111-1111-4111-8111-111111111114','22222222-2222-4222-8222-222222222224','22222222-2222-4222-8222-222222222223','2027-01-11 16:30:00+06','Selamer Dokan Field','scheduled',null,null),
('44444444-4444-4444-8444-444444444443','11111111-1111-4111-8111-111111111113','22222222-2222-4222-8222-222222222221','22222222-2222-4222-8222-222222222222','2026-02-12 15:30:00+06','Selamer Dokan Field','completed',3,1)
on conflict (id) do nothing;

insert into public.awards (id,season_id,player_id,recipient_name,team_name,award_type,sort_order) values
('55555555-5555-4555-8555-555555555551','11111111-1111-4111-8111-111111111113','33333333-3333-4333-8333-333333333331','Rifat Rahman Roki','Team Dominators','Man of the match',1),
('55555555-5555-4555-8555-555555555552','11111111-1111-4111-8111-111111111113','33333333-3333-4333-8333-333333333332','Md Shanto','Fire OSB','Player of the tournament',2),
('55555555-5555-4555-8555-555555555553','11111111-1111-4111-8111-111111111113','33333333-3333-4333-8333-333333333333','Mostakim Mahmud Rauf','Fire OSB','Best goalkeeper',3)
on conflict (id) do nothing;

insert into public.news (id,title,slug,category,summary,body_html,status,published_at) values
('66666666-6666-4666-8666-666666666661','Team registration is open','team-registration-is-open','Season 4','Get your squad ready and submit the registration form on our website.','<p>Get your squad ready and submit the registration form on our website.</p>','published','2026-12-15 00:00:00+06'),
('66666666-6666-4666-8666-666666666662','Fixtures coming soon','fixtures-coming-soon','Tournament update','The official match schedule will be published after teams are confirmed.','<p>The official match schedule will be published after teams are confirmed.</p>','draft',null),
('66666666-6666-4666-8666-666666666663','Thank you to our sponsors','thank-you-to-our-sponsors','Community','SDT is made possible by the supporters and partners of Selamer Dokan.','<p>SDT is made possible by the supporters and partners of Selamer Dokan.</p>','published','2026-12-10 00:00:00+06')
on conflict (slug) do nothing;

insert into public.sponsors (name,sponsor_type,sort_order) values
('Shaiful Islam Nipu','official sponsor',1),('Al Shiblu Noman','official sponsor',2),('Nayem Islam','official sponsor',3),('Ahsan Ahmmed','official sponsor',4),('Md Rasel','official sponsor',5),('Md Riaz','official sponsor',6),('Yeasin Arafat Rakib','official sponsor',7)
on conflict do nothing;

do $$
declare table_name text;
begin
  foreach table_name in array array['seasons','teams','players','fixtures','awards','news','gallery','sponsors','registrations','site_settings','profiles','admin_invitations']
  loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=table_name) then
      execute format('alter publication supabase_realtime add table public.%I',table_name);
    end if;
  end loop;
end $$;
