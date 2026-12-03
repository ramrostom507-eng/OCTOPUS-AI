# Wateel Translate — Implementation Backlog

Status labels: `planned`, `in_progress`, `blocked`, `verified`.

## Phase 0 — Product foundation
- [x] Define standalone product boundary within OCTOPUS ecosystem.
- [x] Define product requirements.
- [x] Define technical architecture.
- [x] Define OCTOPUS control-plane contract.
- [x] Define privacy/security baseline.
- [x] Keep source in a dedicated monorepo folder with an extraction path to a separate repository.
- [ ] Confirm product name, domain, and trademark availability.
- [x] Confirm dedicated Supabase region: Frankfurt (`eu-central-1`).

## Phase 1 — API and identity
- [x] Create isolated Fastify API package and service entrypoint.
- [x] Publish initial versioned OpenAPI specification.
- [x] Add server-side Supabase Auth session verification in the identity adapter (deployment secrets still required).
- [x] Add authenticated API-key create/list/revoke endpoints using the live database RPCs; raw keys are returned once and only SHA-256 hashes are persisted.
- [x] Build the Arabic sign-up/sign-in client experience and connect it to Supabase Auth; access tokens remain in page memory, not browser storage.
- [x] Enforce `translations:write` API-key scope on text translation requests.
- [x] Add server-side quota reservation, usage commit, and reservation release around translation provider calls.
- [x] Add optional client-supplied idempotency keys, stored only as SHA-256 hashes with a unique per-user database index; duplicate requests return a safe 409 conflict before quota reservation/provider execution, without storing translated text or response bodies. Migration is branch-only and has not been applied to the live project.
- [x] Establish a dedicated Supabase project; live project is active and healthy.
- [x] Verify live database foundation: 11 migrations applied; profiles, metadata-only translation jobs, usage events, private API keys, tenant/client-app/quota tables, and billing ledgers exist with RLS enabled on application tables.
- [ ] Reconcile the live 11-migration history into version-controlled source before future schema changes. The prototype migration in this branch is not the live schema and must not be pushed to the live project.
- [x] Implement health and language registry endpoints.
- [x] Implement validated text-translation API contract.
- [x] Add provider adapter interface and safe unconfigured-provider behavior.
- [x] Add configurable LibreTranslate-compatible and DeepL provider adapters (credentials not yet configured).
- [x] Add automated API tests for web client, health, language registry, validation, and provider routing.
- [x] Add GitHub Actions test/build workflow.

## Phase 2 — Text and image MVP
- [x] Add Arabic-first web client for text translation.
- [ ] Approve and configure a real translation provider, data-processing terms, and spend limits.
- [ ] Verify real language detection and text translation against the configured provider.
- [ ] Implement OCR/image upload pipeline.
- [ ] Implement content retention and deletion jobs.
- [x] Wire translation jobs and quota reserve/commit/release RPCs into the API source (live activation awaits server secrets, an active quota plan, and provider credentials).

## Phase 3 — Documents and speech
- [ ] Add document parsing, translation, and export.
- [ ] Add speech recognition and synthesis adapters.
- [ ] Add streaming speech sessions.
- [ ] Benchmark supported languages and quality.

## Phase 4 — Realtime calls
- [ ] Implement WebRTC signaling and SFU integration.
- [ ] Implement speaker-separated audio processing.
- [ ] Add live captions and translated audio.
- [ ] Add consent, participant notices, and captions-only fallback.
- [ ] Run latency, concurrency, and cost tests.

## Phase 5 — Ecosystem integration and launch
- [ ] Implement OCTOPUS arm adapter with metadata-only scopes.
- [ ] Register Wateel Translate in OCTOPUS after its endpoint exists.
- [ ] Integrate Wateelgram with dedicated client credentials.
- [ ] Activate and test payment providers and multi-currency billing orchestration.
- [ ] Complete GDPR/legal/security review.
- [ ] Pilot launch and production readiness review.

## Current verified state

The Arabic-first web client, Fastify API, OpenAPI contract, configurable LibreTranslate-compatible and DeepL adapters, Supabase-backed API-key management, API-key scope enforcement, translation-job metadata writes, and quota/usage lifecycle integration are committed on `feat/wateel-translate-foundation`. The API test/build including Supabase Auth gateway tests passed on commit `4b39b33dfaf371f0f238af594b2c8afd2175ba55` (API run `47068815038`). OCTOPUS CI passed for the preceding provider/reliability commit `26cb38781a3ba7d65cfc388b647aae4627b58501` (run `47068480218`); the newer Auth-onboarding OCTOPUS run `47068815249` was still running at this update. A regression test covers ambiguous quota-reservation failures, and the API no longer releases quota when it cannot establish that a reservation succeeded.

