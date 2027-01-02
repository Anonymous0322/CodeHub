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
Preserve programming syntax, keywords, tags, and code structure exactly, including function and method names (for example print(), input(), console.log(), <h1>, let, const, and def).
Translate all human-readable text everywhere, including prose, text inside Markdown code blocks, string literals in quotes, code comments (//, #, and <!-- -->), and expected-output blocks. Keep code delimiters and triple backticks intact.
For fields named "starterCode" or "code", keep executable syntax and identifiers unchanged, but translate human-readable string literals, comments, and displayed text. Do not leave source-language text in examples or outputs.
Translate prose references to example output so they match the translated strings and expected outputs. Keep variable names consistent between example code and explanations; prefer retaining simple Latin identifiers such as "name" rather than translating them.
Preserve Markdown formatting, HTML tags, selectors, backtick identifiers, JSON structure, and non-human-readable literal values.
For objects under "exercise.checks", translate only each "label" value; keep HTML tags (such as <h1> and <p>), CSS selectors, quoted expected text (such as "Hello"), and CSS property names (such as color) exactly unchanged.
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
