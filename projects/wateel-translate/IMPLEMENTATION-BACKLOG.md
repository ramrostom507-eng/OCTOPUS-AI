# Wateel Translate — Implementation Backlog

Status labels: `planned`, `in_progress`, `blocked`, `verified`.

## Phase 0 — Product foundation
- [x] Define standalone product boundary within OCTOPUS ecosystem.
- [x] Define product requirements.
- [x] Define technical architecture.
- [x] Define OCTOPUS control-plane contract.
- [x] Define privacy/security baseline.
- [ ] Create dedicated Wateel Translate GitHub repository.
- [ ] Confirm product name, domain, and trademark availability.
- [ ] Select hosting region and approve budget.

## Phase 1 — API and identity
- [ ] Create API service and versioned OpenAPI specification.
- [ ] Implement authentication, user sessions, and client credentials.
- [ ] Implement scopes, quotas, idempotency, and request IDs.
- [ ] Implement PostgreSQL schema and migrations.
- [ ] Implement health and capability endpoints.
- [ ] Add provider adapter interfaces and mock adapters.
- [ ] Add automated tests and CI.

## Phase 2 — Text and image MVP
- [ ] Integrate first text provider behind adapter.
- [ ] Implement language registry and text translation.
- [ ] Implement OCR/image upload pipeline.
- [ ] Implement content retention and deletion jobs.
- [ ] Add usage metering and cost tracking.
- [ ] Add web client.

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

Only the Phase 0 documents in this folder are committed by this foundation change. No application source code, deployed service, provider integration, payment flow, or live arm connection has been implemented or verified.
