import type { CourseItem, ExerciseCheck, LevelItem, QuizQuestion } from '@/store/courseStore';

export interface ImportValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  levels: Omit<LevelItem, 'id'>[];
  courseMeta?: Partial<Pick<CourseItem, 'title' | 'slug' | 'description' | 'languageCode' | 'difficulty' | 'translations'>>;
  format: 'levels-array' | 'course-export' | 'single-level' | 'unknown';
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeQuizQuestion(raw: unknown, index: number, prefix: string, errors: string[]): QuizQuestion | null {
  if (!isObject(raw)) {
    errors.push(`${prefix}.quiz[${index}]: must be an object.`);
    return null;
  }
  const question = typeof raw.question === 'string' ? raw.question.trim() : '';
  if (!question) {
    errors.push(`${prefix}.quiz[${index}].question: required non-empty string.`);
  }
  const options = Array.isArray(raw.options)
    ? raw.options.map(opt => (typeof opt === 'string' ? opt.trim() : ''))
    : [];
  if (options.length !== 4 || options.some(opt => !opt)) {
    errors.push(`${prefix}.quiz[${index}].options: must contain exactly 4 non-empty strings.`);
  }
  const correctIndex = typeof raw.correctIndex === 'number' ? raw.correctIndex : -1;
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
    errors.push(`${prefix}.quiz[${index}].correctIndex: must be an integer between 0 and 3.`);
  }
  const explanation = typeof raw.explanation === 'string' ? raw.explanation.trim() : undefined;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `q-${index + 1}`,
    question,
    options,
    correctIndex,
    ...(explanation ? { explanation } : {}),
  };
}

function normalizeExerciseCheck(raw: unknown, index: number, prefix: string, errors: string[]): ExerciseCheck | null {
  if (!isObject(raw)) {
    errors.push(`${prefix}.exercise.checks[${index}]: must be an object.`);
    return null;
  }
  const label = typeof raw.label === 'string' ? raw.label.trim() : '';
  const selector = typeof raw.selector === 'string' ? raw.selector.trim() : '';
  const type = raw.type;
  if (!label) errors.push(`${prefix}.exercise.checks[${index}].label: required.`);
  if (!selector) errors.push(`${prefix}.exercise.checks[${index}].selector: required.`);
  if (type !== 'element' && type !== 'text' && type !== 'style') {
    errors.push(`${prefix}.exercise.checks[${index}].type: must be "element", "text", or "style".`);
    return null;
  }
  const expected = typeof raw.expected === 'string' ? raw.expected : undefined;
  const property = typeof raw.property === 'string' ? raw.property : undefined;
  if ((type === 'text' || type === 'style') && !expected?.trim()) {
    errors.push(`${prefix}.exercise.checks[${index}].expected: required for type "${type}".`);
  }
  if (type === 'style' && !property?.trim()) {
    errors.push(`${prefix}.exercise.checks[${index}].property: required for type "style".`);
  }
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `check-${index + 1}`,
    label,
    selector,
    type,
    ...(expected ? { expected } : {}),
    ...(property ? { property } : {}),
  };
}

