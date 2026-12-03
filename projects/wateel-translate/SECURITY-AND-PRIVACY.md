# Wateel Translate — Security and Privacy Baseline

## Principles

- Privacy by design and data minimization.
- Independent identity, database, storage, and secrets from OCTOPUS-AI and Wateelgram.
- TLS for all network traffic and encryption at rest for stored data.
- Strict service and user authorization; least privilege.
- No provider secrets in source code or client applications.
- No translation content in ordinary logs, traces, analytics, or OCTOPUS audit events.
- Explicit disclosure and consent before sending content to external translation providers where required.
- Separate consent for call transcription, translation, and any recording.
- Content retention disabled by default where practical; configurable short TTL for temporary processing.
- User export, deletion, and consent withdrawal workflows.
- GDPR review, data processing agreements, subprocessors, international transfer assessment, and region selection before launch.

## E2EE compatibility

Cloud translation cannot process ciphertext. For E2EE conversations, use one of:
1. On-device translation after authorized local decryption.
2. A user-initiated cloud translation request that clearly discloses the content is sent to the selected provider.
3. A separately designed privacy-preserving approach, only after technical validation.

Never weaken Wateelgram's E2EE or export conversation keys to enable translation. OCTOPUS-AI does not receive private content by default.

## Operational controls

- Secret rotation and revocation.
- Per-client scopes and quotas.
- Upload type/size validation and malware scanning.
- Signed, expiring object-storage URLs.
- Abuse prevention and provider spend caps.
- Audit administrative actions without logging content.
- Incident response and breach notification procedures.
- Security tests, dependency scanning, and penetration testing before production.

## Status

Baseline requirements only; implementation and legal review remain pending.
