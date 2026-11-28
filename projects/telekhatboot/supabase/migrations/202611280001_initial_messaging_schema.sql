-- TELEKHATBOOT initial messaging schema (design artifact; not deployed).
-- Message bodies are opaque client-encrypted envelopes. This schema does NOT implement E2EE.
begin;

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique
    check (username ~ '^[a-zA-Z0-9_]{3,32}$'),
  display_name text not null check (char_length(display_name) between 1 and 80),
  preferred_locale text not null default 'ar'
    check (preferred_locale in ('ar', 'en', 'fr')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  requested_locale text := coalesce(new.raw_user_meta_data ->> 'preferred_locale', 'ar');
  requested_username text := new.raw_user_meta_data ->> 'username';
begin
  insert into public.profiles (id, username, display_name, preferred_locale)
  values (
    new.id,
    case
      when requested_username ~ '^[a-zA-Z0-9_]{3,32}$' then requested_username
      else replace(new.id::text, '-', '')
    end,
    left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), 'New user'), 80),
    case when requested_locale in ('ar', 'en', 'fr') then requested_locale else 'ar' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users for each row
  execute function public.handle_new_user_profile();

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles for each row
  execute function public.set_updated_at();

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'direct' check (kind = 'direct'),
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_low < user_high),
  unique (user_low, user_high)
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  client_message_id uuid not null,
  protocol_version text not null check (char_length(protocol_version) between 1 and 32),
  envelope_base64 text not null check (char_length(envelope_base64) between 1 and 90000),
  created_at timestamptz not null default now(),
  unique (sender_id, client_message_id)
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at desc, id desc);
create index if not exists user_blocks_reverse_lookup_idx
  on public.user_blocks (blocked_id, blocker_id);

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.user_blocks enable row level security;
alter table public.messages enable row level security;

create policy "profiles are readable by authenticated users"
  on public.profiles for select to authenticated using (true);
create policy "users create their own profile"
  on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "participants read their conversations"
  on public.conversations for select to authenticated
  using ((select auth.uid()) in (user_low, user_high));
create policy "participants create direct conversations"
  on public.conversations for insert to authenticated
  with check (
    (select auth.uid()) in (user_low, user_high)
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = user_low and b.blocked_id = user_high)
         or (b.blocker_id = user_high and b.blocked_id = user_low)
    )
  );
create policy "users read their own block list"
  on public.user_blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
create policy "users create their own blocks"
  on public.user_blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()));
create policy "users remove their own blocks"
  on public.user_blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));
create policy "participants read conversation envelopes"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (select auth.uid()) in (c.user_low, c.user_high)
    )
  );
create policy "participants send opaque envelopes"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (select auth.uid()) in (c.user_low, c.user_high)
        and not exists (
          select 1 from public.user_blocks b
          where (b.blocker_id = c.user_low and b.blocked_id = c.user_high)
             or (b.blocker_id = c.user_high and b.blocked_id = c.user_low)
        )
    )
  );

create or replace function public.reject_blocked_conversation()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = new.user_low and b.blocked_id = new.user_high)
       or (b.blocker_id = new.user_high and b.blocked_id = new.user_low)
  ) then
    raise exception 'conversation unavailable' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.reject_blocked_conversation() from public, anon, authenticated;
create trigger conversations_reject_blocked
before insert on public.conversations for each row
execute function public.reject_blocked_conversation();

create or replace function public.reject_message_when_blocked()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare low_id uuid; high_id uuid;
begin
  select c.user_low, c.user_high into low_id, high_id
  from public.conversations c where c.id = new.conversation_id;
  if low_id is null then
    raise exception 'conversation not found' using errcode = 'P0002';
  end if;
  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = low_id and b.blocked_id = high_id)
       or (b.blocker_id = high_id and b.blocked_id = low_id)
  ) then
    raise exception 'message unavailable' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.reject_message_when_blocked() from public, anon, authenticated;
create trigger messages_reject_blocked
before insert on public.messages for each row
execute function public.reject_message_when_blocked();

create or replace function public.create_direct_conversation(other_user_id uuid)
returns public.conversations
language plpgsql security invoker set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  low_id uuid;
  high_id uuid;
  result public.conversations;
begin
  if current_user_id is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  if other_user_id is null or other_user_id = current_user_id then
    raise exception 'invalid recipient' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles p where p.id = other_user_id) then
    raise exception 'recipient not found' using errcode = 'P0002';
  end if;
  low_id := least(current_user_id, other_user_id);
  high_id := greatest(current_user_id, other_user_id);
  insert into public.conversations (user_low, user_high)
  values (low_id, high_id)
  on conflict (user_low, user_high) do nothing;
  select * into result from public.conversations c
  where c.user_low = low_id and c.user_high = high_id;
  return result;
end;
$$;

revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
revoke all on function public.create_direct_conversation(uuid) from public, anon;
grant execute on function public.create_direct_conversation(uuid) to authenticated;
revoke all on table public.profiles, public.conversations,
  public.user_blocks, public.messages from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (username, display_name, preferred_locale, avatar_url)
  on table public.profiles to authenticated;
grant select, insert on table public.conversations to authenticated;
grant select, insert, delete on table public.user_blocks to authenticated;
grant select, insert on table public.messages to authenticated;

-- Enable Supabase Realtime message events when the managed publication exists.
-- If the publication is absent in a local test database, the migration remains valid.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'messages'
     ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end;
$$;

commit;
