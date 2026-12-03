# TELEKHATBOOT Product Requirements — v1.0

## 1. Vision
A global messaging and communication platform that removes language barriers while protecting private communication.

## 2. Target users
International families, expatriates, students, multilingual communities, and cross-border business teams. The product is global from inception, not restricted to one country.

## 3. Locales
Launch UI locales: Arabic, English, French. Arabic must support RTL correctly across navigation, message composition, timestamps, attachments, and accessibility. Locale configuration must be extensible.

## 4. MVP functional requirements
### Identity and accounts
- Sign up, sign in, sign out, session renewal, account recovery.
- Unique public username; display name and optional avatar.
- Device/session management and secure logout of individual sessions.
- Rate limits and abuse detection on authentication endpoints.

### Messaging
- One-to-one text conversations.
- Durable message storage and ordered conversation history.
- Message states: sending, sent, delivered, read (read receipts user-configurable).
- Retry-safe sending with client-generated idempotency IDs.
- Pagination and synchronization after reconnect.
- Block and report flows.
- No group messaging requirement for MVP; groups follow in phase 2.

### Notifications
- Push notification registration per device.
- Privacy-preserving notification previews controlled by the user.
- Token revocation on logout/device removal.

### Accessibility and UX
- Responsive mobile-first UI.
- RTL/LTR support.
- Clear offline, retrying, and failed states.
- Keyboard and screen-reader labels.

## 5. Differentiators
### Translation
- User chooses preferred language and whether translation is enabled per conversation.
- Show original and translated text together or toggle between them.
- Prefer on-device translation where practical.
- Cloud translation must be opt-in and disclose the data flow; never silently upload private plaintext.
- Translation failure must not block message delivery.

### Voice and calls
- Voice notes after MVP.
- One-to-one audio/video calls after MVP; group calls only after reliability and cost validation.
- WebRTC transport with TURN and SFU infrastructure selected after load/cost tests.

### AI assistance
- Optional summaries, translation and reply suggestions.
- AI features must be explicit, user-triggered, and scoped to content the user chooses.
- Sending any suggested message requires the user's action.
- Do not represent server-side AI processing as end-to-end encrypted.

## 6. Security and trust
- Use established, independently reviewed cryptographic protocols and libraries; do not design a proprietary protocol.
- Do not claim E2EE until threat model, implementation, key verification, multi-device behavior, backups, and independent review are complete.
- Passwords handled by a mature identity provider or secure password hashing implementation; never stored in plaintext.
- TLS for all network traffic.
- Least-privilege service credentials, secret rotation, audit logs for administrative actions.
- Abuse controls: block, report, rate limits, spam prevention, account recovery safeguards.
- Account deletion and privacy export workflows, subject to legal requirements.
- No administrative backdoor into private conversation content.

## 7. Non-functional requirements
- Reliability: message delivery retries and idempotency.
- Performance: paginated history, bounded payloads, connection recovery.
- Scalability: stateless API where practical, separate realtime and media workloads.
- Observability: health checks, structured logs, metrics, tracing, incident runbooks.
- Cost control: budgets and usage alerts before public scale.
- Data minimization and documented retention periods.

## 8. Admin console
- User/account status and abuse reports, not private message plaintext.
- Operational health and queue status.
- Rate limits, locale configuration, feature flags.
- Audited administrative actions.
- Access controls and break-glass process with explicit governance.

## 9. Release gates
A release is not complete until:
1. Automated unit and integration tests pass.
2. Security and privacy review is documented.
3. RTL/LTR and all launch locales are tested.
4. Message delivery, reconnect, retry and duplicate-send tests pass.
5. Abuse reporting and account deletion are tested.
6. Monitoring, backup and recovery procedures exist.
7. Owner approves public release and any paid service.

## 10. Explicitly out of MVP
- Public channels, stories, social feed, marketplace.
- Group video calling.
- AI access to all conversations.
- Payments and advertising.
- Migration/import of competitors' private chat histories.
