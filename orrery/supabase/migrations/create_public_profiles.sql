-- A profile someone has chosen to share. The row exists only while it is public: going private deletes it.
create table public.public_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16) check (handle ~ '^[0-9a-f]{16}$'),
  name text not null default '' check (char_length(name) <= 40),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 8000),
  updated_at timestamptz not null default now()
);
alter table public.public_profiles enable row level security;
revoke all on public.public_profiles from anon, authenticated;
grant select, delete on public.public_profiles to authenticated;
grant insert (user_id, name, data, updated_at), update (name, data, updated_at) on public.public_profiles to authenticated;
create policy "read own profile" on public.public_profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "share own profile" on public.public_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own profile" on public.public_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "unshare own profile" on public.public_profiles for delete to authenticated using ((select auth.uid()) = user_id);

-- The only way in for visitors: one profile, by its exact handle, without whose account it is.
create function public.shared_profile(h text)
returns table (name text, data jsonb, updated_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select p.name, p.data, p.updated_at from public.public_profiles p where p.handle = h $$;
revoke all on function public.shared_profile(text) from public;
grant execute on function public.shared_profile(text) to anon, authenticated;
