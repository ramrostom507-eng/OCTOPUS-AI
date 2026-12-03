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

/**
 * Safe default: the API starts without a paid provider or secret.
 * Translation requests remain unavailable until a real provider is explicitly configured.
 */
export class UnconfiguredTranslationProvider implements TextTranslationProvider {
  readonly configured = false;

  async translateText(_input: TextTranslationRequest): Promise<TextTranslationResult> {
    throw new Error("TRANSLATION_PROVIDER_NOT_CONFIGURED");
  }
}
