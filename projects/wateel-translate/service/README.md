# Wateel Translate API

Independent API service for the Wateel Translate product. This service is isolated from OCTOPUS-AI runtime routes and is intended to receive its own deployment, environment variables, credentials, and Supabase project when persistence is introduced.

## Run locally

```bash
npm install
npm run dev
```

The service listens on port `8091` by default.

## Endpoints

- `GET /health` — service health and provider configuration status.
- `GET /v1/languages` — initial language registry (not a promise of feature-level language support).
- `POST /v1/translations/text` — validated text translation API.

Example request:

```json
{
  "text": "Hello",
  "sourceLanguage": "en",
  "targetLanguage": "ar"
}
```

## Current honest status

The API scaffold, validation, language registry, provider interface, and tests are implemented. No real translation provider is configured yet. Text translation intentionally returns HTTP 503 until a provider adapter and its server-side credentials are configured. No credentials or customer content are stored by this scaffold.

## Next steps

1. Select and approve a translation provider and its data-processing terms.
2. Add a server-side provider adapter and spend limits.
3. Add Supabase Auth/PostgreSQL using a dedicated Wateel Translate project.
4. Add usage metering, consent, retention, and deletion controls.
5. Add image/OCR, documents, speech, and real-time call translation in separate phases.
