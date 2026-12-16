create or replace function public.handle_new_user()
returns trigger security definer set search_path = public language plpgsql as $$
declare
  assigned_role public.user_role;
begin
  assigned_role := case
    when lower(new.email) = 'mr.kamrul61@gmail.com' then 'superadmin'::public.user_role
    else 'viewer'::public.user_role
  end;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    assigned_role
  )
  on conflict (id) do update
    set role = case
      when lower(new.email) = 'mr.kamrul61@gmail.com' then 'superadmin'::public.user_role
      else public.profiles.role
    end;

  return new;
end;
$$;

update public.profiles as profile
set role = 'superadmin'::public.user_role
from auth.users as auth_user
where profile.id = auth_user.id
  and lower(auth_user.email) = 'mr.kamrul61@gmail.com';

create or replace function public.is_superadmin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'superadmin'
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('superadmin','admin','editor')
  );
$$;

revoke all on function public.is_superadmin() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.is_superadmin() to authenticated;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "profiles read own" on public.profiles;
drop policy if exists "admins manage profiles" on public.profiles;

create policy "users read own profile"
on public.profiles for select to authenticated
using (id = auth.uid());

create policy "admins read non-superadmins"
on public.profiles for select to authenticated
using (public.is_admin() and role <> 'superadmin');

create policy "superadmin manages all profiles"
on public.profiles for all to authenticated
using (public.is_superadmin())
with check (public.is_superadmin());

create or replace function public.set_user_role(target_user_id uuid, new_role public.user_role)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_profile public.profiles;
begin
  if not public.is_superadmin() then
    raise exception 'Only the superadmin can change user roles';
  end if;

  if target_user_id = auth.uid() then
    raise exception 'The superadmin cannot change their own role';
  end if;

  if new_role = 'superadmin'::public.user_role then
    raise exception 'A second superadmin cannot be created';
  end if;

  update public.profiles
  set role = new_role
  where id = target_user_id
    and role <> 'superadmin'::public.user_role
  returning * into updated_profile;

  if updated_profile.id is null then
    raise exception 'User profile was not found or is protected';
  end if;

  return updated_profile;
end;
$$;

revoke all on function public.set_user_role(uuid, public.user_role) from public;
grant execute on function public.set_user_role(uuid, public.user_role) to authenticated;
