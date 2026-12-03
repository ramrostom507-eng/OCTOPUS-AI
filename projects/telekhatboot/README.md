# WATEELGRAM | واتيلغرام

Global multilingual messaging and calling product in the OCTOPUS ecosystem.

**Status:** foundation / pre-MVP. This directory is a project workspace inside OCTOPUS-AI; it is not yet a standalone application repository or deployed service.

## Product promise
Communicate with the world in your language, without compromising privacy.

## Initial languages
Arabic (RTL), English, French. The architecture must allow additional locales without redesign.

## MVP scope
- Account registration and secure sessions
- Unique username and profile
- One-to-one text messaging with delivery states
- Conversation list and message history
- Block/report and basic abuse controls
- Push notification integration
- Arabic, English and French UI

## Differentiators after MVP
- Translation with original-text visibility and explicit privacy controls
- Voice messages
- Groups
- Audio/video calling
- Optional AI assistance that never sends messages without user confirmation

## Non-negotiable principles
- Do not invent cryptography; use reviewed protocols and independent security review.
- Do not claim end-to-end encryption until implementation and tests prove it.
- Never put secrets in source control or client bundles.
- No hidden scanning of private conversations.
- No paid infrastructure or public launch without owner approval.
- Keep this product independent from OCTOPUS AI at runtime; OCTOPUS is its development/orchestration control plane.

## Authentication architecture
Supabase Auth is the sole identity provider. Phone OTP verification, user sessions, database access and Realtime use the same Supabase project. Firebase is not part of the Wateelgram runtime or mobile build.

Real SMS delivery requires enabling the Supabase Phone provider and configuring an external SMS provider in the Supabase Auth settings. Do not store provider credentials in client code.

## Documents
- [Product requirements](PRODUCT-REQUIREMENTS.md)
- [Technical architecture](TECHNICAL-ARCHITECTURE.md)
- [Implementation backlog](IMPLEMENTATION-BACKLOG.md)
- [Security and privacy baseline](SECURITY-AND-PRIVACY-BASELINE.md)
- [OpenAPI contract](api/openapi.yaml)
- [Original Supabase schema migration](supabase/migrations/202611280001_initial_messaging_schema.sql)
- [Firebase identity migration retained for historical audit](supabase/migrations/202611300001_firebase_phone_identity.sql)
- [Supabase Auth identity/RLS migration](supabase/migrations/202612030001_supabase_phone_auth.sql)
- [Database RLS tests (pgTAP)](supabase/tests/database/rls_security.test.sql)
- [Flutter mobile app](../../apps/telekhatboot/mobile/README.md)

## Supabase Data API exposure requirement
Before a Flutter client can call these tables through PostgREST, explicitly expose the intended `public` tables in the project's Data API settings. Keep RLS enabled and grants least-privilege. Never expose service-role credentials in the mobile app.

## Verified delivery state
- Flutter mobile starter UI exists with Arabic, English and French language switching.
- Supabase schema and RLS policies are being migrated from the earlier Firebase third-party JWT experiment to native Supabase Auth UUID identities.
- Existing application tables were verified empty before the identity-provider change; the migration therefore preserves the schema and changes only authorization policies and identity interpretation.
- SMS delivery still requires a provider account and its credentials in Supabase Auth settings.
- Message delivery, end-to-end encryption, calls, push notifications, and public deployment are not implemented.
