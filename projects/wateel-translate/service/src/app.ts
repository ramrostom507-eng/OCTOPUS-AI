import Fastify from "fastify";
import { z } from "zod";
import type { TextTranslationProvider } from "./provider.js";
import { UnconfiguredTranslationProvider } from "./provider.js";

const translationSchema = z.object({
  text: z.string().trim().min(1).max(10_000),
  sourceLanguage: z.string().trim().min(2).max(20).optional(),
  targetLanguage: z.string().trim().min(2).max(20)
}).strict();

const supportedLanguages = [
  { code: "ar", name: "Arabic" },
  { code: "de", name: "German" },
  { code: "en", name: "English" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "tr", name: "Turkish" }
] as const;

export function buildApp(provider: TextTranslationProvider = new UnconfiguredTranslationProvider()) {
  const app = Fastify({ logger: true, bodyLimit: 64 * 1024 });

  app.get("/health", async () => ({
    ok: true,
    service: "wateel-translate-api",
    version: "0.1.0",
    translationProviderConfigured: provider.configured
  }));

  app.get("/v1/languages", async () => ({ languages: supportedLanguages }));

  app.post("/v1/translations/text", async (request, reply) => {
    const parsed = translationSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "INVALID_TRANSLATION_REQUEST",
        details: parsed.error.flatten()
      });
    }

    if (!provider.configured) {
      return reply.code(503).send({
        error: "TRANSLATION_PROVIDER_NOT_CONFIGURED",
        message: "The API is running, but no translation provider has been configured."
      });
    }

    try {
      const result = await provider.translateText(parsed.data);
      return { status: "completed", ...result };
    } catch {
      request.log.error("Translation provider request failed");
      return reply.code(502).send({
        error: "TRANSLATION_PROVIDER_ERROR",
        message: "The translation provider could not complete this request."
      });
    }
  });

  return app;
}
