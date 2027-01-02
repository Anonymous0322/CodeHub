import { NextResponse } from 'next/server';
import { requireAdministrator } from '@/lib/server/adminAuth';
import { AiProvider, generateAdminAiJson, parseStrictJsonObject } from '@/lib/server/aiContent';
import { generatedLessonSchema } from '@/lib/admin/generatedLessonSchema';
import { normalizeEscapedText } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LANGUAGE_NAMES: Record<'uz' | 'ru' | 'en', string> = {
  uz: 'Uzbek (Latin script using CodeHub orthography: Oʻ/oʻ -> Ö/ö, Gʻ/gʻ -> Ğ/ğ, sh -> Ş/ş, ch -> Ç/ç; no Cyrillic)',
  ru: 'Russian',
  en: 'English',
};

const CHECK_LABEL_EXAMPLES = {
  uz: {
    element: 'Sahifada <h1> elementi mavjud bo‘lsin',
    text: '<p> elementi ichida "Hello" matni bo‘lsin',
    output: '<#output> elementi ichida kutilgan natija bo‘lsin',
    style: 'CSS uslubi to‘g‘ri qo‘llangan bo‘lsin',
  },
  ru: {
    element: 'На странице должен быть элемент <h1>',
    text: 'Внутри элемента <p> должен быть текст "Hello"',
    output: 'Элемент <#output> должен содержать ожидаемый результат',
    style: 'Стиль CSS должен быть применён правильно',
  },
  en: {
    element: 'The page should contain the required <h1> element',
    text: 'The <p> element should contain the text "Hello"',
    output: 'The <#output> element should contain the expected result',
    style: 'The CSS style should be applied correctly',
  },
} satisfies Record<'uz' | 'ru' | 'en', Record<'element' | 'text' | 'output' | 'style', string>>;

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

    const programmingLanguage = typeof body.programmingLanguage === 'string' ? body.programmingLanguage.trim() : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const difficulty = body.difficulty === 'intermediate' || body.difficulty === 'advanced' ? body.difficulty : 'beginner';
    const contentLanguage: 'uz' | 'ru' | 'en' = body.contentLanguage === 'ru' || body.contentLanguage === 'en' ? body.contentLanguage : 'uz';
    const questionCountRaw = Number(body.questionCount);
    const questionCount = questionCountRaw === 10 || questionCountRaw === 15 ? questionCountRaw : 5;
    const provider: AiProvider = body.provider === 'openrouter' ? 'openrouter' : 'groq';
    const model = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : undefined;
    const allowFallback = Boolean(body.allowFallback);
    const maxTokens = typeof body.maxTokens === 'number' ? body.maxTokens : 8192;
    const temperature = typeof body.temperature === 'number' ? body.temperature : 0.4;

    if (!programmingLanguage || !topic) {
      return NextResponse.json({ error: 'Programming language and lesson topic are required.' }, { status: 400 });
    }
    if (topic.length > 200 || programmingLanguage.length > 60) {
      return NextResponse.json({ error: 'Programming language or topic exceeds allowed length.' }, { status: 400 });
    }

    const systemPrompt = `You are a Senior Programming Educator building interactive curriculum for CodeHub.
Output ONLY a single valid JSON object matching the exact schema requested. Do not wrap in markdown code fences.
All human-readable explanations MUST be written in ${LANGUAGE_NAMES[contentLanguage]}.
Keep all code snippets syntactically valid ${programmingLanguage}.
For Beginner difficulty, use simple, clear, encouraging explanations with zero unexplained jargon.
Keep lesson explanations concise and well-structured: use short sections and bullets, avoid repetition, and keep each explanation to a few sentences so the complete JSON fits within the token limit.
For "exerciseChecks":
- Write every check "label" in the selected content language as a clear, student-facing explanation of what the student must achieve; avoid vague labels and do not use English when the selected language is Uzbek.
- For Uzbek check labels, use natural Uzbek Latin with proper Uzbek apostrophes (for example: "Sahifada <h1> elementi mavjud bo‘lsin" and "<p> elementi ichida 'Hello' matni bo‘lsin").
- Use type "element" to check that a tag/selector exists (e.g. selector: "h1").
- Use type "text" ONLY to check text inside an element (never for CSS colors!).
- Use type "style" to check CSS properties (e.g. selector: "p", property: "color", expected: "red" — NO trailing semicolon!).
- Return [] for Python lessons (no browser DOM checks).`;

    const exampleCheckByLang = (() => {
      const labels = CHECK_LABEL_EXAMPLES[contentLanguage];
      const lower = programmingLanguage.toLowerCase();
      if (lower === 'css') {
        return `[
    { "id": "chk-1", "label": ${JSON.stringify(labels.style)}, "selector": "p", "type": "style", "property": "color", "expected": "red" }
  ]`;
      }
      if (lower === 'javascript' || lower === 'js') {
        return `[
    { "id": "chk-1", "label": ${JSON.stringify(labels.output)}, "selector": "#output", "type": "text", "expected": "EXPECTED_RESULT" }
  ]`;
      }
      if (lower === 'python' || lower === 'py') {
        return `[]`;
      }
      return `[
    { "id": "chk-1", "label": ${JSON.stringify(labels.element)}, "selector": "h1", "type": "element" },
    { "id": "chk-2", "label": ${JSON.stringify(labels.text)}, "selector": "p", "type": "text", "expected": "Hello" }
  ]`;
    })();

    const userPrompt = `Generate a complete ${difficulty}-level ${programmingLanguage} lesson about: "${topic}".
You MUST include EXACTLY ${questionCount} multiple-choice quiz questions.
Keep the theory focused (about 400-600 words), use a small number of useful examples, and keep quiz explanations to 1-2 sentences. Do not omit required fields or questions; ensure the JSON object is complete.

Return a single JSON object with these EXACT keys:
{
  "title": "Clear lesson title",
  "shortDescription": "1-2 sentence overview",
  "learningObjectives": ["Objective 1", "Objective 2", "Objective 3"],
  "theory": "Detailed theoretical explanation in Markdown using headings, bullets, and inline code",
  "importantConcepts": [
    { "term": "Concept name", "definition": "Clear definition" }
  ],
  "codeExamples": [
    { "title": "Example title", "code": "valid code", "explanation": "step-by-step explanation of this example" }
  ],
  "practicalExercises": [
    { "title": "Exercise title", "instructions": "Clear task instructions", "hint": "Optional helpful hint" }
  ],
  "exerciseChecks": ${exampleCheckByLang},
  "starterCode": "Incomplete starter code in the EXACT requested language (${programmingLanguage}) with a short TODO comment (DO NOT give the finished answer!)",
  "expectedOutput": "Exact expected console or visual output",
  "commonMistakes": ["Mistake 1 and how to avoid it", "Mistake 2 and how to avoid it"],
  "summary": "Concise recap of what the learner mastered",
  "quiz": [
    {
      "question": "Clear question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why this answer is correct"
    }
  ]
}`;

    const aiResult = await generateAdminAiJson(systemPrompt, userPrompt, {
      provider,
      model,
      allowFallback,
      maxTokens,
      temperature,
    });

    if (!aiResult.ok) {
      return NextResponse.json({ error: aiResult.error }, { status: aiResult.status });
    }

    const jsonResult = parseStrictJsonObject(aiResult.data.text);
    if (!jsonResult.ok) {
      return NextResponse.json(
        { error: `${jsonResult.error} Please click Regenerate to try again.` },
        { status: 502 },
      );
    }

    const validated = generatedLessonSchema.safeParse(jsonResult.value);
    if (!validated.success) {
      const issues = validated.error.issues
        .slice(0, 6)
        .map(issue => `${issue.path.join('.') || 'root'}: ${issue.message}`)
        .join('; ');
      return NextResponse.json(
        {
          error: `AI response failed schema validation: ${issues}. Click Regenerate to try again.`,
          issues: validated.error.issues.slice(0, 10),
        },
        { status: 502 },
      );
    }

    const data = validated.data;
    const normalizedLesson = {
      ...data,
      title: normalizeEscapedText(data.title),
      shortDescription: normalizeEscapedText(data.shortDescription),
      learningObjectives: data.learningObjectives.map(normalizeEscapedText),
      theory: normalizeEscapedText(data.theory),
      importantConcepts: data.importantConcepts.map(c => ({
        term: normalizeEscapedText(c.term),
        definition: normalizeEscapedText(c.definition),
      })),
      codeExamples: data.codeExamples.map(ex => ({
        title: normalizeEscapedText(ex.title),
        code: normalizeEscapedText(ex.code),
        explanation: normalizeEscapedText(ex.explanation),
      })),
      practicalExercises: data.practicalExercises.map(ex => ({
        title: normalizeEscapedText(ex.title),
        instructions: normalizeEscapedText(ex.instructions),
        hint: normalizeEscapedText(ex.hint || ''),
      })),
      exerciseChecks: programmingLanguage.toLowerCase() === 'python'
        ? []
        : (data.exerciseChecks || [])
            .map((check, i) => {
              const selector = check.selector.trim();
              const property = check.property?.trim() || undefined;
              const expected = check.expected?.replace(/;+$/, '').trim() || undefined;
              const inferredType = property && check.type !== 'style' ? 'style' : check.type;
              if (!selector) return null;
              if (inferredType === 'style' && (!property || !expected)) return null;
              if (inferredType === 'text' && !expected) return null;
              return {
                id: check.id || `chk-${i + 1}`,
                label: normalizeEscapedText(check.label),
                selector,
                type: inferredType,
                ...(property ? { property } : {}),
                ...(expected ? { expected } : {}),
              };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null),
      starterCode: normalizeEscapedText(data.starterCode),
      expectedOutput: normalizeEscapedText(data.expectedOutput),
      commonMistakes: data.commonMistakes.map(normalizeEscapedText),
      summary: normalizeEscapedText(data.summary),
      quiz: data.quiz.map(q => ({
        ...q,
        question: normalizeEscapedText(q.question),
        options: q.options.map(normalizeEscapedText) as [string, string, string, string],
        explanation: normalizeEscapedText(q.explanation),
      })),
    };

    return NextResponse.json({
      provider: aiResult.data.provider,
      model: aiResult.data.model,
      lesson: normalizedLesson,
    });
  } catch (error) {
    console.error('AI lesson generation failed.', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unexpected server error during lesson generation.' },
      { status: 500 },
    );
  }
}
