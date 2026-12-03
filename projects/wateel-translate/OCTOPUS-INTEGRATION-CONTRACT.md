# Wateel Translate — OCTOPUS-AI Integration Contract

## 1. Relationship

Wateel Translate is a separately owned and operated product. OCTOPUS-AI is its ecosystem control plane for registration, discovery, health monitoring, approved orchestration, and administrative visibility. OCTOPUS-AI is not a runtime dependency for customer translation requests.

## 2. Allowed control-plane capabilities

Initial manifest capabilities:

- `translation.health.read`
- `translation.capabilities.read`
- `translation.usage.aggregate.read`
- `translation.provider.status.read`

Potential later capabilities, disabled until separately reviewed:

- `translation.configuration.propose`
- `translation.service.restart.request`
- `translation.maintenance.toggle.request`

Never expose generic arbitrary command execution. Any mutation requires explicit approval, scoped authorization, audit trail, and idempotency.

## 3. Data boundary

OCTOPUS-AI may receive:
- service health and version;
- declared language/modality capability metadata;
- aggregate usage and cost summaries;
- provider availability and error-rate summaries;
- administrative audit events that do not contain user content.

OCTOPUS-AI must not receive by default:
- original or translated text;
- audio streams or recordings;
- images, documents, or OCR output;
- user credentials, refresh tokens, provider API keys, or encryption keys;
- private Wateelgram messages or call content.

## 4. Authentication

- Use dedicated server-to-server credentials or short-lived signed tokens.
- Store secrets only in deployment secret stores.
- Use separate credentials for OCTOPUS-AI, Wateelgram, and third-party clients.
- Apply audience, issuer, expiry, scopes, and key rotation.
- Support revocation and rate limiting.
- Never put privileged credentials in mobile/web bundles.

## 5. Contract endpoints

- `GET /octopus/arm/health`: returns only `ok`, `armId`, `version`, and `contractVersion`.
- `GET /octopus/arm/manifest`: returns product identity, version, declared capabilities, and read-only defaults.
- `POST /octopus/arm/execute`: accepts only a fixed allowlist of metadata operations; rejects unknown operations.

## 6. Failure behavior

Wateel Translate must continue serving its own customers and Wateelgram if OCTOPUS-AI is unavailable. Health reporting can retry asynchronously. No customer translation request should synchronously depend on the OCTOPUS gateway.

## 7. Integration status

Contract defined only. No live Wateel Translate endpoint or credential has been created or verified yet.
