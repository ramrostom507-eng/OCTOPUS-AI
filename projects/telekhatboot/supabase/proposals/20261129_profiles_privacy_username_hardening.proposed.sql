-- REVIEW ONLY — DO NOT APPLY TO PRODUCTION YET.
-- TELEKHATBOOT profile privacy + username hardening proposal.
-- Requires coordinated Flutter change: findUser() must call search_profile_by_username RPC.
-- Review against the live schema and test in a disposable Supabase project first.

-- FIX vs earlier draft: inside the subquery an unqualified `id` binds to
-- conversations.id, so partners' profiles would never be readable.
-- It is now qualified as profiles.id.
-- Optional follow-up (not included): create unique index on lower(username)
-- to avoid two usernames differing only by case.

begin;

-- 1) Profiles: expose only the signed-in user's profile and profiles of existing
-- conversation partners. This preserves inbox display names without publishing
-- the entire user directory.
drop policy if exists "profiles are readable by authenticated users" on public.profiles;
drop policy if exists "users read own and conversation partner profiles" on public.profiles;
create policy "users read own and conversation partner profiles"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1
      from public.conversations c
      where (select auth.uid()) in (c.user_low, c.user_high)
        and profiles.id in (c.user_low, c.user_high)
    )
  );

-- 2) Username is immutable through the client Data API. Users may still edit
-- their display name, language and avatar.
revoke update on table public.profiles from authenticated;
grant update (display_name, preferred_locale, avatar_url)
  on table public.profiles to authenticated;

drop policy if exists "users update their own profile" on public.profiles;
create policy "users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 3) Narrow exact-username lookup. It returns only the fields needed to start
-- a chat; it does not expose a browsable directory or allow wildcard searches.
create or replace function public.search_profile_by_username(search_username text)
returns table (
  id uuid,
  username text,
  display_name text,
  preferred_locale text,
  avatar_url text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  if search_username is null
     or search_username !~ '^[A-Za-z0-9_]{3,32}$' then
    raise exception 'invalid username' using errcode = '22023';
  end if;
  return query
    select p.id, p.username, p.display_name, p.preferred_locale, p.avatar_url
    from public.profiles p
    where lower(p.username) = lower(search_username)
    limit 1;
end;
$$;
revoke all on function public.search_profile_by_username(text) from public, anon;
grant execute on function public.search_profile_by_username(text) to authenticated;

-- 4) The existing create_direct_conversation() must still verify that the
-- target profile exists after profile SELECT is narrowed. SECURITY DEFINER is
-- constrained by an explicit auth.uid() check; the existing block-rejection
-- trigger remains in force. No direct table write is granted by this function.
create or replace function public.create_direct_conversation(other_user_id uuid)
returns public.conversations
language plpgsql
security definer
set search_path = ''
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
revoke all on function public.create_direct_conversation(uuid) from public, anon;
grant execute on function public.create_direct_conversation(uuid) to authenticated;

commit;

-- REQUIRED APP FOLLOW-UP BEFORE DEPLOYMENT:
-- Replace direct .from('profiles').select(...).eq('username', ...) in
-- telekhatboot_backend.dart findUser() with client.rpc(
--   'search_profile_by_username', params: {'search_username': normalized}
-- ).maybeSingle()/equivalent result handling.
-- Keep profile reads for inbox peers; the new SELECT policy allows only peers
-- already participating in a conversation with the current user.
-- Also remove username from the profile upsert/update path after sign-in; only
-- create the fallback profile on insert, never try to update username.
