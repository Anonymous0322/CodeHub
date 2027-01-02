import { NextResponse } from 'next/server';
import { requireAdministrator } from '@/lib/server/adminAuth';
import { AiProvider, generateAdminAiJson, parseStrictJsonObject } from '@/lib/server/aiContent';
import { normalizeEscapedText } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LANGUAGE_LABELS: Record<'uz' | 'ru' | 'en', string> = {
  uz: 'Uzbek (Latin script using CodeHub orthography: Oʻ/oʻ -> Ö/ö, Gʻ/gʻ -> Ğ/ğ, sh -> Ş/ş, ch -> Ç/ç; no Cyrillic)',
  ru: 'Russian',
  en: 'English',
};

function matchesTranslationShape(source: unknown, translated: unknown): boolean {
  if (typeof source === 'string') {
    return typeof translated === 'string' && (!source.trim() || Boolean(translated.trim()));
  }
  if (Array.isArray(source)) {
    return Array.isArray(translated)
      && source.length === translated.length
      && source.every((value, index) => matchesTranslationShape(value, translated[index]));
  }
  if (source && typeof source === 'object') {
    if (!translated || typeof translated !== 'object' || Array.isArray(translated)) return false;
    const sourceKeys = Object.keys(source);
    const translatedKeys = Object.keys(translated);
    return sourceKeys.length === translatedKeys.length
      && sourceKeys.every(key => Object.prototype.hasOwnProperty.call(translated, key)
        && matchesTranslationShape(
          (source as Record<string, unknown>)[key],
          (translated as Record<string, unknown>)[key],
        ));
  }
  return Object.is(source, translated);
}

function normalizeTranslation(value: unknown): unknown {
  if (typeof value === 'string') return normalizeEscapedText(value);
  if (Array.isArray(value)) return value.map(normalizeTranslation);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, normalizeTranslation(nested)]),
    );
  }
  return value;
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdministrator(request);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    let body: Record<string, unknown>;
    try {
      const parsed: unknown = await request.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
    }

    const sourceLanguage = body.sourceLanguage === 'uz' || body.sourceLanguage === 'ru' || body.sourceLanguage === 'en'
      ? body.sourceLanguage
      : 'uz';
    const targetLanguage = body.targetLanguage === 'uz' || body.targetLanguage === 'ru' || body.targetLanguage === 'en'
      ? body.targetLanguage
      : 'en';
    const provider: AiProvider = body.provider === 'openrouter' ? 'openrouter' : 'groq';
    const allowFallback = Boolean(body.allowFallback);

    if (sourceLanguage === targetLanguage) {
      return NextResponse.json({ error: 'Source and target languages must be different.' }, { status: 400 });
    }

    const fields = body.fields;
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
      return NextResponse.json({ error: 'Fields object is required for translation.' }, { status: 400 });
    }

    const systemPrompt = `You are a professional technical translator for the CodeHub programming education platform.
Translate every human-readable string in the provided JSON object accurately from ${LANGUAGE_LABELS[sourceLanguage]} to ${LANGUAGE_LABELS[targetLanguage]}.
Keep every key, object shape, array length, and non-string value unchanged. Do not omit, add, or reorder fields.
Preserve Markdown formatting and fenced code blocks exactly; translate prose outside code blocks only.
For fields named "starterCode" or "code", preserve executable code exactly and translate only comments.
Preserve backtick identifiers, HTML tags, selectors, and literal code values.
Return ONLY a valid JSON object with the exact same structure.`;

    const userPrompt = `Translate this JSON object:\n${JSON.stringify(fields, null, 2)}`;

    const result = await generateAdminAiJson(systemPrompt, userPrompt, {
      provider,
      allowFallback,
      maxTokens: 8192,
      temperature: 0.2,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const jsonResult = parseStrictJsonObject(result.data.text);
    if (!jsonResult.ok) {
      return NextResponse.json({ error: jsonResult.error }, { status: 502 });
    }

    if (!matchesTranslationShape(fields, jsonResult.value)) {
      return NextResponse.json(
        { error: 'AI translation response is incomplete or changed the requested fields. Please retry.' },
        { status: 502 },
      );
    }

    const normalizedTranslated = normalizeTranslation(jsonResult.value);

    return NextResponse.json({
      provider: result.data.provider,
      model: result.data.model,
      translated: normalizedTranslated,
    });
  } catch (error) {
    console.error('AI translation failed.', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to translate content.' },
      { status: 500 },
    );
  }
}
