-- Greenhorn account sync: run once in the Supabase SQL editor.
-- Every row belongs to one account and only that account can read or change it.

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  created_at timestamptz not null default now()
);

create sequence public.items_seq;

-- One row per log record (trip, entry or spot), stored as the phone keeps it.
create table public.items (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  kind text not null,
  u bigint not null,                 -- when the record last changed on a device (ms)
  deleted boolean not null default false,
  data jsonb not null,
  seq bigint not null default nextval('public.items_seq'),  -- server order, so a device can ask "what is new since I last looked"
  primary key (user_id, id)
);
create index items_user_seq on public.items (user_id, seq);

-- The newest edit wins; an older copy arriving late is ignored.
create function public.items_keep_newest() returns trigger language plpgsql as $$
begin
  if new.u <= old.u then return null; end if;
  new.user_id := old.user_id;
  new.seq := nextval('public.items_seq');
  return new;
end $$;
create trigger items_keep_newest before update on public.items
  for each row execute function public.items_keep_newest();

alter table public.profiles enable row level security;
alter table public.items enable row level security;

create policy "own profile read"   on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile create" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "own profile change" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own items read"   on public.items for select to authenticated using (user_id = (select auth.uid()));
create policy "own items create" on public.items for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own items change" on public.items for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.profiles, public.items from anon;
grant select, insert, update on public.profiles, public.items to authenticated;
grant usage on sequence public.items_seq to authenticated;

-- Lets a signed-in person delete their own account and everything in it (the App Store requires this).
create function public.delete_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
