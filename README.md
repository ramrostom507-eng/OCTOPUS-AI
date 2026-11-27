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
This repository is an early starter scaffold. The initial registry is in-memory, task routing is a placeholder, and App Factory currently creates a brief only. It is not yet a production service.

## Control dashboard
The Arabic control dashboard is served at `/`. Enter the server-side API token when prompted; the page keeps it in memory only and does not persist it in browser storage. The dashboard can list/register pending arms, request an App Factory brief, and view the audit log.

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env` and set a long random `OCTOPUS_API_TOKEN`.
3. Run `npm install`.
4. Run `npm run dev`.

Health check: `GET /health`. Protected routes require `Authorization: Bearer <OCTOPUS_API_TOKEN>`.
