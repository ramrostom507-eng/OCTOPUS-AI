-- Convert the empty TELEKHATBOOT Supabase schema from Supabase Auth UUIDs
-- to Firebase Auth UIDs. The existing tables were verified to contain 0 rows.
begin;

drop trigger if exists on_auth_user_created_profile on auth.users;
drop function if exists public.handle_new_user_profile();

drop policy if exists "profiles are readable by authenticated users" on public.profiles;
drop policy if exists "users create their own profile" on public.profiles;
drop policy if exists "users update their own profile" on public.profiles;
drop policy if exists "participants read their conversations" on public.conversations;
drop policy if exists "participants create direct conversations" on public.conversations;
drop policy if exists "users read their own block list" on public.user_blocks;
drop policy if exists "users create their own blocks" on public.user_blocks;
drop policy if exists "users remove their own blocks" on public.user_blocks;
drop policy if exists "participants read conversation envelopes" on public.messages;
drop policy if exists "participants send opaque envelopes" on public.messages;

alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.conversations drop constraint if exists conversations_check;
alter table public.user_blocks drop constraint if exists user_blocks_check;
alter table public.conversations drop constraint if exists conversations_user_low_fkey;
alter table public.conversations drop constraint if exists conversations_user_high_fkey;
alter table public.user_blocks drop constraint if exists user_blocks_blocker_id_fkey;
alter table public.user_blocks drop constraint if exists user_blocks_blocked_id_fkey;
alter table public.messages drop constraint if exists messages_sender_id_fkey;

alter table public.profiles alter column id type text using id::text;
alter table public.conversations alter column user_low type text using user_low::text;
alter table public.conversations alter column user_high type text using user_high::text;
alter table public.user_blocks alter column blocker_id type text using blocker_id::text;
alter table public.user_blocks alter column blocked_id type text using blocked_id::text;
alter table public.messages alter column sender_id type text using sender_id::text;

alter table public.conversations
  add constraint conversations_check check (user_low < user_high);
alter table public.user_blocks
  add constraint user_blocks_check check (blocker_id <> blocked_id);
alter table public.conversations
  add constraint conversations_user_low_fkey
  foreign key (user_low) references public.profiles(id) on delete cascade;
alter table public.conversations
  add constraint conversations_user_high_fkey
  foreign key (user_high) references public.profiles(id) on delete cascade;
alter table public.user_blocks
  add constraint user_blocks_blocker_id_fkey
  foreign key (blocker_id) references public.profiles(id) on delete cascade;
alter table public.user_blocks
  add constraint user_blocks_blocked_id_fkey
  foreign key (blocked_id) references public.profiles(id) on delete cascade;
alter table public.messages
  add constraint messages_sender_id_fkey
  foreign key (sender_id) references public.profiles(id) on delete cascade;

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

drop function if exists public.create_direct_conversation(uuid);
create function public.create_direct_conversation(other_user_id text)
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
grant select, insert on public.conversations to authenticated;
grant select, insert, delete on public.user_blocks to authenticated;
grant select, insert on public.messages to authenticated;

commit;
