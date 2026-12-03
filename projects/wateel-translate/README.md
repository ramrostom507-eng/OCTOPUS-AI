# Wateel Translate

**Independent translation product within the OCTOPUS-AI ecosystem.**

Wateel Translate is a separately deployable multilingual translation platform for text, images, documents, speech, and live calls. Its source is currently maintained in this repository under `projects/wateel-translate/`; its runtime, credentials, data stores, billing, and deployment remain logically independent from OCTOPUS-AI and Wateelgram.

## Product boundaries

- Product code lives in this monorepo in a dedicated folder and package; it can be extracted to a separate repository later without changing its public API.
- Wateel Translate must not share a production database, authentication secrets, or provider credentials with OCTOPUS-AI or Wateelgram.
- OCTOPUS-AI is an optional control-plane integration, not a runtime dependency for customer translation.
- Wateelgram and third-party clients will call Wateel Translate through its own authenticated API.
- OCTOPUS-AI receives only approved health, capability, and aggregate operational metadata; translation content is not exposed by default.

## Implementation

- [Standalone API service](service/README.md)
- [Product requirements](PRODUCT-REQUIREMENTS.md)
- [Technical architecture](TECHNICAL-ARCHITECTURE.md)
- [OCTOPUS integration contract](OCTOPUS-INTEGRATION-CONTRACT.md)
- [Security and privacy](SECURITY-AND-PRIVACY.md)
- [Implementation backlog](IMPLEMENTATION-BACKLOG.md)

## Current verified status

The first Fastify API scaffold is committed under `service/`. It includes health, an initial language registry, validated text-translation request handling, a provider interface, and automated tests. No real translation provider, Supabase project, user authentication, production deployment, billing, or live OCTOPUS arm connection is configured yet. The text endpoint deliberately returns HTTP 503 until a real provider adapter is approved and configured.
