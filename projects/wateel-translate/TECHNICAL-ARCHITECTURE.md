# Wateel Translate — Technical Architecture

## 1. Architectural decision

Wateel Translate is an independent product connected to OCTOPUS-AI through a narrow control-plane integration. The product data plane must remain available if OCTOPUS-AI is offline.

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

## 3. Suggested technology baseline

- Mobile: Flutter.
- Web/admin: Next.js + TypeScript.
- Backend: TypeScript with NestJS (modular monolith for MVP; extract services only when load/ownership requires it).
- Primary database: PostgreSQL, owned by Wateel Translate.
- Cache and short-lived coordination: Redis.
- Object storage: S3-compatible private buckets with short-lived signed URLs.
- Async jobs: queue abstraction (managed queue or Redis-backed queue initially).
- Realtime media: WebRTC with a deployable SFU such as LiveKit; provider selection requires a separate cost/privacy review.
- Observability: OpenTelemetry-compatible traces, metrics, and structured redacted logs.
- Deployment: independently deployable containers/services; secrets managed by deployment platform, never committed to Git.

## 4. Provider abstraction

Define internal interfaces rather than binding product APIs to a single provider:

- TextTranslationProvider
- SpeechRecognitionProvider
- SpeechSynthesisProvider
- OcrProvider
- RealtimeTranslationProvider

Each adapter declares supported languages/modalities, streaming support, data region, retention behavior, price model, timeout behavior, and health. Routing policy must be explicit and testable. Fallbacks must not silently change privacy or data-residency promises.

## 5. API surface (initial proposal)

Base path: `/v1`

- `POST /translations/text`
- `POST /translations/images`
- `POST /translations/documents`
- `GET /translation-jobs/{jobId}`
- `POST /speech/transcriptions`
- `POST /speech/sessions`
- `POST /realtime/sessions`
- `GET /languages`
- `GET /usage`
- `GET /health` (non-sensitive operational health)
- `GET /octopus/arm/health`
- `GET /octopus/arm/manifest`
- `POST /octopus/arm/execute` (only declared, allowlisted metadata/admin operations; never arbitrary content access)

All client-facing endpoints require authentication, validation, quotas, and audit-safe request IDs. Long-running media/document operations return job IDs.

## 6. Data ownership

Wateel Translate owns its users, consent records, translation metadata, usage ledger, billing records, provider configuration, and any content explicitly retained by the user. It does not share a database with OCTOPUS-AI or Wateelgram.

Content retention is off by default where practical. Temporary content is deleted according to a documented TTL. User-saved history is a separate opt-in feature with deletion/export support.

## 7. Wateelgram integration

Wateelgram calls Wateel Translate directly using a dedicated OAuth2 client-credentials or signed service identity with narrow scopes, short-lived tokens, quotas, and revocation. OCTOPUS-AI may register and monitor this integration but is not in the translation request path.

For E2EE conversations, translation must occur on an authorized endpoint after local decryption, or through a separately disclosed user-approved cloud translation flow. Do not send E2EE keys to Wateel Translate or OCTOPUS-AI.

## 8. Scaling and resilience

Start with a modular monolith and separate worker processes. Keep API and jobs stateless. Use queues for documents and batch media. Add circuit breakers, bounded retries, timeouts, dead-letter queues, per-provider budgets, and backpressure. Realtime sessions should degrade to captions/text if speech synthesis falls behind.

## 9. Architecture status

This is a proposed design. Technology choices, providers, regions, service-level objectives, and hosting costs require validation before production commitments.
