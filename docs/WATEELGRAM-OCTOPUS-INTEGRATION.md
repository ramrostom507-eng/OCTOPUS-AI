# Wateelgram ↔ OCTOPUS integration

Status: registered in the integration inventory; runtime adapter not implemented or verified.

## Source of truth

Wateelgram is part of this repository:
- Repository: `ramrostom507-eng/OCTOPUS-AI`
- App path: `apps/telekhatboot/`
- Flutter app: `apps/telekhatboot/mobile/`
- Current integration work branch: `integration/claude-wateelgram-delivery`

## Authentication boundary

The current app authenticates with Supabase Auth using phone number + password. Supabase issues and persists the session; database access is authorized using the Supabase Auth UUID and row-level security. SMS phone-ownership verification is a later optional phase and is not required for the current password flow.

The OCTOPUS adapter must validate a short-lived Supabase access token server-side against the Wateelgram Supabase project. Never trust a client-supplied user ID. Never expose a service-role key to the mobile app or browser.

## Safe integration boundary

The first adapter must be user-scoped and read-only. It may expose only explicitly approved profile metadata, username lookup, conversation-list metadata, and a future translation-request interface.

It must not expose message bodies, encrypted envelopes, private keys, refresh tokens, service-role credentials, account administration, payments, or publishing operations. Existing Supabase row-level security remains authoritative.

## Required implementation before claiming a live connection

1. Implement a Wateelgram-specific OCTOPUS Worker route using a short-lived Supabase access token as delegated authorization.
2. Validate the token against the Wateelgram Supabase project; never trust a client-supplied UID.
3. Restrict each operation to a fixed allowlist and fixed field projection. Do not proxy arbitrary PostgREST paths or SQL.
4. Add Wateelgram web/mobile client calls only after the gateway contract is implemented; preserve direct authenticated Supabase access as a fallback until verified.
5. Add tests for invalid/expired tokens, RLS isolation, origin handling, forbidden message-content fields, and audit events.
6. Deploy only after CI passes and a real authenticated test with a consenting Wateelgram test account succeeds.

## Current truth

The integration inventory contains `wateelgram` with state `adapter_required`. This is a planning/registration change only. It does not create a live network connection, deploy the Worker, change the Wateelgram database, or enable message sending/translation.
