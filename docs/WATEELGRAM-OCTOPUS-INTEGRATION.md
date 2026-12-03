# Wateelgram ↔ OCTOPUS integration

Status: **registered in the integration inventory; runtime adapter not implemented or verified**.

## Source of truth

Wateelgram is part of this repository, not a separate repository:

- Repository: `ramrostom507-eng/OCTOPUS-AI`
- App path: `apps/telekhatboot/`
- Web beta: `apps/telekhatboot/web/`
- Flutter starter: `apps/telekhatboot/mobile/`
- Current integration work branch: `integration/claude-wateelgram-delivery`

The app's current backend uses Firebase Phone Authentication and a dedicated Supabase project configured to trust Firebase as a third-party identity provider. The client passes its Firebase ID token to Supabase.

## Safe integration boundary

The first adapter must be user-scoped and read-only. It may expose only explicitly approved profile metadata, username lookup, conversation-list metadata, and a future translation-request interface.

It must not expose message bodies, encrypted envelopes, private keys, Firebase refresh tokens, Supabase service-role credentials, account administration, payments, or publishing operations. Existing Supabase row-level security remains authoritative.

## Required implementation before claiming a live connection

1. Implement a Wateelgram-specific OCTOPUS Worker route using the short-lived Firebase ID token as delegated authorization.
2. Validate the token against the Wateelgram Supabase project's Firebase Third-Party Auth configuration; never trust a client-supplied UID.
3. Restrict each operation to a fixed allowlist and fixed field projection. Do not proxy arbitrary PostgREST paths or SQL.
4. Add Wateelgram web/mobile client calls only after the gateway contract is implemented; preserve direct authenticated Supabase access as a fallback until verified.
5. Add tests for invalid/expired tokens, RLS isolation, origin handling, forbidden message-content fields, and audit events.
6. Deploy only after CI passes and a real authenticated test with a consenting Wateelgram test account succeeds.

## Current truth

The integration inventory now contains `wateelgram` with state `adapter_required`. This is a planning/registration change only. It does **not** create a live network connection, deploy the Worker, change the Wateelgram database, or enable message sending/translation.
