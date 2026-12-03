# Wateel Translate

**Independent translation product within the OCTOPUS-AI ecosystem.**

Wateel Translate is a standalone multilingual translation platform for text, images, documents, speech, and live calls. It has its own source code boundary, deployment, data stores, credentials, user experience, billing, and operational lifecycle. OCTOPUS-AI provides optional central registration, governance, orchestration, and integration.

## Product boundaries

- Independent product and independently deployable services.
- Separate repository is a future extraction option; the current foundation is staged in this monorepo under `projects/wateel-translate/` for planning only. Product source code must live in its own repository when implementation begins.
- No shared production database with OCTOPUS-AI or Wateelgram.
- OCTOPUS-AI must not become a runtime dependency for end-user translation.
- Wateelgram and third-party clients call Wateel Translate through its public, authenticated API.
- OCTOPUS-AI receives health, capability, usage aggregates, and approved administrative events only; it does not receive translation content by default.

## Documents

- [Product requirements](PRODUCT-REQUIREMENTS.md)
- [Technical architecture](TECHNICAL-ARCHITECTURE.md)
- [OCTOPUS integration contract](OCTOPUS-INTEGRATION-CONTRACT.md)
- [Security and privacy](SECURITY-AND-PRIVACY.md)
- [Implementation backlog](IMPLEMENTATION-BACKLOG.md)

## Status

Foundation planning only. No translation engine, mobile app, API service, production database, provider credentials, payment integration, or deployment is claimed to exist yet.
