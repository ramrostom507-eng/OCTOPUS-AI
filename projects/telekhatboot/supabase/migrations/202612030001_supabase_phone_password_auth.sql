-- Move WATEELGRAM authorization from Firebase JWTs to Supabase Auth users.
-- The existing application tables and text identity columns are preserved.
-- Apply only after reviewing the target project's current schema and backups.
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

create policy "authenticated_supabase_profiles_only"
  on public.profiles as restrictive for all to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);
create policy "authenticated_supabase_conversations_only"
  on public.conversations as restrictive for all to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);
create policy "authenticated_supabase_blocks_only"
  on public.user_blocks as restrictive for all to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);
create policy "authenticated_supabase_messages_only"
  on public.messages as restrictive for all to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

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

revoke all on table public.profiles, public.conversations,
  public.user_blocks, public.messages from anon;
revoke all on table public.profiles, public.conversations,
  public.user_blocks, public.messages from authenticated;
grant select, insert on table public.profiles to authenticated;
grant update (display_name, preferred_locale, avatar_url)
  on public.profiles to authenticated;
grant select, insert on table public.conversations to authenticated;
grant select, insert, delete on table public.user_blocks to authenticated;
grant select, insert on table public.messages to authenticated;
revoke all on function public.create_direct_conversation(text) from public, anon;
grant execute on function public.create_direct_conversation(text) to authenticated;

commit;