export function validateImportJson(rawText: string): ImportValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return {
      valid: false,
      errors: [`Invalid JSON syntax: ${err instanceof Error ? err.message : 'parse error'}`],
      warnings: [],
      levels: [],
      format: 'unknown',
    };
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  let rawLevels: unknown[] = [];
  let format: ImportValidationResult['format'] = 'unknown';
  let courseMeta: ImportValidationResult['courseMeta'];

  if (Array.isArray(parsed)) {
    format = 'levels-array';
    rawLevels = parsed;
  } else if (isObject(parsed) && Array.isArray(parsed.levels)) {
    format = 'course-export';
    rawLevels = parsed.levels;
    courseMeta = {
      ...(typeof parsed.title === 'string' ? { title: parsed.title } : {}),
      ...(typeof parsed.slug === 'string' ? { slug: parsed.slug } : {}),
      ...(typeof parsed.description === 'string' ? { description: parsed.description } : {}),
      ...(typeof parsed.languageCode === 'string' ? { languageCode: parsed.languageCode } : {}),
      ...(parsed.difficulty === 'beginner' || parsed.difficulty === 'intermediate' || parsed.difficulty === 'advanced'
        ? { difficulty: parsed.difficulty }
        : {}),
      ...(isObject(parsed.translations) ? { translations: parsed.translations as CourseItem['translations'] } : {}),
    };
  } else if (isObject(parsed) && Array.isArray(parsed.lessons)) {
    format = 'course-export';
    rawLevels = parsed.lessons;
  } else if (isObject(parsed) && typeof parsed.title === 'string') {
    format = 'single-level';
    rawLevels = [parsed];
  } else {
    return {
      valid: false,
      errors: ['Unsupported JSON format. Provide an array of lessons/tests, a course export object with a "levels" array, or a single lesson/test object with a "title".'],
      warnings: [],
      levels: [],
      format: 'unknown',
    };
  }

  if (rawLevels.length === 0) {
    errors.push('No lessons or tests found in the JSON payload.');
  }

  const levels: Omit<LevelItem, 'id'>[] = [];

  rawLevels.forEach((item, index) => {
    const prefix = `items[${index}]`;
    if (!isObject(item)) {
      errors.push(`${prefix}: must be an object.`);
      return;
    }

    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!title) {
      errors.push(`${prefix}.title: required non-empty string.`);
    }

    const kind: 'lesson' | 'test' = item.kind === 'test' ? 'test' : 'lesson';
    const description = typeof item.description === 'string' ? item.description : '';
    const theory = typeof item.theory === 'string' ? item.theory : undefined;
    const starterCode = typeof item.starterCode === 'string' ? item.starterCode : undefined;
    const slug = typeof item.slug === 'string' && item.slug.trim() ? item.slug.trim() : undefined;
    const editorLanguage =
      item.editorLanguage === 'html' || item.editorLanguage === 'css' || item.editorLanguage === 'javascript'
        ? item.editorLanguage
        : undefined;

    let quiz: QuizQuestion[] | undefined;
    if (Array.isArray(item.quiz) && item.quiz.length > 0) {
      if (item.quiz.length > 20) {
        errors.push(`${prefix}.quiz: maximum 20 questions allowed per item.`);
      }
      quiz = item.quiz
        .map((q, qIdx) => normalizeQuizQuestion(q, qIdx, prefix, errors))
        .filter((q): q is QuizQuestion => q !== null);
    }

    if (kind === 'test' && (!quiz || quiz.length === 0)) {
      errors.push(`${prefix}: items with kind="test" must include at least 1 valid quiz question.`);
    }

    let exercise: LevelItem['exercise'] = null;
    if (isObject(item.exercise)) {
      const instructions = typeof item.exercise.instructions === 'string' ? item.exercise.instructions.trim() : '';
      const rawChecks = Array.isArray(item.exercise.checks) ? item.exercise.checks : [];
      const checks = rawChecks
        .map((c, cIdx) => normalizeExerciseCheck(c, cIdx, prefix, errors))
        .filter((c): c is ExerciseCheck => c !== null);
      if (instructions || checks.length > 0) {
        if (!instructions) errors.push(`${prefix}.exercise.instructions: required when exercise is provided.`);
        if (checks.length === 0) warnings.push(`${prefix}.exercise.checks is empty; instructions will be saved without automated checks.`);
        exercise = { instructions, checks };
      }
    }

    const translations = isObject(item.translations)
      ? (item.translations as LevelItem['translations'])
      : undefined;

    const orderIndex = typeof item.orderIndex === 'number' && Number.isFinite(item.orderIndex) ? item.orderIndex : index;
    const difficulty =
      item.difficulty === 'beginner' || item.difficulty === 'intermediate' || item.difficulty === 'advanced'
        ? item.difficulty
        : undefined;
    const videoUrl = typeof item.videoUrl === 'string' && item.videoUrl.trim() ? item.videoUrl.trim() : undefined;
    const imageUrl = typeof item.imageUrl === 'string' && item.imageUrl.trim() ? item.imageUrl.trim() : undefined;
    const isDraft = typeof item.isDraft === 'boolean' ? item.isDraft : undefined;

    const extra: Record<string, unknown> = {};
    if (difficulty) extra.difficulty = difficulty;
    if (videoUrl) extra.videoUrl = videoUrl;
    if (imageUrl) extra.imageUrl = imageUrl;
    if (typeof isDraft === 'boolean') extra.isDraft = isDraft;

    levels.push({
      kind,
      slug,
      levelIndex: orderIndex,
      orderIndex,
      title,
      description,
      ...(theory !== undefined ? { theory } : {}),
      ...(editorLanguage ? { editorLanguage } : {}),
      ...(starterCode !== undefined ? { starterCode } : {}),
      ...(quiz ? { quiz } : {}),
      exercise,
      ...(translations ? { translations } : {}),
      ...extra,
    } as Omit<LevelItem, 'id'>);

    if (kind === 'lesson' && quiz && quiz.length > 0) {
      warnings.push(`${prefix} ("${title}") includes embedded quiz questions. CodeHub will keep them compatible and display the quiz as a separate test entry after the lesson.`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    levels,
    courseMeta,
    format,
  };
}

export function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.json') ? filename : `${filename}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function buildCourseExport(course: CourseItem) {
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: 1,
    id: course.id,
    slug: course.slug,
    title: course.title,
    description: course.description,
    languageCode: course.languageCode,
    difficulty: course.difficulty,
    isActive: course.isActive,
    iconUrl: course.iconUrl ?? null,
    translations: course.translations ?? null,
    levels: [...(course.levels || [])]
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map(level => ({ ...level })),
  };
}

export const SAMPLE_IMPORT_JSON = [
  {
    kind: 'lesson',
    title: 'JavaScript Array Methods',
    slug: 'js-array-methods',
    description: 'Learn map, filter, and reduce with practical examples.',
    theory: '# JavaScript Array Methods\n\nArrays come with built-in methods to transform and filter data.\n\n```js\nconst nums = [1, 2, 3, 4];\nconst doubled = nums.map(n => n * 2);\nconsole.log(doubled); // [2, 4, 6, 8]\n```',
    editorLanguage: 'javascript',
    starterCode: 'const numbers = [1, 2, 3, 4, 5];\n// Filter even numbers and log them\n',
    exercise: {
      instructions: 'Display the filtered result inside an element with id="output".',
      checks: [
        { id: 'c1', label: 'Has output element', selector: '#output', type: 'element' },
      ],
    },
  },
  {
    kind: 'test',
    title: 'JavaScript Array Methods — Test',
    slug: 'js-array-methods-test',
    description: 'Check your understanding of map, filter, and reduce.',
    quiz: [
      {
        id: 'q1',
        question: 'Which method creates a new array by transforming every element?',
        options: ['map()', 'forEach()', 'push()', 'pop()'],
        correctIndex: 0,
        explanation: 'map() returns a new array containing the result of calling the callback on every element.',
      },
      {
        id: 'q2',
        question: 'Which method returns only elements that match a condition?',
        options: ['sort()', 'filter()', 'join()', 'slice()'],
        correctIndex: 1,
        explanation: 'filter() creates a shallow copy containing only elements that pass the test.',
      },
    ],
  },
];
