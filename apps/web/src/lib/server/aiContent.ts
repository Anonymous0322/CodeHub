import {
  DEFAULT_GROQ_MODEL,
  DEFAULT_OPENROUTER_MODEL,
  isFreeOpenRouterModel,
} from '@/lib/admin/generatedLessonSchema';

export type AiProvider = 'groq' | 'openrouter';

export interface ProviderStatus {
  provider: AiProvider;
  configured: boolean;
  defaultModel: string;
  endpoint: string;
}

export interface AiRequestOptions {
  provider?: AiProvider;
  fallbackProvider?: AiProvider | null;
  allowFallback?: boolean;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

interface CallResult {
  ok: true;
  text: string;
  provider: AiProvider;
  model: string;
}

interface CallFailure {
  ok: false;
  status: number;
  provider: AiProvider;
  error: string;
  retryable: boolean;
}

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export function getProviderConfig(provider: AiProvider): {
  apiKey: string | null;
  defaultModel: string;
  endpoint: string;
} {
  if (provider === 'groq') {
    return {
      apiKey: process.env.GROQ_API_KEY?.trim() || null,
      defaultModel: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
      endpoint: GROQ_ENDPOINT,
    };
  }
  return {
    apiKey: process.env.OPENROUTER_API_KEY?.trim() || null,
    defaultModel: process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL,
    endpoint: OPENROUTER_ENDPOINT,
  };
}

export function getAllProviderStatuses(): ProviderStatus[] {
  return (['groq', 'openrouter'] as AiProvider[]).map(provider => {
    const config = getProviderConfig(provider);
    return {
      provider,
      configured: Boolean(config.apiKey),
      defaultModel: config.defaultModel,
      endpoint: config.endpoint,
    };
  });
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function classifyHttpError(provider: AiProvider, status: number, bodyText: string): { error: string; retryable: boolean } {
  const label = provider === 'groq' ? 'Groq' : 'OpenRouter';
  if (status === 401 || status === 403) {
    return {
      error: `${label} API key is invalid or unauthorized (HTTP ${status}). Check your server environment variable.`,
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      error: `${label} model was not found or is unavailable (HTTP 404). Update the model ID in AI Settings or environment variables.`,
      retryable: false,
    };
  }
  if (status === 429) {
    return {
      error: `${label} rate limit exceeded (HTTP 429). Please wait a moment and try again, or enable OpenRouter free fallback.`,
      retryable: true,
    };
  }
  if (status === 413) {
    return {
      error: `${label} request exceeded the token or request-size limit (HTTP 413).`,
      retryable: false,
    };
  }
  if (status >= 500 && status <= 599) {
    return {
      error: `${label} service is temporarily unavailable (HTTP ${status}).`,
      retryable: true,
    };
  }
  const snippet = bodyText.slice(0, 220).replace(/\s+/g, ' ').trim();
  return {
    error: `${label} rejected the request (HTTP ${status})${snippet ? `: ${snippet}` : '.'}`,
    retryable: false,
  };
}

async function callOpenAiCompatibleProvider(
  provider: AiProvider,
  systemPrompt: string,
  userPrompt: string,
  options: { model?: string; maxTokens: number; temperature: number; timeoutMs: number },
): Promise<CallResult | CallFailure> {
  const config = getProviderConfig(provider);
  const label = provider === 'groq' ? 'Groq' : 'OpenRouter';

  if (!config.apiKey) {
    return {
      ok: false,
      status: 503,
      provider,
      error: `${label} API key is not configured on the server (${provider === 'groq' ? 'GROQ_API_KEY' : 'OPENROUTER_API_KEY'}).`,
      retryable: true,
    };
  }

  const chosenModel = (options.model?.trim() || config.defaultModel).trim();

  // Strictly block any paid OpenRouter model.
  if (provider === 'openrouter' && !isFreeOpenRouterModel(chosenModel)) {
    return {
      ok: false,
      status: 400,
      provider,
      error: `Refusing to call OpenRouter model "${chosenModel}" because it is not a free model. Only "openrouter/free" or model IDs ending with ":free" are allowed.`,
      retryable: false,
    };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${config.apiKey}`,
  };

  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.NEXT_PUBLIC_SITE_URL || 'https://codehub-uz.vercel.app';
    headers['X-Title'] = 'CodeHub Admin Lesson Generator';
  }

  const maxAttempts = 3;
  let lastFailure: CallFailure | null = null;
  let retriedWithoutJsonMode = false;

  for (let attempt = 1; attempt <= maxAttempts + (retriedWithoutJsonMode ? 1 : 0); attempt += 1) {
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: chosenModel,
          ...(!retriedWithoutJsonMode ? { response_format: { type: 'json_object' } } : {}),
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: options.maxTokens,
          temperature: options.temperature,
        }),
        signal: AbortSignal.timeout(options.timeoutMs),
        cache: 'no-store',
      });

      if (!response.ok) {
        const bodyText = await response.text().catch(() => '');
        const jsonValidationFailed = provider === 'groq'
          && response.status === 400
          && /json_validate_failed/i.test(bodyText);
        if (jsonValidationFailed && !retriedWithoutJsonMode) {
          retriedWithoutJsonMode = true;
          continue;
        }
        const { error, retryable } = classifyHttpError(provider, response.status, bodyText);
        lastFailure = {
          ok: false,
          status: response.status,
          provider,
          error,
          retryable: retriedWithoutJsonMode || retryable,
        };
        if (retriedWithoutJsonMode) {
          return lastFailure;
        }
        if (retryable && attempt < maxAttempts) {
          await sleep(600 * Math.pow(2, attempt - 1));
          continue;
        }
        return lastFailure;
      }

      const payload = await response.json() as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      const text = payload.choices?.[0]?.message?.content?.trim();
      if (!text) {
        lastFailure = {
          ok: false,
          status: 502,
          provider,
          error: `${label} returned an empty response. Try regenerating.`,
          retryable: true,
        };
        if (attempt < maxAttempts) {
          await sleep(500 * Math.pow(2, attempt - 1));
          continue;
        }
        return lastFailure;
      }

      return { ok: true, text, provider, model: chosenModel };
    } catch (err) {
      const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      lastFailure = {
        ok: false,
        status: isTimeout ? 504 : 503,
        provider,
        error: isTimeout
          ? `${label} request timed out after ${Math.round(options.timeoutMs / 1000)}s.`
          : `${label} network error: ${err instanceof Error ? err.message : 'connection failed'}.`,
        retryable: true,
      };
      if (retriedWithoutJsonMode) {
        return lastFailure;
      }
      if (attempt < maxAttempts) {
        await sleep(600 * Math.pow(2, attempt - 1));
        continue;
      }
    }
  }

  return lastFailure ?? {
    ok: false,
    status: 503,
    provider,
    error: `${label} request failed after multiple attempts.`,
    retryable: false,
  };
}

export async function generateAdminAiJson(
  systemPrompt: string,
  userPrompt: string,
  options: AiRequestOptions = {},
): Promise<{ ok: true; data: { text: string; provider: AiProvider; model: string } } | { ok: false; status: number; error: string }> {
  const primary: AiProvider = options.provider === 'openrouter' ? 'openrouter' : 'groq';
  const maxTokens = Math.min(8192, Math.max(512, Number(options.maxTokens) || 8192));
  const temperature = Math.min(1.5, Math.max(0, Number.isFinite(options.temperature) ? Number(options.temperature) : 0.4));
  const timeoutMs = Math.min(90000, Math.max(10000, Number(options.timeoutMs) || 60000));

  const primaryResult = await callOpenAiCompatibleProvider(primary, systemPrompt, userPrompt, {
    model: options.model,
    maxTokens,
    temperature,
    timeoutMs,
  });

  if (primaryResult.ok) {
    return { ok: true, data: { text: primaryResult.text, provider: primaryResult.provider, model: primaryResult.model } };
  }

  const allowFallback = Boolean(options.allowFallback);
  const secondary: AiProvider = primary === 'groq' ? 'openrouter' : 'groq';
  const secondaryConfig = getProviderConfig(secondary);

  const providerLimitFallback = primary === 'groq' && (primaryResult.status === 413 || primaryResult.status === 429);
  if ((allowFallback && primaryResult.retryable || providerLimitFallback) && secondaryConfig.apiKey) {
    const fallbackResult = await callOpenAiCompatibleProvider(secondary, systemPrompt, userPrompt, {
      model: secondary === 'openrouter' ? DEFAULT_OPENROUTER_MODEL : undefined,
      maxTokens,
      temperature,
      timeoutMs,
    });
    if (fallbackResult.ok) {
      return { ok: true, data: { text: fallbackResult.text, provider: fallbackResult.provider, model: fallbackResult.model } };
    }
    return {
      ok: false,
      status: fallbackResult.status,
      error: `${primaryResult.error} Fallback to ${secondary} also failed: ${fallbackResult.error}`,
    };
  }

  return { ok: false, status: primaryResult.status, error: primaryResult.error };
}

export function parseStrictJsonObject(rawText: string): { ok: true; value: unknown } | { ok: false; error: string } {
  const withoutFence = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const objectStart = withoutFence.indexOf('{');
  let candidate = withoutFence;

  if (objectStart >= 0) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let index = objectStart; index < withoutFence.length; index += 1) {
      const character = withoutFence[index];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (character === '\\') {
          escaped = true;
        } else if (character === '"') {
          inString = false;
        }
      } else if (character === '"') {
        inString = true;
      } else if (character === '{') {
        depth += 1;
      } else if (character === '}') {
        depth -= 1;
        if (depth === 0) {
          candidate = withoutFence.slice(objectStart, index + 1);
          break;
        }
      }
    }
  }

  try {
    const parsed: unknown = JSON.parse(candidate);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'AI response must be a JSON object.' };
    }
    return { ok: true, value: parsed };
  } catch (err) {
    return {
      ok: false,
      error: `AI returned invalid JSON: ${err instanceof Error ? err.message : 'parse error'}.`,
    };
  }
}

export async function testProviderConnection(
  provider: AiProvider,
  model?: string,
): Promise<{ ok: boolean; provider: AiProvider; model?: string; latencyMs: number; error?: string }> {
  const start = Date.now();
  const result = await callOpenAiCompatibleProvider(
    provider,
    'Return a tiny JSON object: {"status":"ok"}.',
    'Ping test.',
    { model, maxTokens: 64, temperature: 0, timeoutMs: 20000 },
  );
  const latencyMs = Date.now() - start;
  if (result.ok) {
    return { ok: true, provider, model: result.model, latencyMs };
  }
  return { ok: false, provider, latencyMs, error: result.error };
}
