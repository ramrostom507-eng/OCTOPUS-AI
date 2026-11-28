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

## Current delivery state
Only project foundation documents have been added. No mobile app, backend, database, authentication, messaging transport, calling service, or deployment has been implemented yet.
