# Wateel Translate

Arabic-first web client and independent Fastify translation API. The service runs as its own process and does not require OCTOPUS-AI at runtime.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:8091`. The service listens on port `8091` by default.

## Configure a translation engine

The first adapter supports any self-hosted or approved LibreTranslate-compatible endpoint. Configure these variables on the server only:

- `WATEEL_TRANSLATION_PROVIDER=libretranslate`
- `WATEEL_LIBRETRANSLATE_URL=https://your-approved-host/translate`
- `WATEEL_LIBRETRANSLATE_API_KEY` (optional, if required by that server)

Without these settings, the app still starts and serves its interface, but translation requests return HTTP 503. No fake/offline translations are generated. Do not put provider keys in browser code or commit them to Git.

Before connecting a hosted provider, review its data-processing terms, region, retention, privacy policy, and spend limits. Text submitted for translation is sent to the configured provider.

## API

- `GET /` — Arabic-first web client.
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

Omit `sourceLanguage` for automatic detection.

## Validation

```bash
npm test
npm run build
```

GitHub Actions runs the same test and build checks for changes to this project.

## Current implementation boundary

The web client, versioned OpenAPI contract, provider adapter interface, LibreTranslate-compatible adapter, and API tests are implemented in source. No provider endpoint or API key is configured; no live translation, database, customer authentication, billing, image OCR, documents, speech, or real-time calls are active yet.


## Translation provider configuration

Select one provider explicitly on the server:

- LibreTranslate: `WATEEL_TRANSLATION_PROVIDER=libretranslate`, `WATEEL_LIBRETRANSLATE_URL=https://...`, optional `WATEEL_LIBRETRANSLATE_API_KEY`.
- DeepL: `WATEEL_TRANSLATION_PROVIDER=deepl`, `WATEEL_DEEPL_API_KEY=...`, optional `WATEEL_DEEPL_API_URL=https://api.deepl.com/v2/translate`. Keys ending in `:fx` default to the DeepL Free endpoint.

Credentials must be configured in the hosting secret manager, never in the browser or repository. A provider remains disabled unless explicitly selected and correctly configured.

## Account onboarding

Configure `SUPABASE_URL` and the public `SUPABASE_ANON_KEY` to enable `POST /v1/auth/signup` and `POST /v1/auth/signin`. Keep `SUPABASE_SERVICE_ROLE_KEY` exclusively in the server secret manager. The Arabic client holds the access token in memory only; it is not written to localStorage or sessionStorage. Supabase Auth project-level email confirmation and abuse/rate limits should be configured before public launch.