The dedicated Supabase project `WATEEL AI LABS` (`usfqobzmlsdoamjylbhe`, Frankfurt) is `ACTIVE_HEALTHY`. Its database already contains 11 applied migrations and a richer schema than the prototype SQL currently committed in this branch. The live schema includes Auth-linked profiles, metadata-only jobs, append-only usage events, hashed API-key storage, multi-tenant/client-app/quota foundations, and billing/payment ledgers. Application tables have RLS enabled. The live RPC signatures and return types for API-key validation, quota reserve/release, and translation completion were read-verified against the current source. The live `translation_jobs` columns and constraints were also inspected. No schema migration was applied by this continuation.

Important distinction: the Fastify source now contains Supabase Auth token verification and API-key create/list/revoke integration using the live RPC names. It is not active until `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set in the hosting secret manager. API-key validation, scope checks, translation-job metadata writes, and quota reservation/commit/release are implemented in source. The live quota inspection shows all four monthly accounts are `not_configured` with zero quota, used, and reserved units. No quota plan was provisioned and no production translation was executed. Plan provisioning and billing activation are still pending. Idempotency is implemented in the branch and covered by tests. Provider credentials are not configured, so actual text translation is still inactive. OCR, document processing, speech, realtime calls, and production deployment are not implemented or verified. The older prototype migration in this branch is not a deployable representation of the current live database and must not be pushed to that project.


## Idempotency implementation note

The API accepts an optional `Idempotency-Key` header (1–255 visible ASCII characters). The service hashes it with SHA-256 before persistence. A partial unique index on `(user_id, idempotency_key_hash)` makes concurrent duplicate inserts mutually exclusive. A duplicate receives HTTP 409 `IDEMPOTENCY_KEY_REPLAYED`; it does not reserve quota or invoke a provider. Because translated output is intentionally not persisted, the API does not replay the original translation body. A client should retain its original successful response; a 409 indicates the key was already consumed. Requests without the header retain the existing non-idempotent behavior.

The migration `202612030002_translation_job_idempotency.sql` is based on a read-only inspection of the live `public.translation_jobs` columns and indexes. It is committed for review only; it has not been applied to Supabase.


## Reliability hardening — 2026-12-03

- Split provider execution failures from usage-commit failures. Provider failures release the reservation best-effort. If the usage-completion RPC fails or times out, the API now returns `USAGE_COMMIT_OUTCOME_UNCERTAIN` and deliberately does **not** release quota, because the database may already have committed before the response was lost. This prevents a possible double refund. A regression test verifies that no release occurs on an uncertain commit.
- Rebuilt the OpenAPI document as a single valid YAML structure after detecting duplicated/corrupted path content. The contract now documents the idempotency header and uncertain commit response.


## Provider expansion — 2026-12-03

Added a DeepL adapter alongside LibreTranslate. Provider selection is explicit through `WATEEL_TRANSLATION_PROVIDER=deepl`; the key is read only from `WATEEL_DEEPL_API_KEY`, and the Free/Pro endpoint is selected from the key suffix unless `WATEEL_DEEPL_API_URL` is explicitly supplied. No provider is selected or activated by default, and no credentials were added to the repository. Adapter tests cover response mapping, authorization header handling, Free endpoint selection, and missing-credential behavior.


## Account onboarding — 2026-12-03

Added Supabase Auth sign-up/sign-in endpoints and connected them to the Arabic web client. API tests/build and dedicated Auth gateway tests passed on commit `4b39b33dfaf371f0f238af594b2c8afd2175ba55`. The client can create an account, sign in, create an API key, and submit translations with that key. The access token is kept in page memory only; users must sign in again after reload. The API key is shown once and can be pasted back into the password-style field on later visits. The gateway requires `SUPABASE_URL` and the public `SUPABASE_ANON_KEY`; the service-role key remains server-only for database operations. Auth provider errors are returned as generic messages rather than raw upstream payloads.

## Security hardening — 2026-12-03

- Added a per-process IP-based fixed-window throttle to sign-up and sign-in: five account requests per 15-minute window, with HTTP 429 and `Retry-After` on excess requests. The in-memory limiter is a protective baseline only; production deployments with multiple instances must enforce the same or stricter limit at a shared gateway/WAF or distributed rate-limit store.
- Added baseline response headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and a restrictive `Permissions-Policy`.
- Added regression tests for authentication throttling and response headers. This does not replace provider-side abuse controls, email-confirmation policy, monitoring, or a distributed production limiter.
