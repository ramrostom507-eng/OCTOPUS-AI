-- Move Wateelgram from Firebase third-party JWTs to native Supabase Auth.
-- The live application tables were verified to contain zero rows before this migration.
-- Keep the existing text ID columns; Supabase Auth UUIDs are stored as text for compatibility.
begin;

drop policy if exists "telekhatboot_firebase_only_profiles" on public.profiles;
drop policy if exists "telekhatboot_firebase_only_conversations" on public.conversations;
drop policy if exists "telekhatboot_firebase_only_blocks" on public.user_blocks;
drop policy if exists "telekhatboot_firebase_only_messages" on public.messages;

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

create policy "profiles are readable by authenticated users"
  on public.profiles for select to authenticated using (true);
create policy "users create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()::text));
create policy "users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()::text))
  with check (id = (select auth.uid()::text));

create policy "participants read their conversations"
  on public.conversations for select to authenticated
  using ((select auth.uid()::text) in (user_low, user_high));
create policy "participants create direct conversations"
  on public.conversations for insert to authenticated
  with check (
    (select auth.uid()::text) in (user_low, user_high)
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = user_low and b.blocked_id = user_high)
         or (b.blocker_id = user_high and b.blocked_id = user_low)
    )
  );

create policy "users read their own block list"
  on public.user_blocks for select to authenticated
  using (blocker_id = (select auth.uid()::text));
create policy "users create their own blocks"
  on public.user_blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()::text));
create policy "users remove their own blocks"
  on public.user_blocks for delete to authenticated
  using (blocker_id = (select auth.uid()::text));

create policy "participants read conversation envelopes"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (select auth.uid()::text) in (c.user_low, c.user_high)
    )
  );
create policy "participants send opaque envelopes"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid()::text)
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (select auth.uid()::text) in (c.user_low, c.user_high)
        and not exists (
          select 1 from public.user_blocks b
          where (b.blocker_id = c.user_low and b.blocked_id = c.user_high)
             or (b.blocker_id = c.user_high and b.blocked_id = c.user_low)
        )
    )
  );

create or replace function public.create_direct_conversation(other_user_id text)
returns public.conversations
language plpgsql security invoker set search_path = ''
as $$
declare
  current_user_id text := auth.uid()::text;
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
  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = current_user_id and b.blocked_id = other_user_id)
       or (b.blocker_id = other_user_id and b.blocked_id = current_user_id)
  ) then
    raise exception 'conversation unavailable' using errcode = '42501';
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

commit;
