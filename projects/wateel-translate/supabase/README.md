# Wateel Translate — Supabase

## Live project status (verified 2026-12-03)

The dedicated Supabase project is **WATEEL AI LABS** in Frankfurt (`eu-central-1`), project ref `usfqobzmlsdoamjylbhe`. It is active and healthy. The connected project currently reports **11 applied database migrations**.

The live database has moved beyond the original prototype schema. Verified application tables include:

- `public.profiles`: Auth-linked user profile.
- `public.translation_jobs`: metadata-only jobs for translation modalities; raw user content must not be stored here.
- `public.usage_events`: append-only usage metering.
- `private.api_keys`: hashed API keys; raw keys are not stored.
- `private.tenants`, `private.tenant_members`, `private.client_apps`, and `private.quota_accounts`: tenant and quota foundations.
- Private usage, provider-cost, billing-provider, plan-price, customer, invoice, payment-transaction, and webhook ledgers.
- `public.subscription_plans` and `public.user_subscriptions`.

RLS is enabled on the application tables inspected. The live database also contains server-side RPCs for API-key lifecycle and quota/job operations.

## Critical migration warning

The file `migrations/202612030001_initial_schema.sql` in this branch is an **older prototype**. It does not represent the live database's current 11-migration architecture. **Do not run `supabase db push` from this branch against the live WATEEL AI LABS project.** Doing so could create a second, incompatible data model.

The live migration history has not yet been reconstructed into this repository. Before making further database changes, export/reconcile the live schema and its migration history into version-controlled migrations, review the result, and verify it against a disposable development database. No live schema changes were made during this verification.

## Application connection still pending

The Fastify API is not yet connected to the live Supabase Auth, API-key RPCs, quota functions, or usage ledger. That integration must use server-only credentials kept in a secret manager; never expose a service-role/secret key in browser code or commit it to GitHub.

Provider credentials, storage policies/buckets, production deployment, and real translation are separate activation steps. The current text API correctly returns a configuration error until a real translation provider is configured.
