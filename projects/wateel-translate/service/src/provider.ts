export interface TextTranslationRequest {
  text: string;
  sourceLanguage?: string;
  targetLanguage: string;
}

export interface TextTranslationResult {
  translatedText: string;
  detectedSourceLanguage?: string;
  provider: string;
}

export interface TextTranslationProvider {
  readonly configured: boolean;
  translateText(input: TextTranslationRequest): Promise<TextTranslationResult>;
}

export class UnconfiguredTranslationProvider implements TextTranslationProvider {
  readonly configured = false;

  async translateText(_input: TextTranslationRequest): Promise<TextTranslationResult> {
    throw new Error("TRANSLATION_PROVIDER_NOT_CONFIGURED");
  }
}

/** LibreTranslate-compatible adapter. Credentials are read only from server environment variables. */
export class LibreTranslateProvider implements TextTranslationProvider {
  readonly configured = true;

  constructor(
    private readonly endpoint: string,
    private readonly apiKey?: string
  ) {}

  async translateText(input: TextTranslationRequest): Promise<TextTranslationResult> {
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        q: input.text,
        source: input.sourceLanguage ?? "auto",
        target: input.targetLanguage,
        format: "text",
        ...(this.apiKey ? { api_key: this.apiKey } : {})
      }),
      signal: AbortSignal.timeout(20_000)
    });

    if (!response.ok) throw new Error(`TRANSLATION_PROVIDER_HTTP_${response.status}`);
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object" || !("translatedText" in payload) ||
        typeof payload.translatedText !== "string" || !payload.translatedText.trim()) {
      throw new Error("TRANSLATION_PROVIDER_INVALID_RESPONSE");
    }

    const detected = "detectedLanguage" in payload && payload.detectedLanguage &&
      typeof payload.detectedLanguage === "object" && "language" in payload.detectedLanguage &&
      typeof payload.detectedLanguage.language === "string"
      ? payload.detectedLanguage.language
      : undefined;

    return {
      translatedText: payload.translatedText,
      ...(detected ? { detectedSourceLanguage: detected } : {}),
      provider: "libretranslate"
    };
  }
}

export function createProviderFromEnv(env: NodeJS.ProcessEnv = process.env): TextTranslationProvider {
  const selected = env.WATEEL_TRANSLATION_PROVIDER?.trim().toLowerCase();
  if (selected !== "libretranslate") return new UnconfiguredTranslationProvider();

  const rawEndpoint = env.WATEEL_LIBRETRANSLATE_URL?.trim();
  if (!rawEndpoint) return new UnconfiguredTranslationProvider();

  let endpoint: URL;
  try {
    endpoint = new URL(rawEndpoint);
  } catch {
    return new UnconfiguredTranslationProvider();
  }
  if (endpoint.protocol !== "https:" && endpoint.hostname !== "localhost" && endpoint.hostname !== "127.0.0.1") {
    return new UnconfiguredTranslationProvider();
  }

  return new LibreTranslateProvider(
    endpoint.toString(),
    env.WATEEL_LIBRETRANSLATE_API_KEY?.trim() || undefined
  );
}
