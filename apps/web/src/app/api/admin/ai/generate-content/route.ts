import { NextResponse } from 'next/server';
import { requireAdministrator } from '@/lib/server/aiTutor';
import { extractJsonObject, generateAdminAiJson } from '@/lib/server/aiContent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface GeneratedContentPayload {
  title: string;
  description: string;
  theory: string;
  codeExamples: Array<{ title: string; code: string; explanation: string }>;
  practicalExercise: { instructions: string; tasks: string[] };
  starterCode: string;
  additionalTasks: string[];
  quiz: Array<{
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  }>;
}

const LANGUAGE_NAMES: Record<string, string> = {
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

    const programmingLanguage = typeof body.programmingLanguage === 'string' ? body.programmingLanguage.trim() : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const difficulty = body.difficulty === 'intermediate' || body.difficulty === 'advanced' ? body.difficulty : 'beginner';
    const contentLanguage = body.contentLanguage === 'ru' || body.contentLanguage === 'en' ? body.contentLanguage : 'uz';
    const complexity = body.complexity === 'concise' || body.complexity === 'deep' ? body.complexity : 'standard';
    const questionCountRaw = typeof body.questionCount === 'number' ? body.questionCount : Number(body.questionCount);
    const questionCount = Number.isFinite(questionCountRaw)
      ? Math.min(10, Math.max(5, Math.round(questionCountRaw)))
      : 6;

    if (!programmingLanguage || !topic) {
      return NextResponse.json({ error: 'Programming language and topic are required.' }, { status: 400 });
    }
    if (topic.length > 200 || programmingLanguage.length > 60) {
      return NextResponse.json({ error: 'Topic or programming language is too long.' }, { status: 400 });
    }

    const systemPrompt = `You are a Senior Programming Educator at CodeHub. Generate accurate, structured, production-quality educational lesson and quiz content as strict JSON only (no markdown fences outside JSON strings). All human-readable prose MUST be written in ${LANGUAGE_NAMES[contentLanguage]}. Code snippets must remain valid ${programmingLanguage} syntax.`;

    const userPrompt = `Create a complete ${difficulty} lesson for ${programmingLanguage} on the topic: "${topic}".
Complexity level: ${complexity} (${complexity === 'concise' ? 'short and direct' : complexity === 'deep' ? 'thorough with edge cases and best practices' : 'balanced theory and practice'}).
Include exactly ${questionCount} multiple-choice quiz questions.

Return a single JSON object matching this exact schema:
{
  "title": "Lesson title",
  "description": "1-2 sentence concise summary",
  "theory": "Detailed explanation in Markdown (# headings, bullet points, inline \`code\`, and fenced code blocks)",
  "codeExamples": [
    { "title": "Example title", "code": "valid code snippet", "explanation": "clear explanation of what the code does" }
  ],
  "practicalExercise": {
    "instructions": "Step-by-step hands-on exercise instructions",
    "tasks": ["task 1", "task 2"]
  },
  "starterCode": "Clean starter code for the learner to edit",
  "additionalTasks": ["bonus challenge 1", "bonus challenge 2"],
  "quiz": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why this option is correct"
    }
  ]
}`;

    const result = await generateAdminAiJson(systemPrompt, userPrompt, 4096);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const parsed = extractJsonObject<GeneratedContentPayload>(result.data.text);
    const normalizedQuiz = Array.isArray(parsed.quiz)
      ? parsed.quiz
          .slice(0, 10)
          .map(item => ({
            question: String(item.question || '').trim(),
            options: Array.isArray(item.options) && item.options.length === 4
              ? item.options.map(opt => String(opt || '').trim())
              : ['', '', '', ''],
            correctIndex: Number.isInteger(item.correctIndex) && item.correctIndex >= 0 && item.correctIndex <= 3
              ? item.correctIndex
              : 0,
            explanation: String(item.explanation || '').trim(),
          }))
          .filter(q => q.question && q.options.every(Boolean))
      : [];

    return NextResponse.json({
      provider: result.data.provider,
      content: {
        title: String(parsed.title || topic).trim(),
        description: String(parsed.description || '').trim(),
        theory: String(parsed.theory || '').trim(),
        codeExamples: Array.isArray(parsed.codeExamples)
          ? parsed.codeExamples.map(ex => ({
              title: String(ex.title || '').trim(),
              code: String(ex.code || ''),
              explanation: String(ex.explanation || '').trim(),
            }))
          : [],
        practicalExercise: {
          instructions: String(parsed.practicalExercise?.instructions || '').trim(),
          tasks: Array.isArray(parsed.practicalExercise?.tasks)
            ? parsed.practicalExercise.tasks.map(t => String(t).trim()).filter(Boolean)
            : [],
        },
        starterCode: String(parsed.starterCode || ''),
        additionalTasks: Array.isArray(parsed.additionalTasks)
          ? parsed.additionalTasks.map(t => String(t).trim()).filter(Boolean)
          : [],
        quiz: normalizedQuiz,
      },
    });
  } catch (error) {
    console.error('AI content generation failed.', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate AI content.' },
      { status: 500 },
    );
  }
}
