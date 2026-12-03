-- Allow verified TELEKHATBOOT Firebase JWTs to use the anon role.
-- Firebase ID tokens have no custom role claim by default. Supabase validates
-- the configured Firebase third-party issuer; RLS then checks issuer, aud and sub.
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

create policy "telekhatboot_firebase_only_profiles"
  on public.profiles as restrictive for all to anon, authenticated
  using (
    auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot'
    and auth.jwt()->>'sub' is not null
  )
  with check (
    auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot'
    and auth.jwt()->>'sub' is not null
  );
create policy "telekhatboot_firebase_only_conversations"
  on public.conversations as restrictive for all to anon, authenticated
  using (
    auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot'
    and auth.jwt()->>'sub' is not null
  )
  with check (
    auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot'
    and auth.jwt()->>'sub' is not null
  );
create policy "telekhatboot_firebase_only_blocks"
  on public.user_blocks as restrictive for all to anon, authenticated
  using (
    auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot'
    and auth.jwt()->>'sub' is not null
  )
  with check (
    auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot'
    and auth.jwt()->>'sub' is not null
  );
create policy "telekhatboot_firebase_only_messages"
  on public.messages as restrictive for all to anon, authenticated
  using (
    auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot'
    and auth.jwt()->>'sub' is not null
  )
  with check (
    auth.jwt()->>'iss' = 'https://securetoken.google.com/telekhatboot'
    and auth.jwt()->>'aud' = 'telekhatboot'
    and auth.jwt()->>'sub' is not null
  );

create policy "profiles are readable by authenticated users"
  on public.profiles for select to anon, authenticated using (true);
create policy "users create their own profile"
  on public.profiles for insert to anon, authenticated
  with check (id = (select auth.jwt()->>'sub'));
create policy "users update their own profile"
  on public.profiles for update to anon, authenticated
  using (id = (select auth.jwt()->>'sub'))
  with check (id = (select auth.jwt()->>'sub'));

create policy "participants read their conversations"
  on public.conversations for select to anon, authenticated
  using ((select auth.jwt()->>'sub') in (user_low, user_high));
create policy "participants create direct conversations"
  on public.conversations for insert to anon, authenticated
  with check (
    (select auth.jwt()->>'sub') in (user_low, user_high)
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = user_low and b.blocked_id = user_high)
         or (b.blocker_id = user_high and b.blocked_id = user_low)
    )
  );

create policy "users read their own block list"
  on public.user_blocks for select to anon, authenticated
  using (blocker_id = (select auth.jwt()->>'sub'));
create policy "users create their own blocks"
  on public.user_blocks for insert to anon, authenticated
  with check (blocker_id = (select auth.jwt()->>'sub'));
create policy "users remove their own blocks"
  on public.user_blocks for delete to anon, authenticated
  using (blocker_id = (select auth.jwt()->>'sub'));

create policy "participants read conversation envelopes"
  on public.messages for select to anon, authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (select auth.jwt()->>'sub') in (c.user_low, c.user_high)
    )
  );
create policy "participants send opaque envelopes"
  on public.messages for insert to anon, authenticated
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

revoke all on table public.profiles, public.conversations,
  public.user_blocks, public.messages from anon, authenticated;
grant select, insert on table public.profiles to anon, authenticated;
grant update (display_name, preferred_locale, avatar_url)
  on public.profiles to anon, authenticated;
grant select, insert on public.conversations to anon, authenticated;
grant select, insert, delete on public.user_blocks to anon, authenticated;
grant select, insert on public.messages to anon, authenticated;
grant execute on function public.create_direct_conversation(text) to anon, authenticated;

commit;
