import { NextResponse } from 'next/server';
import { requireAdministrator } from '@/lib/server/aiTutor';
import { extractJsonObject, generateAdminAiJson } from '@/lib/server/aiContent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LANGUAGE_LABELS: Record<'uz' | 'ru' | 'en', string> = {
  uz: 'Uzbek (Latin script using CodeHub orthography: Oʻ/oʻ -> Ö/ö, Gʻ/gʻ -> Ğ/ğ, sh -> Ş/ş, ch -> Ç/ç; no Cyrillic)',
  ru: 'Russian',
  en: 'English',
};

export async function POST(request: Request) {
  try {
    const auth = await requireAdministrator(request);
    if ('error' in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    let body: Record<string, unknown>;
    try {
      const parsed = await request.json();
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

    if (sourceLanguage === targetLanguage) {
      return NextResponse.json({ error: 'Source and target languages must be different.' }, { status: 400 });
    }

    const fields = body.fields;
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
      return NextResponse.json({ error: 'Fields object is required for translation.' }, { status: 400 });
    }

    const systemPrompt = `You are a professional technical translator for the CodeHub programming education platform. Translate the values of the provided JSON object accurately from ${LANGUAGE_LABELS[sourceLanguage]} to ${LANGUAGE_LABELS[targetLanguage]}. Preserve all JSON keys, Markdown formatting, code blocks, backtick identifiers, and HTML tags exactly as-is. Do not translate code itself. Return valid JSON only.`;

    const userPrompt = `Translate this JSON object:\n${JSON.stringify(fields, null, 2)}`;

    const result = await generateAdminAiJson(systemPrompt, userPrompt, 4096);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const translated = extractJsonObject<Record<string, unknown>>(result.data.text);
    return NextResponse.json({ provider: result.data.provider, translated });
  } catch (error) {
    console.error('AI translation failed.', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to translate content.' },
      { status: 500 },
    );
  }
}
