# TELEKHATBOOT | تليخطابوط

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

## Documents
- [Product requirements](PRODUCT-REQUIREMENTS.md)
- [Technical architecture](TECHNICAL-ARCHITECTURE.md)
- [Implementation backlog](IMPLEMENTATION-BACKLOG.md)
- [Security and privacy baseline](SECURITY-AND-PRIVACY-BASELINE.md)
- [OpenAPI contract](api/openapi.yaml)
- [Original Supabase schema migration](supabase/migrations/202611280001_initial_messaging_schema.sql)
- [Firebase UID migration](supabase/migrations/202611300001_firebase_phone_identity.sql)
- [Firebase Auth setup](firebase/README.md)
- [Database RLS tests (pgTAP)](supabase/tests/database/rls_security.test.sql)
- [Flutter mobile starter](../../apps/telekhatboot/mobile/README.md)

## Supabase Data API exposure requirement
Supabase changed the default exposure behavior: newly created public tables are no longer automatically exposed through the Data API, and the change is enforced across projects from 2026-10-30. Before a Flutter client can call these tables through PostgREST, explicitly expose the intended schema/tables in the project's Data API settings. Keep RLS enabled and grants least-privilege. Alternatively, route access through a server-side Edge Function. Do not expose service-role credentials in the mobile app.

## Verified delivery state
- Flutter mobile starter UI exists with Arabic, English and French language switching.
- Flutter analyzer and three widget tests passed in GitHub Actions run [46171820900](https://github.com/ramrostom507-eng/OCTOPUS-AI/actions/runs/46171820900).
- The original Supabase schema was applied, then Firebase UID and strict Firebase-JWT RLS migrations were successfully applied on 2026-11-30. Tables were verified empty before conversion; pgTAP tests remain unrun.
- API contract is documentation only; there is no live API endpoint.
- Firebase Auth source integration and Supabase third-party JWT/RLS plumbing are committed. Firebase Phone provider enablement, Supabase Third-Party Auth confirmation, Android signing fingerprints, Data API exposure and Android CI verification are still required before live sign-in can be declared operational. No paid Cloud Functions deployment is required.
- Message delivery, end-to-end encryption, calls, push notifications, and public deployment are not implemented.
