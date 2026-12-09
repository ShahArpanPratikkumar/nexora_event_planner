import { GoogleGenAI, ThinkingLevel, type Schema } from '@google/genai';
import { z } from 'zod';

export class AIProviderError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 502, code = 'AI_PROVIDER_ERROR') {
    super(message);
    this.name = 'AIProviderError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface StructuredGenerationOptions<T> {
  systemInstruction: string;
  prompt: string;
  zodSchema: z.ZodType<T>;
  responseSchema: Schema;
  timeoutMs?: number;
  maxRetries?: number;
  thinkingLevel?: ThinkingLevel;
}

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  generateStructured<T>(options: StructuredGenerationOptions<T>): Promise<T>;
}

function extractCleanJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  return trimmed;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new AIProviderError(
          `AI agent request timed out after ${Math.round(timeoutMs / 1000)} seconds.`,
          504,
          'AI_TIMEOUT',
        ),
      );
    }, timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export class GeminiProvider implements AIProvider {
  public readonly name = 'Google Gemini';

  public get model(): string {
    return process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  }

  private getApiKey(): string | null {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key || key === 'MY_GEMINI_API_KEY') return null;
    return key;
  }

  public isConfigured(): boolean {
    return this.getApiKey() !== null;
  }

  private getClient(): GoogleGenAI {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new AIProviderError(
        'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets (or .env) to run live AI agents, or explore the clearly labeled Demo Mode.',
        503,
        'MISSING_API_KEY',
      );
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  public async generateStructured<T>(options: StructuredGenerationOptions<T>): Promise<T> {
    const maxRetries = options.maxRetries ?? 2;
    const timeoutMs = options.timeoutMs ?? 60000;
    const ai = this.getClient();

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const promptWithCorrection =
          attempt === 0
            ? options.prompt
            : `${options.prompt}\n\nIMPORTANT: Your previous response failed schema validation (${lastError?.message ?? 'invalid JSON'}). Return strictly valid JSON conforming to the exact schema with all required fields.`;

        const response = await withTimeout(
          ai.models.generateContent({
            model: this.model,
            contents: promptWithCorrection,
            config: {
              systemInstruction: options.systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: options.responseSchema,
              thinkingConfig: {
                thinkingLevel: options.thinkingLevel ?? ThinkingLevel.LOW,
              },
            },
          }),
          timeoutMs,
        );

        const text = response.text;
        if (!text || !text.trim()) {
          throw new AIProviderError('AI provider returned an empty response.', 502, 'EMPTY_RESPONSE');
        }

        const cleaned = extractCleanJsonText(text);
        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(cleaned);
        } catch {
          throw new AIProviderError('AI provider returned malformed JSON.', 502, 'MALFORMED_JSON');
        }

        const validated = options.zodSchema.safeParse(parsedJson);
        if (!validated.success) {
          const summary = validated.error.issues
            .slice(0, 3)
            .map((i) => `${i.path.join('.')}: ${i.message}`)
            .join('; ');
          throw new AIProviderError(`AI response schema mismatch: ${summary}`, 502, 'SCHEMA_MISMATCH');
        }

        return validated.data;
      } catch (err) {
        const errObj = err instanceof Error ? err : new Error(String(err));
        const msg = errObj.message;

        // Classify non-retryable API key or quota errors
        if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
          throw new AIProviderError(
            'Gemini API key was rejected (403/invalid key). Check your GEMINI_API_KEY in Settings > Secrets.',
            403,
            'API_KEY_INVALID',
          );
        }
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
          if (attempt === maxRetries) {
            throw new AIProviderError(
              'Gemini API rate limit or quota reached (429). Wait briefly or configure a higher-tier key in Settings > Secrets.',
              429,
              'RATE_LIMITED',
            );
          }
        }
        if (err instanceof AIProviderError && err.code === 'MISSING_API_KEY') {
          throw err;
        }

        lastError = errObj;
        if (attempt < maxRetries) {
          const backoffMs = 800 * Math.pow(2, attempt);
          await new Promise((r) => setTimeout(r, backoffMs));
        }
      }
    }

    if (lastError instanceof AIProviderError) {
      throw lastError;
    }
    throw new AIProviderError(
      lastError?.message || 'AI generation failed after multiple attempts.',
      502,
      'AI_GENERATION_FAILED',
    );
  }
}

let activeProvider: AIProvider = new GeminiProvider();

export function getAIProvider(): AIProvider {
  return activeProvider;
}

export function setAIProvider(provider: AIProvider): void {
  activeProvider = provider;
}
