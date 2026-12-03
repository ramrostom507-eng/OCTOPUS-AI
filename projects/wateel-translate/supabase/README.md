# Wateel Translate — Supabase

This folder contains the **dedicated database schema** for Wateel Translate. It must be linked to a separate Supabase project owned for Wateel Translate, not the OCTOPUS or Wateelgram project.

## Apply the initial migration

1. Create/select the dedicated Wateel Translate Supabase project.
2. Install the Supabase CLI and authenticate locally.
3. From this directory run:

```bash
supabase login
supabase link --project-ref YOUR_WATEEL_PROJECT_REF
supabase db push
```

Do not paste a database password, service-role key, or access token into chat or commit it to GitHub. Use the local CLI prompts or environment secret manager.

## Schema included

- `organizations` and `organization_members`: multi-tenant workspaces backed by Supabase Auth users.
- `api_keys`: hashed server-side API credentials, scopes, expiry, and revocation metadata. Raw keys are never stored.
- `translation_usage`: metering, provider, language pair, status, latency, and estimated cost.
- `translation_jobs`: lifecycle records for text, image, document, and audio jobs; source files/results are represented by private Storage object paths.

Row Level Security is enabled. Signed-in organization members can read their organization, membership, usage, and jobs. API key records and all writes remain server-only until a narrowly scoped server API is implemented.

## Important implementation boundary

This migration is source-controlled but has **not** been applied to a live Supabase project. No Supabase credentials are stored in this repository. Private Storage buckets, Auth settings, production secrets, and API routes are separate deployment steps.
