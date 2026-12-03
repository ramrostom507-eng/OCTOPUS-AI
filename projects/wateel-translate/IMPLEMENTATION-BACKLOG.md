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
- [ ] Select hosting region and approve budget.

## Phase 1 — API and identity
- [x] Create isolated Fastify API package and service entrypoint.
- [x] Publish initial versioned OpenAPI specification.
- [ ] Implement authentication, user sessions, and client credentials.
- [ ] Implement scopes, quotas, idempotency, and request IDs.
- [x] Draft independent Supabase/PostgreSQL schema and RLS migration (not applied to a live project).
- [x] Implement health and language registry endpoints.
- [x] Implement validated text-translation API contract.
- [x] Add provider adapter interface and safe unconfigured-provider behavior.
- [x] Add configurable LibreTranslate-compatible provider adapter (not yet configured).
- [x] Add automated API tests for web client, health, language registry, validation, and provider routing.
- [x] Add GitHub Actions test/build workflow.

## Phase 2 — Text and image MVP
- [x] Add Arabic-first web client for text translation.
- [ ] Approve and configure a real translation provider, data-processing terms, and spend limits.
- [ ] Verify real language detection and text translation against the configured provider.
- [ ] Implement OCR/image upload pipeline.
- [ ] Implement content retention and deletion jobs.
- [ ] Add usage metering and cost tracking.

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
- [ ] Add billing and multi-provider payment orchestration.
- [ ] Complete GDPR/legal/security review.
- [ ] Pilot launch and production readiness review.

## Current verified state

The Arabic-first web client, Fastify API, OpenAPI contract, configurable LibreTranslate-compatible adapter, API tests, and CI workflow are committed. The API and OCTOPUS CI workflows passed on commit `ce44172`. The LibreTranslate endpoint/key are not configured, so actual translation is not yet active. A dedicated Supabase schema and RLS migration are now drafted in source but have not been applied to a live Supabase project. No customer authentication, OCR, document processing, speech, realtime calls, billing, or production deployment is implemented or verified.
