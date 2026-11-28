# TELEKHATBOOT Implementation Backlog

Priority legend: P0 = required before MVP; P1 = next release; P2 = later.

## P0 — Foundation
- [ ] Create a standalone TELEKHATBOOT repository.
- [ ] Select and document the app license and contribution policy.
- [ ] Create Flutter workspace and CI checks.
- [ ] Define API contracts and versioning.
- [ ] Threat model and privacy data map.
- [ ] Decide identity and account recovery approach.
- [ ] Establish staging environment and secret management.

## P0 — Messaging MVP
- [ ] Sign-up/sign-in/session lifecycle.
- [ ] Usernames and profiles.
- [ ] Conversation creation and membership authorization.
- [ ] Durable one-to-one messaging.
- [ ] Idempotent sends, retries, pagination and reconnect sync.
- [ ] Delivery receipts and optional read receipts.
- [ ] Block/report and basic rate limits.
- [ ] Push notification integration.
- [ ] Arabic/English/French UI and RTL/LTR tests.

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
