# TELEKHATBOOT Security and Privacy Baseline

Status: design baseline only. No production service, cryptographic protocol, or security audit is in place.

## Security promises we may make later
- Message content is end-to-end encrypted only after a reviewed protocol is implemented and independently tested.
- The server stores and routes opaque ciphertext envelopes; it must not need plaintext message content.
- AI features are opt-in and user-triggered. No message is sent to an AI provider without an explicit action and a clear disclosure.
- Translation must explain whether content is processed on-device or by a remote provider. Remote translation is never silently enabled for private conversations.
- Push notifications should contain generic text by default, not message content.
- Account recovery must not silently weaken end-to-end encryption or provide server-side access to message keys.

## Threats to address before public beta
| Threat | Required control |
| --- | --- |
| Account takeover | Secure session handling, rate limits, optional MFA/passkeys, suspicious-login alerts |
| Unauthorized conversation access | Server-side membership checks and RLS tests for every read/write path |
| Message disclosure at rest/in transit | Reviewed E2EE protocol, TLS, key verification, encrypted local storage |
| Replay/duplicate sends | Client message IDs, idempotency constraints, replay handling |
| Spam and harassment | Block/report, invite controls, rate limits, abuse review process |
| Metadata exposure | Minimize retained metadata, document retention, avoid content in logs |
| Malicious attachments | Size/type limits, safe previews, malware scanning without weakening E2EE claims |
| Lost devices | Session revocation and documented multi-device/key-recovery behavior |
| Supply-chain compromise | Dependency pinning, automated scanning, signed release process |

## Data minimization
- Store only account/profile fields needed to operate the service.
- Do not collect contacts/address books by default.
- Never collect message plaintext for analytics.
- Avoid storing message previews on the server for E2EE conversations.
- Define retention/deletion rules for accounts, messages, reports, and backups before launch.

## Required verification before production
1. Select an established, independently reviewed E2EE protocol; do not design custom cryptography.
2. Threat-model identity, key exchange, device linking, backups, and account recovery.
3. Add automated RLS tests for cross-user access denial and block enforcement.
4. Perform dependency, API, and mobile security testing.
5. Obtain independent cryptographic/security review before claiming audited E2EE.
6. Publish a plain-language privacy notice and incident-response contact/process.

## Current implementation boundary
The SQL migration in this directory is a starting schema proposal. It is not deployed, does not implement key exchange or encryption, and must be reviewed and tested in a disposable Supabase project before any production use.
