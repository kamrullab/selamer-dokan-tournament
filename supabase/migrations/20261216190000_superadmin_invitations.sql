create table public.admin_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role public.user_role not null default 'admin',
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  invited_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique (email),
  check (role in ('admin','editor'))
);

alter table public.admin_invitations enable row level security;

create policy "superadmin manages invitations"
on public.admin_invitations for all to authenticated
using (public.is_superadmin())
with check (public.is_superadmin());

create or replace function public.invite_admin(target_email text, target_role public.user_role default 'admin')
returns public.admin_invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text := lower(trim(target_email));
  invitation public.admin_invitations;
  existing_profile_id uuid;
begin
  if not public.is_superadmin() then
    raise exception 'Only the superadmin can invite administrators';
  end if;

  if normalized_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
    raise exception 'Enter a valid email address';
  end if;

  if normalized_email = 'mr.kamrul61@gmail.com' then
    raise exception 'The protected superadmin account cannot be invited';
  end if;

  if target_role not in ('admin','editor') then
    raise exception 'Invitations may grant only admin or editor access';
  end if;

  select id into existing_profile_id
  from public.profiles
  where lower(email) = normalized_email and role <> 'superadmin'
  limit 1;

  if existing_profile_id is not null then
    update public.profiles set role = target_role where id = existing_profile_id;
  end if;

  insert into public.admin_invitations (email, role, status, invited_by, accepted_at)
  values (
    normalized_email,
    target_role,
    case when existing_profile_id is null then 'pending' else 'accepted' end,
    auth.uid(),
    case when existing_profile_id is null then null else now() end
  )
  on conflict (email) do update
    set role = excluded.role,
        status = excluded.status,
        invited_by = excluded.invited_by,
        accepted_at = excluded.accepted_at,
        created_at = now()
  returning * into invitation;

  return invitation;
end;
$$;

revoke all on function public.invite_admin(text, public.user_role) from public;
grant execute on function public.invite_admin(text, public.user_role) to authenticated;

create or replace function public.handle_new_user()
returns trigger security definer set search_path = public language plpgsql as $$
declare
  assigned_role public.user_role;
begin
  if lower(new.email) = 'mr.kamrul61@gmail.com' then
    assigned_role := 'superadmin'::public.user_role;
  else
    select role into assigned_role
    from public.admin_invitations
    where email = lower(new.email) and status = 'pending'
    limit 1;
    assigned_role := coalesce(assigned_role, 'viewer'::public.user_role);
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    assigned_role
  )
  on conflict (id) do update
    set email = lower(new.email),
        full_name = coalesce(public.profiles.full_name, new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
        role = case
          when lower(new.email) = 'mr.kamrul61@gmail.com' then 'superadmin'::public.user_role
          when public.profiles.role = 'viewer' then assigned_role
          else public.profiles.role
        end;

  update public.admin_invitations
  set status = 'accepted', accepted_at = now()
  where email = lower(new.email) and status = 'pending';

  return new;
end;
$$;
