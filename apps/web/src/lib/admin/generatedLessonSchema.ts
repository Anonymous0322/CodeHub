import { z } from 'zod';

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

export function formatLessonMarkdown(lesson: GeneratedLesson, programmingLanguage: string): string {
  const langTag = programmingLanguage.toLowerCase();
  const sections: string[] = [
    `# ${lesson.title}`,
    lesson.shortDescription,
    '',
    '## Learning Objectives',
    ...lesson.learningObjectives.map(item => `- ${item}`),
    '',
    '## Theory',
    lesson.theory,
    '',
    '## Important Concepts',
    ...lesson.importantConcepts.map(c => `- **${c.term}**: ${c.definition}`),
    '',
    '## Code Examples',
    ...lesson.codeExamples.flatMap(ex => [
      `### ${ex.title}`,
      `\`\`\`${langTag}\n${ex.code}\n\`\`\``,
      ex.explanation,
      '',
    ]),
    '## Practical Exercises',
    ...lesson.practicalExercises.flatMap((ex, i) => [
      `### ${i + 1}. ${ex.title}`,
      ex.instructions,
      ex.hint ? `> Hint: ${ex.hint}` : '',
      '',
    ]),
    '## Expected Output',
    `\`\`\`\n${lesson.expectedOutput}\n\`\`\``,
    '',
    '## Common Mistakes',
    ...lesson.commonMistakes.map(m => `- ${m}`),
    '',
    '## Summary',
    lesson.summary,
  ];
  return sections.filter(line => line !== undefined).join('\n').trim();
}
