# TELEKHATBOOT Technical Architecture — proposal

**Status:** proposed architecture; not deployed or validated.

## 1. Logical services
- Client apps: Flutter mobile; web client can follow once API contracts stabilize.
- API edge: HTTPS API for identity-adjacent application operations and conversation metadata.
- Realtime gateway: authenticated WebSocket connections for message events and presence.
- Message service: validation, authorization, idempotency, durable writes, delivery fan-out.
- Data layer: PostgreSQL for accounts, devices, conversations, membership, message envelopes/metadata, reports, and audit events.
- Media service: private object storage, short-lived signed URLs, size/type scanning, retention controls.
- Push service: APNs/FCM token management and notification dispatch.
- Translation adapter: provider-agnostic interface; on-device first where viable.
- Calling service: WebRTC; TURN and SFU selected after prototype and load/cost evaluation.

## 2. Suggested initial stack
- Flutter for Android/iOS.
- TypeScript backend (Cloudflare Workers or another runtime after realtime and database latency tests).
- PostgreSQL; Supabase may be evaluated for managed Postgres/Auth/Storage.
- WebSocket for realtime delivery.
- FCM and APNs for push.
- WebRTC for calls.

These are candidate choices, not commitments. Validate provider limits, regional availability, privacy terms, and total cost before adoption.

## 3. Data model (first draft)
- users(id, username, display_name, avatar_key, preferred_locale, created_at, status)
- devices(id, user_id, platform, push_token_ref, last_seen_at, revoked_at)
- conversations(id, type, created_at, updated_at)
- conversation_members(conversation_id, user_id, role, joined_at, muted_until)
- messages(id, conversation_id, sender_id, client_message_id, created_at, payload_envelope, status_metadata)
- message_receipts(message_id, user_id, delivered_at, read_at)
- blocks(blocker_id, blocked_id, created_at)
- reports(id, reporter_id, target_user_id, category, details, status, created_at)
- admin_audit_events(id, actor_id, action, target_type, target_id, created_at)

Schema must be reviewed before migrations. For E2EE, message content must be ciphertext/envelopes; avoid storing plaintext message bodies server-side.

## 4. Message delivery flow
1. Client authenticates and opens a realtime connection.
2. Sender creates a stable client_message_id.
3. Server authenticates sender and checks conversation membership and block rules.
4. Server persists the message transactionally with an idempotency constraint.
5. Server acknowledges acceptance and fans out events to recipient devices.
6. Recipient clients acknowledge delivery; read receipts are sent only when enabled.
7. Offline recipients receive push notification according to their privacy settings.
8. Reconnecting clients sync from a cursor and deduplicate by message ID.

## 5. Security boundaries
- TLS everywhere.
- Authorization on every conversation operation.
- Device-bound cryptographic keys if E2EE is introduced.
- No server-side plaintext analytics.
- Strict separation between admin metadata access and message content.
- Secrets only in server-side secret stores.
- Data retention and deletion workflows.
- Independent threat modeling and cryptographic review before E2EE claims.

## 6. Open architecture decisions
- Identity: email, phone, passkeys, or staged combination.
- E2EE protocol/library and multi-device key management.
- Whether to use Supabase Realtime or a dedicated WebSocket gateway.
- Media storage provider and regional placement.
- TURN/SFU vendor or self-hosting decision.
- Translation provider and on-device feasibility.
- Data residency and legal entity requirements for global launch.

## 7. Deployment topology
Start with a low-cost controlled beta, separate staging and production environments, backups, monitoring, rate limits, and automated rollback. Do not promise global low latency until regional tests prove it.
