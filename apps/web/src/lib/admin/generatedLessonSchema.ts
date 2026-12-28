import { z } from 'zod';
import { normalizeEscapedText } from '@/lib/utils';

export const generatedCodeExampleSchema = z.object({
  title: z.string().min(1).max(200),
  code: z.string().min(1).max(10000),
  explanation: z.string().min(1).max(3000),
});

export const generatedQuizQuestionSchema = z.object({
  question: z.string().min(1).max(1000),
  options: z.tuple([
    z.string().min(1).max(500),
    z.string().min(1).max(500),
    z.string().min(1).max(500),
    z.string().min(1).max(500),
  ]),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(1).max(1500),
});

export const generatedExerciseCheckSchema = z.object({
  id: z.string().min(1).max(60),
  label: z.string().min(1).max(200),
  selector: z.string().min(1).max(120),
  type: z.enum(['element', 'text', 'style']),
  property: z.string().max(80).optional(),
  expected: z.string().max(200).optional(),
});

export const generatedLessonSchema = z.object({
  title: z.string().min(1).max(200),
  shortDescription: z.string().min(1).max(600),
  learningObjectives: z.array(z.string().min(1).max(400)).min(2).max(10),
  theory: z.string().min(20).max(20000),
  importantConcepts: z.array(
    z.object({
      term: z.string().min(1).max(120),
      definition: z.string().min(1).max(600),
    }),
  ).min(1).max(12),
  codeExamples: z.array(generatedCodeExampleSchema).min(1).max(8),
  practicalExercises: z.array(
    z.object({
      title: z.string().min(1).max(200),
      instructions: z.string().min(1).max(2000),
      hint: z.string().max(600).optional().default(''),
    }),
  ).min(1).max(5),
  exerciseChecks: z.array(generatedExerciseCheckSchema).max(6).optional().default([]),
  starterCode: z.string().max(10000),
  expectedOutput: z.string().min(1).max(4000),
  commonMistakes: z.array(z.string().min(1).max(600)).min(1).max(8),
  summary: z.string().min(1).max(2000),
  quiz: z.array(generatedQuizQuestionSchema).min(5).max(15),
});

export type GeneratedLesson = z.infer<typeof generatedLessonSchema>;
export type GeneratedQuizQuestion = z.infer<typeof generatedQuizQuestionSchema>;
export type GeneratedCodeExample = z.infer<typeof generatedCodeExampleSchema>;

export const FREE_GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
] as const;

export const FREE_OPENROUTER_MODELS = [
  'openrouter/free',
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-lightning:free',
] as const;

export const DEFAULT_GROQ_MODEL = FREE_GROQ_MODELS[0];
export const DEFAULT_OPENROUTER_MODEL = FREE_OPENROUTER_MODELS[0];

export function isFreeOpenRouterModel(model: string): boolean {
  const normalized = model.trim();
  return normalized === 'openrouter/free' || normalized.endsWith(':free');
}

const MARKDOWN_LABELS = {
  en: {
    objectives: 'Learning Objectives',
    theory: 'Theory',
    concepts: 'Important Concepts',
    examples: 'Code Examples',
    exercises: 'Practical Exercises',
    hint: 'Hint',
    output: 'Expected Output',
    mistakes: 'Common Mistakes',
    summary: 'Summary',
  },
  ru: {
    objectives: 'Цели обучения',
    theory: 'Теория',
    concepts: 'Важные понятия',
    examples: 'Примеры кода',
    exercises: 'Практические задания',
    hint: 'Подсказка',
    output: 'Ожидаемый вывод',
    mistakes: 'Частые ошибки',
    summary: 'Итог',
  },
  uz: {
    objectives: 'Öquv maqsadlari',
    theory: 'Nazariya',
    concepts: 'Muhim tuşunçalar',
    examples: 'Kod misollari',
    exercises: 'Amaliy maşqlar',
    hint: 'Maslahat',
    output: 'Kutilgan natija',
    mistakes: 'Köp uçraydigan xatolar',
    summary: 'Xulosa',
  },
} as const;

export function formatLessonMarkdown(
  lesson: GeneratedLesson,
  programmingLanguage: string,
  contentLanguage: 'uz' | 'ru' | 'en' = 'uz',
): string {
  const labels = MARKDOWN_LABELS[contentLanguage] || MARKDOWN_LABELS.en;
  const langTag = programmingLanguage.toLowerCase();
  const clean = (value: string) => normalizeEscapedText(value);
  const sections: string[] = [
    `# ${clean(lesson.title)}`,
    clean(lesson.shortDescription),
    '',
    `## ${labels.objectives}`,
    ...lesson.learningObjectives.map(item => `- ${clean(item)}`),
    '',
    `## ${labels.theory}`,
    clean(lesson.theory),
    '',
    `## ${labels.concepts}`,
    ...lesson.importantConcepts.map(c => `- **${clean(c.term)}**: ${clean(c.definition)}`),
    '',
    `## ${labels.examples}`,
    ...lesson.codeExamples.flatMap(ex => [
      `### ${clean(ex.title)}`,
      `\`\`\`${langTag}\n${clean(ex.code)}\n\`\`\``,
      clean(ex.explanation),
      '',
    ]),
    `## ${labels.exercises}`,
    ...lesson.practicalExercises.flatMap((ex, i) => [
      `### ${i + 1}. ${clean(ex.title)}`,
      clean(ex.instructions),
      ex.hint ? `> ${labels.hint}: ${clean(ex.hint)}` : '',
      '',
    ]),
    `## ${labels.output}`,
    `\`\`\`\n${clean(lesson.expectedOutput)}\n\`\`\``,
    '',
    `## ${labels.mistakes}`,
    ...lesson.commonMistakes.map(m => `- ${clean(m)}`),
    '',
    `## ${labels.summary}`,
    clean(lesson.summary),
  ];
  return sections.filter(line => line !== undefined).join('\n').trim();
}
