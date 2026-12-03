# Wateel Translate — Technical Architecture

## 1. Architectural decision

Wateel Translate is an independently deployable product connected to OCTOPUS-AI through a narrow, optional control-plane integration. Its customer-facing data plane must remain available if OCTOPUS-AI is offline. Source code is currently maintained in this repository under `projects/wateel-translate/`, with a dedicated service package.

## 2. Logical components

- **Client applications:** Flutter mobile app, responsive web app, and admin console.
- **API gateway:** authentication, authorization, quotas, request validation, idempotency, and API versioning.
- **Translation orchestrator:** selects a provider/engine based on language pair, modality, quality, cost, residency, and availability.
- **Text engine:** text normalization, detection, context, glossary, and translation.
- **OCR/document engine:** upload validation, malware scanning, OCR, document parsing, translation, and export.
- **Speech engine:** streaming and batch speech recognition, translation, and speech synthesis.
- **Realtime session service:** WebRTC signaling, participant/session authorization, and routing to media infrastructure.
- **Billing/metering:** usage ledger, quotas, pricing configuration, and invoices.
- **Identity and consent:** user accounts, client applications, scopes, consent records, and data retention preferences.
- **Observability:** metrics, traces, redacted logs, provider health, and cost monitoring.

## 3. Initial technology baseline

- API: Node.js + TypeScript + Fastify in the isolated `service/` package.
- Mobile: Flutter (planned).
- Web/admin: Next.js + TypeScript (planned).
- Primary database: dedicated Supabase project using PostgreSQL, owned by Wateel Translate (not connected yet).
- Cache and short-lived coordination: Redis only if justified by measured workload.
- Object storage: private bucket with short-lived signed URLs when file features are implemented.
- Async jobs: queue abstraction for documents and batch media.
- Realtime media: WebRTC with an SFU such as LiveKit; provider selection requires separate cost/privacy review.
- Observability: structured redacted logs and metrics; never log translation content by default.
- Deployment: independently deployable service; secrets managed by deployment platform, never committed to Git.

## 4. Provider abstraction

The API defines a `TextTranslationProvider` interface and a safe unconfigured default. The default does not fabricate translations: requests return HTTP 503 until an approved provider adapter and server-side credentials are configured.

Planned provider interfaces:

- TextTranslationProvider
- SpeechRecognitionProvider
- SpeechSynthesisProvider
- OcrProvider
- RealtimeTranslationProvider

Each adapter must declare supported languages/modalities, streaming support, data region, retention behavior, price model, timeout behavior, and health. Routing policy must be explicit and testable. Fallbacks must not silently change privacy or data-residency promises.

## 5. Initial API surface

Implemented now:

- `GET /health`
- `GET /v1/languages`
- `POST /v1/translations/text` (validated; returns 503 until a provider is configured)

Planned:

- `POST /v1/translations/images`
- `POST /v1/translations/documents`
- `GET /v1/translation-jobs/{jobId}`
- `POST /v1/speech/transcriptions`
- `POST /v1/speech/sessions`
- `POST /v1/realtime/sessions`
- `GET /v1/usage`
- `GET /octopus/arm/health`
- `GET /octopus/arm/manifest`

All client-facing endpoints require authentication, validation, quotas, and audit-safe request IDs before production use. Long-running media/document operations should return job IDs.

## 6. Data ownership

Wateel Translate owns its users, consent records, translation metadata, usage ledger, billing records, provider configuration, and any content explicitly retained by the user. It must not share a production database with OCTOPUS-AI or Wateelgram.

Content retention is off by default where practical. Temporary content is deleted according to a documented TTL. User-saved history is a separate opt-in feature with deletion/export support.

## 7. Wateelgram integration

Wateelgram calls Wateel Translate directly using a dedicated OAuth2 client-credentials or signed service identity with narrow scopes, short-lived tokens, quotas, and revocation. OCTOPUS-AI may register and monitor this integration but is not in the translation request path.

For E2EE conversations, translation must occur on an authorized endpoint after local decryption, or through a separately disclosed user-approved cloud translation flow. Do not send E2EE keys to Wateel Translate or OCTOPUS-AI.

## 8. Scaling and resilience

Start with a modular monolith and separate worker processes. Keep API and jobs stateless. Use queues for documents and batch media. Add circuit breakers, bounded retries, timeouts, dead-letter queues, per-provider budgets, and backpressure. Realtime sessions should degrade to captions/text if speech synthesis falls behind.

## 9. Architecture status

The API scaffold is implemented; provider selection, authentication, Supabase schema, hosting region, deployment, service-level objectives, and hosting costs still require validation before production commitments.
