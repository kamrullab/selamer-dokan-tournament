alter table public.profiles add column if not exists email text;

update public.profiles as profile
set email = lower(auth_user.email)
from auth.users as auth_user
where profile.id = auth_user.id;

create unique index if not exists profiles_email_idx on public.profiles (lower(email)) where email is not null;

create or replace function public.handle_new_user()
returns trigger security definer set search_path = public language plpgsql as $$
declare
  assigned_role public.user_role;
begin
  assigned_role := case
    when lower(new.email) = 'mr.kamrul61@gmail.com' then 'superadmin'::public.user_role
    else 'viewer'::public.user_role
  end;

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
          else public.profiles.role
        end;

  return new;
end;
$$;
