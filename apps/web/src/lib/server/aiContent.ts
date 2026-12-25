import { decryptProviderKey, getAiTutorSettings } from '@/lib/server/aiTutor';

export type AiProvider = 'gemini' | 'openai';

interface CompletionResult {
  text: string;
  provider: AiProvider;
}

function isRetryableStatus(status: number) {
  return status === 429 || (status >= 500 && status <= 599);
}

async function callGeminiJson(apiKey: string, systemPrompt: string, userPrompt: string, maxTokens: number) {
  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(45000),
      cache: 'no-store',
    },
  );
  if (!response.ok) return { status: response.status, text: null as string | null };
  const result = await response.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = result.candidates?.[0]?.content?.parts?.map(part => part.text ?? '').join('').trim() || null;
  return { status: response.status, text };
}

async function callOpenAiJson(apiKey: string, systemPrompt: string, userPrompt: string, maxTokens: number) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: maxTokens,
      temperature: 0.4,
    }),
    signal: AbortSignal.timeout(45000),
    cache: 'no-store',
  });
  if (!response.ok) return { status: response.status, text: null as string | null };
  const result = await response.json() as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const text = result.choices?.[0]?.message?.content?.trim() || null;
  return { status: response.status, text };
}

export function extractJsonObject<T>(rawText: string): T {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('AI returned malformed JSON.');
  }
}

export async function generateAdminAiJson(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 4096,
): Promise<{ ok: true; data: CompletionResult } | { ok: false; status: number; error: string }> {
  const settings = await getAiTutorSettings();
  const providers: AiProvider[] = [];
  if (settings?.gemini_key_ciphertext) providers.push('gemini');
  if (settings?.openai_key_ciphertext) providers.push('openai');

  if (providers.length === 0) {
    return {
      ok: false,
      status: 503,
      error: 'No AI provider API key is configured. Add a Gemini or OpenAI API key in Admin Settings first.',
    };
  }

  const failures: number[] = [];

  for (const provider of providers) {
    const apiKey = settings ? decryptProviderKey(settings, provider) : null;
    if (!apiKey) continue;

    const result = provider === 'gemini'
      ? await callGeminiJson(apiKey, systemPrompt, userPrompt, maxTokens)
      : await callOpenAiJson(apiKey, systemPrompt, userPrompt, maxTokens);

    if (result.text) {
      return { ok: true, data: { text: result.text, provider } };
    }

    failures.push(result.status);
    if (!isRetryableStatus(result.status)) {
      return {
        ok: false,
        status: 502,
        error: `AI provider (${provider}) rejected the request (HTTP ${result.status}). Check your API key and quota in Admin Settings.`,
      };
    }
  }

  if (failures.length > 0) {
    return {
      ok: false,
      status: 503,
      error: 'All configured AI providers are temporarily unavailable or rate-limited. Please try again shortly.',
    };
  }

  return {
    ok: false,
    status: 503,
    error: 'Could not decrypt any configured AI provider key. Re-save your API key in Admin Settings.',
  };
}
