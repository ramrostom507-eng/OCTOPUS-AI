# TELEKHATBOOT Implementation Backlog

Priority legend: P0 = required before MVP; P1 = next release; P2 = later.

## P0 — Foundation
- [ ] Create a standalone TELEKHATBOOT repository.
- [ ] Select and document the app license and contribution policy.
- [x] Create Flutter workspace and CI checks (Flutter analyze and widget tests pass in GitHub Actions).
- [x] Define initial API contract and versioning (contract only; endpoints are not implemented).
- [x] Draft security/privacy baseline (review and implementation remain required).
- [ ] Decide identity and account recovery approach.
- [ ] Establish staging environment and secret management.

## P0 — Messaging MVP
- [x] Add Supabase Flutter client adapter for email sign-up/sign-in, profile lookup, direct conversation RPC, message stream, opaque-envelope submission, and block/unblock calls (integration code only; backend deployment pending).
- [ ] Sign-up/sign-in/session lifecycle UI and account recovery.
- [ ] Usernames and profiles UI (database trigger creates a provisional username; profile editing/search UX pending).
- [ ] Conversation creation and membership authorization (SQL draft and client RPC adapter exist; deployment and RLS tests pending).
- [ ] Durable one-to-one messaging UI and end-to-end live test.
- [ ] Idempotent sends, retries, pagination and reconnect sync.
- [ ] Delivery receipts and optional read receipts.
- [ ] Block/report UI and basic rate limits.
- [ ] Push notification integration.
- [x] Arabic/English/French UI and RTL/LTR widget tests.

## P1 — Differentiation
- [ ] Translation preferences per user/conversation.
- [ ] Original/translated text display.
- [ ] Opt-in translation data flow and privacy notice.
- [ ] Voice notes.
- [ ] Group conversations.
- [ ] Multi-device synchronization.

## P1 — Calling
- [ ] WebRTC proof of concept.
- [ ] TURN connectivity tests across restrictive networks.
- [ ] One-to-one audio/video call prototype.
- [ ] Call quality telemetry without collecting call content.
- [ ] Cost and capacity model before enabling public use.

## P2 — AI and scale
- [ ] User-triggered AI summaries and reply suggestions.
- [ ] Optional AI voice transcription/translation.
- [ ] Group calling after reliability validation.
- [ ] Web and desktop clients.
- [ ] Regional deployment and data residency strategy.

## Definition of done
Every item requires code, automated tests, review, documented security/privacy impact, and verified deployment where applicable. A checkbox in this file is not proof of completion.
