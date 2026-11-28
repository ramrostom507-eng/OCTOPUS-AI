# OCTOPUS five-arm integration contract

Version: 1.0  
Status: blueprint only — no remote arm has been connected or health-checked.

## Shared adapter interface

Every connected project will expose these server-side routes:

- `GET /octopus/arm/health` — returns only `ok`, `armId`, and `contractVersion`.
- `GET /octopus/arm/manifest` — returns the arm identity and its explicitly allowed capabilities.
- `POST /octopus/arm/execute` — accepts `requestId`, a declared `operation`, validated `input`, and `dryRun`.

Requests use a short-lived, user-scoped delegated access token. OCTOPUS must not collect passwords, service-role keys, or refresh tokens.

## Initial project inventory

| Arm | Existing backend found | First allowed scope |
|---|---|---|
| ChatMALIK | Supabase Auth + `chatmalik-chat` Edge Function | User-authorized assistant calls |
| OMNIVEX | Supabase Auth + `omnivex-ai` and `omnivex-admin` Edge Functions | User-authorized business analysis; no admin mutations |
| MAKSA ARAB | Supabase tables + `maksa-ai` invocation in frontend | Approved listings/suppliers read; AI adapter after deployed function is inspected |
| WOW MARKET | Supabase SQL schema and RLS | Catalog and analytics read only |
| SYRIA REAL ESTATE | Supabase tables, RLS, and Storage | Approved property listings and media metadata read only |

## Security gates

1. A project is not connected merely because its repository or Supabase URL is known.
2. Each arm must implement the shared adapter routes and pass a real health check.
3. The manifest must match the capability allowlist registered in OCTOPUS.
4. Unknown operations are rejected.
5. The initial integration is read-only. Payments, payouts, order changes, publishing, destructive actions, and admin actions remain disabled.
6. No service-role key or other secret may be placed in frontend code, Git, the arm manifest, or OCTOPUS logs.
7. User authorization must be forwarded as a short-lived token; OCTOPUS does not impersonate users.
8. Every execution is recorded in the OCTOPUS audit trail.

## Current implementation status

OCTOPUS exposes an authenticated inventory endpoint and this contract description. These endpoints report discovered repository facts and proposed integration scopes; they do not call the remote projects. Live routing remains disabled until each project's adapter is implemented, deployed, and verified.
