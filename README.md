# OCTOPUS AI
**ONE BRAIN. UNLIMITED ARMS. REAL-WORLD RESULTS.**

OCTOPUS AI is a central orchestration platform designed to connect independently operated applications through secure, explicit APIs.

## Architecture
- **OCTOPUS CORE** — central control plane and task orchestration.
- **Arms** — independently deployed apps registered with declared capabilities and endpoints.
- **App Factory** — turns a natural-language idea into a structured product brief (code generation/build/deploy are future phases).
- **Audit trail** — records administrative actions and task events.

Initial arms planned: ChatMALIK, OMNIVEX, MAKSA ARAB, WOW MARKET, and SYRIA REAL ESTATE.

## Safety principles
- Never store API keys or passwords in Git.
- Keep each app's database and secrets independent.
- Server-to-server integrations only; do not expose secrets in browser code.
- Require human approval for public releases, payments, destructive actions, production changes, and paid services.
- No paid infrastructure or subscriptions without explicit approval.

## Current status
The Cloudflare Worker uses D1 for arm registration and audit events. The local Fastify development server currently uses an in-memory store. Task routing between arms is not implemented. App Factory currently creates a structured brief only; code generation, builds, and deployment automation are future phases. This remains an early-stage service, not a production-ready orchestration platform.

## Control dashboard
The Arabic control dashboard is served at `/`. Enter the server-side API token when prompted; the page keeps it in memory only and does not persist it in browser storage. The dashboard can list/register pending arms, request an App Factory brief, and view the audit log.

## Security notes
- Protected `/v1/*` endpoints require `Authorization: Bearer <OCTOPUS_API_TOKEN>`.
- The Worker compares SHA-256 digests of the supplied and expected bearer values using a constant-time byte comparison.
- A per-isolate in-memory request threshold currently provides a best-effort guard (60 requests per IP per minute). It is not globally consistent across Worker isolates; configure a Cloudflare Rate Limiting binding before relying on it as production-grade abuse protection.
- Arm registration accepts HTTPS URLs only and rejects URL credentials.
- Arabic arm names are transliterated into safe ASCII IDs. If a name cannot be transliterated, a unique fallback ID is generated.

## Five-arm integration foundation

The authenticated `GET /v1/integrations` endpoint exposes the five project routes implemented in the Worker and their proposed scopes. It deliberately reports them as **implemented but not runtime-verified** until a live upstream test has succeeded. `GET /v1/integrations/contract` returns the future shared adapter contract; the `/octopus/arm/*` adapter endpoints are not implemented on the remote apps yet. The current Worker has direct, narrowly scoped gateway handlers: ChatMALIK, OMNIVEX, and MAKSA ARAB forward user-authorized AI requests; WOW MARKET and SYRIA REAL ESTATE expose fixed, approved-only read projections. The dashboard must not label a route as connected merely because its code exists.

See [docs/FIVE-ARM-INTEGRATION.md](docs/FIVE-ARM-INTEGRATION.md). Initial integration is read-only and user-authorized. Payments, payouts, publishing, destructive operations, and admin mutations require separate approval and are not enabled.

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env` and set a long random `OCTOPUS_API_TOKEN`.
3. Run `npm install`.
4. Run `npm run dev`.

Run checks with `npm install`, `npm run build`, and `npm test`. GitHub Actions runs these checks before deploying the Worker.

Health check: `GET /health`. Protected routes require `Authorization: Bearer <OCTOPUS_API_TOKEN>`.
