-- pgTAP security tests for the TELEKHATBOOT schema draft.
-- Run only against a disposable Supabase test database after applying migrations.
begin;

create extension if not exists pgtap with schema extensions;

select plan(6);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'one@example.invalid', '', now()),
  ('10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'two@example.invalid', '', now()),
  ('10000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'three@example.invalid', '', now())
on conflict (id) do nothing;

insert into public.profiles (id, username, display_name)
values
  ('10000000-0000-4000-8000-000000000001', 'user_one', 'User One'),
  ('10000000-0000-4000-8000-000000000002', 'user_two', 'User Two'),
  ('10000000-0000-4000-8000-000000000003', 'user_three', 'User Three')
on conflict (id) do nothing;

insert into public.conversations (id, user_low, user_high)
values
  ('20000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000003')
on conflict (id) do nothing;

insert into public.messages
  (id, conversation_id, sender_id, client_message_id, protocol_version, envelope_base64)
values
  ('30000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000001',
   '40000000-0000-4000-8000-000000000001',
   'test-v1', 'Y2lwaGVydGV4dA==')
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  (select count(*)::integer from public.conversations),
  1,
  'a user sees only conversations they participate in'
);

select is(
  (select count(*)::integer from public.messages),
  1,
  'a user sees messages only in their conversations'
);

select lives_ok(
  $$insert into public.messages
    (conversation_id, sender_id, client_message_id, protocol_version, envelope_base64)
    values
    ('20000000-0000-4000-8000-000000000001',
     '10000000-0000-4000-8000-000000000001',
     '40000000-0000-4000-8000-000000000002',
     'test-v1', 'bmV3LWVuY2xvcGU=')$$,
  'a participant can send an opaque envelope'
);

select throws_ok(
  $$insert into public.messages
    (conversation_id, sender_id, client_message_id, protocol_version, envelope_base64)
    values
    ('20000000-0000-4000-8000-000000000001',
     '10000000-0000-4000-8000-000000000002',
     '40000000-0000-4000-8000-000000000003',
     'test-v1', 'c3Bvb2ZlZA==')$$,
  '42501',
  null,
  'a participant cannot spoof another sender identity'
);

insert into public.user_blocks (blocker_id, blocked_id)
values
  ('10000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000002')
on conflict do nothing;

select throws_ok(
  $$insert into public.messages
    (conversation_id, sender_id, client_message_id, protocol_version, envelope_base64)
    values
    ('20000000-0000-4000-8000-000000000001',
     '10000000-0000-4000-8000-000000000001',
     '40000000-0000-4000-8000-000000000004',
     'test-v1', 'YmxvY2tlZA==')$$,
  '42501',
  null,
  'a blocked conversation rejects new messages'
);

select throws_ok(
  $$select public.create_direct_conversation('10000000-0000-4000-8000-000000000003')$$,
  '42501',
  'conversation unavailable',
  'a blocked user cannot create a direct conversation'
);

select * from finish();
rollback;
