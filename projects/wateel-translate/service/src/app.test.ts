import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";

describe("Wateel Translate API", () => {
  const apps: ReturnType<typeof buildApp>[] = [];

  afterEach(async () => {
    await Promise.all(apps.splice(0).map((app) => app.close()));
  });

  it("reports service health without exposing secrets", async () => {
    const app = buildApp();
    apps.push(app);
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ok: true,
      service: "wateel-translate-api",
      translationProviderConfigured: false
    });
  });

  it("lists the initial language registry", async () => {
    const app = buildApp();
    apps.push(app);
    const response = await app.inject({ method: "GET", url: "/v1/languages" });

    expect(response.statusCode).toBe(200);
    expect(response.json().languages).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "ar" }), expect.objectContaining({ code: "en" })])
    );
  });

  it("validates text translation input", async () => {
    const app = buildApp();
    apps.push(app);
    const response = await app.inject({
      method: "POST",
      url: "/v1/translations/text",
      payload: { text: "", targetLanguage: "de" }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("INVALID_TRANSLATION_REQUEST");
  });

  it("does not pretend to translate before a provider is configured", async () => {
    const app = buildApp();
    apps.push(app);
    const response = await app.inject({
      method: "POST",
      url: "/v1/translations/text",
      payload: { text: "مرحبا", targetLanguage: "de" }
    });

    expect(response.statusCode).toBe(503);
    expect(response.json().error).toBe("TRANSLATION_PROVIDER_NOT_CONFIGURED");
  });
});
