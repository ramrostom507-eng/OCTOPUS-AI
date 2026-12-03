# Wateel Translate — Product Requirements

## 1. Vision

Deliver a standalone, global translation product that translates written, visual, spoken, and live conversational content. It must also expose a stable API and SDKs so Wateelgram and external customers can consume translation as a service.

## 2. User groups

- Individuals translating text, images, documents, and speech.
- People having multilingual in-person or remote conversations.
- Teams and businesses translating meetings and documents.
- Developers integrating translation through API/SDK.
- Wateelgram users, through a separately authorized integration client.

## 3. Functional scope

### Text
- Automatic source-language detection with user override.
- Source/target language selection.
- Translation of short and long text.
- Context-aware translation and selectable tone (natural, formal, literal, simplified).
- Preserve paragraphs and basic formatting.
- Optional glossary and terminology preferences.
- Show original and translated text together.

### Images and documents
- Image upload and camera capture.
- OCR with bounding boxes and language detection.
- Translate extracted text and optionally reconstruct a readable translated view.
- PDF and common office document ingestion.
- Preserve document structure where technically feasible.
- File-size, page-count, malware-scanning, and retention limits.

### Speech
- Microphone capture and audio upload.
- Speech-to-text with timestamps and speaker labels where supported.
- Streaming partial transcripts and incremental translation.
- Text-to-speech for translated output.
- User controls for voice, playback speed, and original/translated audio.

### Live calls and meetings
- WebRTC-based audio/video session integration.
- Separate participant audio tracks and speaker attribution.
- Streaming transcription and translation.
- Captions and translated audio playback.
- Group-session support with explicit participant notice and consent.
- Graceful fallback to captions-only when translated speech cannot keep up.
- The platform does not silently record calls.

### Platform and business
- Accounts, authentication, sessions, and device management.
- Usage metering by characters, pages, audio minutes, and live-session minutes.
- Free quotas and paid plans, configured only after cost testing.
- Multi-provider routing and provider health/cost tracking.
- Public API, client credentials, rate limits, and developer documentation.
- Admin console with role-based access and audited actions.

## 4. Non-functional requirements

- Independent deployment and operation from OCTOPUS-AI.
- API versioning and backward-compatible contracts.
- Horizontal scaling for stateless services and asynchronous jobs.
- Queue-based processing for long documents and media.
- Idempotency for billable operations.
- Observability without logging message/document content by default.
- Data export and deletion workflows.
- GDPR-aligned consent, purpose limitation, minimization, retention, and processor governance.
- Accessibility and RTL/LTR support.
- Localization-ready user interface.

## 5. Initial language strategy

Do not promise every language at launch. Maintain a language capability registry with per-feature support (text, OCR, speech recognition, speech synthesis, live translation), quality status, and provider fallback. Launch language coverage only after benchmark testing.

## 6. MVP acceptance criteria

1. A user can translate text with language detection and manual override.
2. A user can extract and translate text from an image.
3. A user can upload a supported document and receive a translated output.
4. A user can record a short utterance and receive transcript, translation, and optional speech output.
5. Every request is metered without storing content unnecessarily.
6. Provider adapters can be switched without changing client API contracts.
7. Wateelgram can call the API with a dedicated client identity and scoped permission.
8. OCTOPUS-AI can read health and capability metadata but cannot read user translation content by default.

## 7. Explicit exclusions from MVP

- No claim of production-grade simultaneous interpretation until latency and quality benchmarks pass.
- No automatic E2EE bypass or server-side access to private Wateelgram messages.
- No automatic call recording.
- No unapproved paid provider usage.
- No automatic public launch or payment activation.
