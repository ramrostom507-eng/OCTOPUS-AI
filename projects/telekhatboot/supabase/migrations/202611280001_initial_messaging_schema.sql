-- TELEKHATBOOT Firebase Auth + Supabase data schema.
-- Firebase owns phone verification. Firebase UID is the stable text identity;
-- Supabase validates Firebase JWTs as a third-party auth provider.
-- This migration is a design artifact until explicitly deployed.
begin;

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id text primary key,
  username text not null unique
    check (username ~ '^[a-zA-Z0-9_]{3,32}$'),
  display_name text not null check (char_length(display_name) between 1 and 80),
  preferred_locale text not null default 'ar'
    check (preferred_locale in ('ar', 'en', 'fr')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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
  user_low text not null references public.profiles(id) on delete cascade,
  user_high text not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_low < user_high),
  unique (user_low, user_high)
);

create table if not exists public.user_blocks (
  blocker_id text not null references public.profiles(id) on delete cascade,
  blocked_id text not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id text not null references public.profiles(id) on delete cascade,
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

-- Restrict all authenticated operations to this exact Firebase project.
create policy "telekhatboot_firebase_only_profiles"
  on public.profiles as restrictive for all to authenticated
  using (auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot')
  with check (auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot');
create policy "telekhatboot_firebase_only_conversations"
  on public.conversations as restrictive for all to authenticated
  using (auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot')
  with check (auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot');
create policy "telekhatboot_firebase_only_blocks"
  on public.user_blocks as restrictive for all to authenticated
  using (auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot')
  with check (auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot');
create policy "telekhatboot_firebase_only_messages"
  on public.messages as restrictive for all to authenticated
  using (auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot')
  with check (auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot');

create policy "profiles are readable by authenticated users"
  on public.profiles for select to authenticated using (true);
create policy "users create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.jwt()->>'sub'));
create policy "users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.jwt()->>'sub'))
  with check (id = (select auth.jwt()->>'sub'));

create policy "participants read their conversations"
  on public.conversations for select to authenticated
  using ((select auth.jwt()->>'sub') in (user_low, user_high));
create policy "participants create direct conversations"
  on public.conversations for insert to authenticated
  with check (
    (select auth.jwt()->>'sub') in (user_low, user_high)
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = user_low and b.blocked_id = user_high)
         or (b.blocker_id = user_high and b.blocked_id = user_low)
    )
  );

create policy "users read their own block list"
  on public.user_blocks for select to authenticated
  using (blocker_id = (select auth.jwt()->>'sub'));
create policy "users create their own blocks"
  on public.user_blocks for insert to authenticated
  with check (blocker_id = (select auth.jwt()->>'sub'));
create policy "users remove their own blocks"
  on public.user_blocks for delete to authenticated
  using (blocker_id = (select auth.jwt()->>'sub'));

create policy "participants read conversation envelopes"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (select auth.jwt()->>'sub') in (c.user_low, c.user_high)
    )
  );
create policy "participants send opaque envelopes"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.jwt()->>'sub')
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (select auth.jwt()->>'sub') in (c.user_low, c.user_high)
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
drop trigger if exists conversations_reject_blocked on public.conversations;
create trigger conversations_reject_blocked
before insert on public.conversations for each row
execute function public.reject_blocked_conversation();

create or replace function public.reject_message_when_blocked()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare low_id text; high_id text;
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
drop trigger if exists messages_reject_blocked on public.messages;
create trigger messages_reject_blocked
before insert on public.messages
for each row execute function public.reject_message_when_blocked();

create or replace function public.create_direct_conversation(other_user_id text)
returns public.conversations
language plpgsql security invoker set search_path = ''
as $$
declare
  current_user_id text := auth.jwt()->>'sub';
  low_id text;
  high_id text;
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

revoke all on function public.create_direct_conversation(text) from public, anon;
grant execute on function public.create_direct_conversation(text) to authenticated;
revoke all on table public.profiles, public.conversations,
  public.user_blocks, public.messages from anon, authenticated;
grant select, insert on table public.profiles to authenticated;
grant update (display_name, preferred_locale, avatar_url)
  on public.profiles to authenticated;
grant select, insert on table public.conversations to authenticated;
grant select, insert, delete on table public.user_blocks to authenticated;
grant select, insert on table public.messages to authenticated;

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
