# OCTOPUS five-project integration status

Version: 1.1  
Status: gateway routes implemented in the Worker; upstream connectivity has not yet been certified by automated live health checks.

## Current implementation

The Worker contains these direct gateway routes:

| Project | Route | Access model | Scope | Runtime status |
|---|---|---|---|---|
| ChatMALIK | POST /v1/integrations/chatmalik/execute | Short-lived ChatMALIK user bearer token forwarded to its Edge Function | Assistant requests | Implemented; upstream unverified |
| OMNIVEX | POST /v1/integrations/omnivex/execute | Short-lived OMNIVEX user bearer token forwarded to its Edge Function | AI analysis only | Implemented; upstream unverified |
| MAKSA ARAB | POST /v1/integrations/maksa-arab/execute | Short-lived MAKSA ARAB user bearer token forwarded to its Edge Function | AI assistant only | Implemented; upstream unverified |
| WOW MARKET | GET /v1/integrations/wow-market/catalog | Public publishable key; approved product projection | Read-only catalog | Implemented; upstream unverified |
| SYRIA REAL ESTATE | GET /v1/integrations/syria-real-estate/listings | Public publishable key; approved listings and media metadata | Read-only listings | Implemented; upstream unverified |

The API and dashboard report these as implemented but unverified. They must not be represented as successfully connected until an actual upstream request/health test has returned an expected response.

## Shared future adapter contract

Each remote project may later expose these server-side routes:

- GET /octopus/arm/health — returns only ok, armId, and contractVersion.
- GET /octopus/arm/manifest — returns arm identity and explicitly allowed capabilities.
- POST /octopus/arm/execute — accepts requestId, a declared operation, validated input, and dryRun.

The shared contract below is a design specification only. These remote adapter endpoints are not currently deployed.

## Security gates

1. A repository URL or a route in OCTOPUS does not prove that a remote service is reachable.
2. User-authorized AI gateways must forward the corresponding short-lived user access token; OCTOPUS must not collect passwords, service-role keys, or refresh tokens.
3. Public read projections must remain fixed, approved-only, and limited to explicitly selected fields.
4. Unknown operations must be rejected.
5. Payments, payouts, order changes, publishing, destructive actions, and admin actions remain disabled.
6. No service-role key or other secret may be placed in frontend code, Git, an arm manifest, or OCTOPUS logs.
7. Every execution attempt should be recorded without logging bearer tokens or private payloads.
8. The dashboard must distinguish implemented routes from upstream-verified connectivity.

## Verification still required

A runtime verification pass must call each gateway route with a valid test session where required and confirm the expected upstream response. Do not send fabricated bearer tokens or claim success based only on HTTP OPTIONS, CORS preflight, or a route existing in source code.
