'use client';

import { useEffect, useRef, useState } from 'react';
import { useCourseStore, LevelItem, LessonTranslation, QuizQuestion, ExerciseCheck } from '@/store/courseStore';
import { useI18n } from '@/components/ui/providers';
import { LessonContent } from '@/components/lesson/LessonContent';
import { CourseIcon } from '@/components/courses/CourseIcon';
import { getSupabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { toModernUzbek } from '@/lib/utils';
import { downloadJsonFile } from '@/lib/admin/jsonSchema';

type TranslationLocale = 'ru' | 'en';

function hasValue(value: string | null | undefined): boolean {
  return typeof value === 'string' && Boolean(value.trim());
}

function needsTranslation(translated: string | undefined, source: string | undefined): boolean {
  return hasValue(source) && !hasValue(translated);
}

function levelTranslationIsMissing(level: LevelItem, locale: TranslationLocale): boolean {
  const translation = level.translations?.[locale];
  if (needsTranslation(translation?.title, level.title)) return true;
  if (needsTranslation(translation?.description, level.description)) return true;
  if (needsTranslation(translation?.theory, level.theory)) return true;
  if (needsTranslation(translation?.starterCode, level.starterCode)) return true;
  if (level.exercise) {
    if (needsTranslation(translation?.exercise?.instructions, level.exercise.instructions)) return true;
    if (level.exercise.checks.some(check => (
      needsTranslation(translation?.exercise?.checks?.[check.id]?.label, check.label)
      || needsTranslation(translation?.exercise?.checks?.[check.id]?.expected, check.expected)
    ))) return true;
  }
  if (level.quiz?.some(question => {
    const translatedQuestion = translation?.quiz?.[question.id];
    return needsTranslation(translatedQuestion?.question, question.question)
      || question.options.some((option, index) => needsTranslation(translatedQuestion?.options?.[index], option))
      || needsTranslation(translatedQuestion?.explanation, question.explanation);
  })) return true;
  return false;
}

function mergeMissingTranslation<T>(existing: T | undefined, translated: T): T {
  if (typeof translated === 'string') {
    return (hasValue(existing as string | undefined) ? existing : translated) as T;
  }
  if (Array.isArray(translated)) {
    const existingArray = Array.isArray(existing) ? existing : [];
    return Array.from({ length: Math.max(existingArray.length, translated.length) }, (_, index) => (
      index < translated.length
        ? mergeMissingTranslation(existingArray[index], translated[index])
        : existingArray[index]
    )) as T;
  }
  if (translated && typeof translated === 'object') {
    const existingObject = existing && typeof existing === 'object' && !Array.isArray(existing)
      ? existing as Record<string, unknown>
      : {};
    const translatedObject = translated as Record<string, unknown>;
    const keys = new Set([...Object.keys(existingObject), ...Object.keys(translatedObject)]);
    return Object.fromEntries(
      [...keys].map(key => [
        key,
        key in translatedObject
          ? mergeMissingTranslation(existingObject[key], translatedObject[key])
          : existingObject[key],
      ]),
    ) as T;
  }
  return (existing === undefined ? translated : existing) as T;
}

const labels = {
  en: { heading: 'Lessons and Modules', intro: 'Manage interactive lessons and practical modules for each course', add: 'Add lesson', choose: 'Choose a course:', lessons: 'lessons', edit: 'Edit', remove: 'Delete', none: 'No lessons in this course yet.', first: 'Add the first lesson', missingCourse: 'No course selected.', courseLessons: 'lessons', total: 'Total:', cancel: 'Cancel', save: 'Save', course: 'Course', title: 'Lesson title', description: 'Short description', theory: 'Lesson text', required: 'Lesson title is required', addTitle: 'Add lesson', editTitle: 'Edit lesson', help: 'Add the lesson content in Uzbek, then provide starter code for the playground.', editorLanguage: 'Playground language', starterCode: 'Starter code', uzbek: 'Uzbek', quiz: 'Test questions', addQuestion: 'Add question', question: 'Question', answer: 'Answer', correctAnswer: 'Correct answer', removeQuestion: 'Remove', incompleteQuestion: 'Add at least one test question and complete all four answer options.', questionLimit: 'Maximum 10 questions per test.', exercise: 'Coding exercise', instructions: 'Exercise instructions', addCheck: 'Add check', checkLabel: 'Requirement', checkLabelPlaceholder: 'Check description (Uzbek)', selector: 'CSS selector', selectorPlaceholder: 'Selector (e.g. h1)', checkType: 'Check type', expected: 'Expected value', expectedText: 'Expected text', property: 'CSS property', removeCheck: 'Remove check', invalidExercise: 'Complete the instructions and every check field.', preview: 'Lesson text preview', up: 'Move up', down: 'Move down', quizExplanation: 'Answer explanation (shown after submission)' },
  ru: { heading: 'Уроки и модули', intro: 'Управление интерактивными уроками и практическими модулями курса', add: 'Добавить урок', choose: 'Выберите курс:', lessons: 'уроков', edit: 'Изменить', remove: 'Удалить', none: 'В этом курсе пока нет уроков.', first: 'Добавить первый урок', missingCourse: 'Курс не выбран.', courseLessons: 'уроки', total: 'Всего:', cancel: 'Отмена', save: 'Сохранить', course: 'Курс', title: 'Название урока', description: 'Краткое описание', theory: 'Материал урока', required: 'Введите название урока', addTitle: 'Добавить урок', editTitle: 'Изменить урок', help: 'Добавьте материал урока на узбекском языке и начальный код для практики.', editorLanguage: 'Язык редактора', starterCode: 'Начальный код', uzbek: 'Узбекский', quiz: 'Вопросы теста', addQuestion: 'Добавить вопрос', question: 'Вопрос', answer: 'Ответ', correctAnswer: 'Правильный ответ', removeQuestion: 'Удалить', incompleteQuestion: 'Добавьте хотя бы один вопрос и заполните все четыре варианта ответа.', questionLimit: 'Максимум 10 вопросов в тесте.', exercise: 'Практическое задание', instructions: 'Инструкция', addCheck: 'Добавить проверку', checkLabel: 'Требование', checkLabelPlaceholder: 'Описание проверки (на узбекском)', selector: 'CSS-селектор', selectorPlaceholder: 'Селектор (например: h1)', checkType: 'Тип проверки', expected: 'Ожидаемое значение', expectedText: 'Ожидаемый текст', property: 'CSS-свойство', removeCheck: 'Удалить проверку', invalidExercise: 'Заполните инструкцию и все поля проверок.', preview: 'Предпросмотр текста урока', up: 'Вверх', down: 'Вниз', quizExplanation: 'Пояснение к ответу (после теста)' },
  uz: { heading: 'Darslar va modullar boshqaruvi', intro: 'Har bir kursdagi interaktiv darslar va amaliy modullarni boshqarish', add: 'Yangi dars qo‘shish', choose: 'Kursni tanlang:', lessons: 'ta dars', edit: 'Tahrirlash', remove: 'O‘chirish', none: 'Bu kursda hali darslar yo‘q.', first: 'Birinchi darsni qo‘shish', missingCourse: 'Kurs tanlanmagan.', courseLessons: 'darslari', total: 'Jami:', cancel: 'Bekor qilish', save: 'Saqlash', course: 'Kurs', title: 'Dars sarlavhasi', description: 'Qisqa tavsif', theory: 'Dars matni', required: 'Dars sarlavhasi majburiy', addTitle: 'Yangi dars qo‘shish', editTitle: 'Darsni tahrirlash', help: 'Dars matnini o‘zbek tilida kiriting va amaliyot uchun boshlang‘ich kodni qo‘shing.', editorLanguage: 'IDE dasturlash tili', starterCode: 'Boshlang‘ich kod', uzbek: 'O‘zbekcha', quiz: 'Test savollari', addQuestion: 'Savol qo‘shish', question: 'Savol', answer: 'Javob varianti', correctAnswer: 'To‘g‘ri javob', removeQuestion: 'O‘chirish', incompleteQuestion: 'Kamida bitta test savolini qo‘shib, to‘rtta javob variantini to‘ldiring.', questionLimit: 'Har bir testda eng ko‘pi 10 ta savol.', exercise: 'Kod mashqi', instructions: 'Vazifa yo‘riqnomasi', addCheck: 'Tekshiruv qo‘shish', checkLabel: 'Tekshiruv talabi', checkLabelPlaceholder: 'Tekshiruv tavsifi (O‘zbekcha)', selector: 'CSS selektor', selectorPlaceholder: 'Selektor (masalan: h1)', checkType: 'Tekshirish turi', expected: 'Kutilgan qiymat', expectedText: 'Kutilgan matn', property: 'CSS xususiyati', removeCheck: 'Tekshiruvni o‘chirish', invalidExercise: 'Mashq yo‘riqnomasi va barcha tekshiruv maydonlarini to‘ldiring.', preview: 'Dars matni ko‘rinishi', up: 'Yuqoriga', down: 'Pastga', quizExplanation: 'Javob izohi (testdan keyin ko‘rsatiladi)' },
} as const;

const translatedLessonFields = {
  uz: { section: 'Dars tarjimalari', title: 'Sarlavha', description: 'Qisqa tavsif', theory: 'Dars matni', hint: 'Bo‘sh maydonlar o‘zbekcha asosiy matnni ko‘rsatadi.' },
  ru: { section: 'Переводы урока', title: 'Название', description: 'Краткое описание', theory: 'Материал урока', hint: 'Пустые поля будут показывать основной текст на узбекском.' },
  en: { section: 'Lesson translations', title: 'Title', description: 'Short description', theory: 'Lesson content', hint: 'Empty fields fall back to the original Uzbek content.' },
} as const;

const lessonLocales = [
  { code: 'uz', label: 'O‘zbekcha' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
] as const;

const getEditorLanguage = (languageCode: string): NonNullable<LevelItem['editorLanguage']> => {
  const normalized = languageCode.toLowerCase();
  if (normalized === 'css') return 'css';
  if (normalized === 'javascript' || normalized === 'js') return 'javascript';
  if (normalized === 'python' || normalized === 'py') return 'python';
  return 'html';
};

function defaultExerciseCheckLabel(type: ExerciseCheck['type'], selector = '', expected = ''): string {
  const cleanSelector = selector.trim();
  const cleanExpected = expected.trim();
  if (type === 'element') {
    return cleanSelector
      ? `Sahifada <${cleanSelector}> elementi mavjud bo‘lsin`
      : 'Kerakli HTML element mavjud bo‘lsin';
  }
  if (type === 'text') {
    if (cleanSelector && cleanExpected) return `<${cleanSelector}> elementi ichida "${cleanExpected}" matni bo‘lsin`;
    return cleanSelector
      ? `<${cleanSelector}> elementi kutilgan matnni o‘z ichiga olsin`
      : 'Element kutilgan matnni o‘z ichiga olsin';
  }
  return 'CSS uslubi to‘g‘ri qo‘llangan bo‘lsin';
}

export default function AdminLessonsPage() {
  const { language, tr, formatText } = useI18n();
  const rawText = labels[language as keyof typeof labels] || labels.en;
  const text = language === 'uz'
    ? Object.fromEntries(Object.entries(rawText).map(([key, value]) => [key, formatText(value)])) as typeof labels.uz
    : rawText;
  const { courses, addLevel, updateLevel, updateCourse, deleteLevel, moveLevel } = useCourseStore();
  const currentUser = useAuthStore(state => state.currentUser);
  const createNotification = useNotificationStore(state => state.createNotification);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courses[0]?.id || '');
  const [modalOpen, setModalOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const [editingLevel, setEditingLevel] = useState<LevelItem | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  // Form states
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'lesson' | 'test'>('lesson');
  const [description, setDescription] = useState('');
  const [theory, setTheory] = useState('');
  const [translations, setTranslations] = useState<LevelItem['translations']>({});
  const [editorLanguage, setEditorLanguage] = useState<NonNullable<LevelItem['editorLanguage']>>('html');
  const [starterCode, setStarterCode] = useState('');
  const [lessonDifficulty, setLessonDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [videoUrl, setVideoUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isDraft, setIsDraft] = useState(false);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [exerciseInstructions, setExerciseInstructions] = useState('');
  const [exerciseChecks, setExerciseChecks] = useState<ExerciseCheck[]>([]);
  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [translatingLevelId, setTranslatingLevelId] = useState<string | null>(null);
  const [translationStatus, setTranslationStatus] = useState('');

  const currentCourse = courses.find((c) => c.id === selectedCourseId) || courses[0];

  const handleTranslateLesson = async (
    lesson: LevelItem,
    pairedTest: LevelItem | undefined,
    targets: TranslationLocale[],
  ) => {
    if (!currentCourse || targets.length === 0) return;
    setTranslatingLevelId(lesson.id);
    setTranslationStatus('');
    setNotice(null);
    const savedLocales: TranslationLocale[] = [];
    try {
      const { data: sessionData } = await getSupabase().auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error(tr('Qayta tizimga kiring.', 'Войдите снова.', 'Please sign in again.'));

      const sourceTranslation = lesson.translations?.uz;
      const fields: Record<string, unknown> = {
        lesson: {
          title: sourceTranslation?.title || lesson.title,
          description: sourceTranslation?.description || lesson.description,
          ...(lesson.theory || sourceTranslation?.theory
            ? { theory: sourceTranslation?.theory || lesson.theory }
            : {}),
          ...(lesson.starterCode !== undefined
            ? { starterCode: sourceTranslation?.starterCode || lesson.starterCode }
            : {}),
          ...(lesson.exercise ? {
            exercise: {
              instructions: sourceTranslation?.exercise?.instructions || lesson.exercise.instructions,
              checks: Object.fromEntries(lesson.exercise.checks.map(check => [
                check.id,
                {
                  label: sourceTranslation?.exercise?.checks?.[check.id]?.label || check.label,
                  ...(check.expected ? {
                    expected: sourceTranslation?.exercise?.checks?.[check.id]?.expected || check.expected,
                  } : {}),
                },
              ])),
            },
          } : {}),
          ...(lesson.quiz?.length ? {
            quiz: Object.fromEntries(lesson.quiz.map(question => {
              const translatedQuestion = sourceTranslation?.quiz?.[question.id];
              return [question.id, {
                question: translatedQuestion?.question || question.question,
                options: question.options.map((option, index) => (
                  translatedQuestion?.options?.[index] || option
                )),
                explanation: translatedQuestion?.explanation || question.explanation || '',
              }];
            })),
          } : {}),
        },
        ...(pairedTest ? {
          test: {
            title: pairedTest.translations?.uz?.title || pairedTest.title,
            description: pairedTest.translations?.uz?.description || pairedTest.description,
            ...(pairedTest.quiz?.length ? {
              quiz: Object.fromEntries(pairedTest.quiz.map(question => {
                const translatedQuestion = pairedTest.translations?.uz?.quiz?.[question.id];
                return [question.id, {
                  question: translatedQuestion?.question || question.question,
                  options: question.options.map((option, index) => (
                    translatedQuestion?.options?.[index] || option
                  )),
                  explanation: translatedQuestion?.explanation || question.explanation || '',
                }];
              })),
            } : {}),
          },
        } : {}),
      };

      const targetsNeedingCourse = targets.filter(locale => (
        needsTranslation(currentCourse.translations?.[locale]?.title, currentCourse.title)
        || needsTranslation(currentCourse.translations?.[locale]?.description, currentCourse.description)
      ));
      if (targetsNeedingCourse.length) {
        fields.course = {
          title: currentCourse.translations?.uz?.title || currentCourse.title,
          description: currentCourse.translations?.uz?.description || currentCourse.description,
        };
      }

      for (const locale of targets) {
        setTranslationStatus(`UZ -> ${locale.toUpperCase()}...`);
        const response = await fetch('/api/admin/ai/translate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            sourceLanguage: 'uz',
            targetLanguage: locale,
            provider: 'groq',
            allowFallback: true,
            fields,
          }),
        });
        const result = await response.json() as {
          translated?: {
            course?: { title?: string; description?: string };
            lesson?: LessonTranslation;
            test?: LessonTranslation;
          };
          error?: string;
        };
        if (!response.ok || !result.translated?.lesson || (pairedTest && !result.translated.test)) {
          throw new Error(result.error || `${locale.toUpperCase()} translation failed.`);
        }

        const latestCourse = useCourseStore.getState().courses.find(course => course.id === currentCourse.id);
        if (!latestCourse) throw new Error(tr('Kurs topilmadi.', 'Курс не найден.', 'Course could not be found.'));
        const updatedLevels = latestCourse.levels.map(level => {
          if (level.id !== lesson.id && level.id !== pairedTest?.id) return level;
          const translatedFields = level.id === lesson.id
            ? result.translated?.lesson
            : result.translated?.test;
          if (!translatedFields) return level;
          return {
            ...level,
            translations: {
              ...level.translations,
              [locale]: mergeMissingTranslation(
                level.translations?.[locale],
                translatedFields,
              ) as NonNullable<LevelItem['translations']>[TranslationLocale],
            },
          };
        });
        const nextCourseTranslations = { ...(latestCourse.translations || {}) };
        if (result.translated.course) {
          nextCourseTranslations[locale] = mergeMissingTranslation(
            latestCourse.translations?.[locale],
            result.translated.course,
          );
        }
        const saved = await updateCourse(currentCourse.id, {
          levels: updatedLevels,
          translations: nextCourseTranslations,
        });
        if (!saved.success) throw new Error(saved.message);
        savedLocales.push(locale);
      }

      setNotice({
        text: tr(
          `Tarjima saqlandi: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}.`,
          `Переводы сохранены: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}.`,
          `Translations saved: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}.`,
        ),
        type: 'success',
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Translation failed.';
      const partial = savedLocales.length
        ? tr(
            `Saqlangan tillar: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}. Qolgan tarjimada xato: `,
            `Уже сохранены языки: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}. Ошибка следующего перевода: `,
            `Already saved: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}. Remaining translation failed: `,
          )
        : '';
      setNotice({ text: `${partial}${detail}`, type: 'error' });
    } finally {
      setTranslatingLevelId(null);
      setTranslationStatus('');
    }
  };

  const applyExerciseTemplate = () => {
    const templates: Record<NonNullable<LevelItem['editorLanguage']>, {
      starterCode: string;
      instructions: string;
      check: Omit<ExerciseCheck, 'id'>;
    }> = {
      html: {
        starterCode: '<h1>Salom, dunyo!</h1>',
        instructions: 'Sahifada “Salom, dunyo!” matnli sarlavha yarating.',
        check: { label: '<h1> elementi ichida "Salom, dunyo!" matni bo‘lsin', selector: 'h1', type: 'text', expected: 'Salom, dunyo!' },
      },
      css: {
        starterCode: 'h1 {\n  color: red;\n}',
        instructions: 'Sarlavha rangini qizil rangga o‘zgartiring.',
        check: { label: 'CSS uslubi to‘g‘ri qo‘llangan bo‘lsin', selector: 'h1', type: 'style', property: 'color', expected: 'red' },
      },
      javascript: {
        starterCode: "function salomBer() {\n  return 'Salom, dunyo!';\n}\n\ndocument.getElementById('output').textContent = salomBer();",
        instructions: 'salomBer funksiyasini yozing va natijani sahifadagi #output elementiga chiqaring.',
        check: { label: '<#output> elementi ichida "Salom, dunyo!" matni bo‘lsin', selector: '#output', type: 'text', expected: 'Salom, dunyo!' },
      },
      python: {
        starterCode: 'print("Salom, dunyo!")',
        instructions: 'Salom, dunyo! matnini chiqaradigan Python kodini yozing.',
        check: { label: '<pre> elementi ichida "Salom, dunyo!" matni bo‘lsin', selector: 'pre', type: 'text', expected: 'Salom, dunyo!' },
      },
    };
    const template = templates[editorLanguage];
    setStarterCode(template.starterCode);
    setExerciseInstructions(template.instructions);
    setExerciseChecks([{ id: crypto.randomUUID(), ...template.check }]);
  };

  useEffect(() => {
    if (modalOpen) modalRef.current?.querySelector<HTMLElement>('input, textarea, select, button')?.focus();
  }, [modalOpen]);

  const openAddModal = () => {
    setActiveTab(0);
    setEditingLevel(null);
    setTitle('');
    setKind('lesson');
    setDescription('');
    setTheory('');
    setTranslations({});
    setEditorLanguage(getEditorLanguage(currentCourse?.languageCode || 'html'));
    setStarterCode('');
    setLessonDifficulty(currentCourse?.difficulty || 'beginner');
    setVideoUrl('');
    setImageUrl('');
    setIsDraft(false);
    setQuiz([]);
    setExerciseInstructions('');
    setExerciseChecks([]);
    setModalOpen(true);
  };

  const openEditModal = (lvl: LevelItem) => {
    setActiveTab(0);
    setEditingLevel(lvl);
    setTitle(lvl.title);
    setKind(lvl.kind || 'lesson');
    setDescription(lvl.description || '');
    setTheory(lvl.theory || '');
    setTranslations(lvl.translations || {});
    setEditorLanguage(lvl.editorLanguage || getEditorLanguage(currentCourse?.languageCode || 'html'));
    setStarterCode(lvl.starterCode || '');
    setLessonDifficulty(lvl.difficulty || currentCourse?.difficulty || 'beginner');
    setVideoUrl(lvl.videoUrl || '');
    setImageUrl(lvl.imageUrl || '');
    setIsDraft(Boolean(lvl.isDraft));
    setQuiz((lvl.quiz || []).map(question => ({
      ...question,
      id: question.id || crypto.randomUUID(),
      options: [...question.options],
    })));
    setExerciseInstructions(lvl.exercise?.instructions || '');
    setExerciseChecks((lvl.exercise?.checks || []).map(check => ({ ...check })));
    setModalOpen(true);
  };

  const addQuizQuestion = () => {
    setQuiz(current => [...current, {
      id: crypto.randomUUID(),
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      explanation: '',
    }]);
  };

  const updateQuizQuestion = (questionId: string, updates: Partial<QuizQuestion>) => {
    setQuiz(current => current.map(question => question.id === questionId ? { ...question, ...updates } : question));
  };

  const addExerciseCheck = () => setExerciseChecks(current => [...current, {
    id: crypto.randomUUID(), label: defaultExerciseCheckLabel('element'), selector: '', type: 'element',
  }]);
  const updateExerciseCheck = (checkId: string, updates: Partial<ExerciseCheck>) => {
    setExerciseChecks(current => current.map(check => {
      if (check.id !== checkId) return check;
      const labelIsDefault = check.label === defaultExerciseCheckLabel(check.type, check.selector, check.expected);
      const updated = { ...check, ...updates };
      return labelIsDefault
        ? { ...updated, label: defaultExerciseCheckLabel(updated.type, updated.selector, updated.expected) }
        : updated;
    }));
  };
  const updateLessonTranslation = (locale: 'uz' | 'ru' | 'en', field: 'title' | 'description' | 'theory', value: string) => {
    setTranslations(current => ({
      ...current,
      [locale]: { ...current?.[locale], [field]: value },
    }));
  };
  const updateExerciseTranslation = (locale: 'uz' | 'ru' | 'en', field: 'instructions', value: string) => {
    setTranslations(current => ({
      ...current,
      [locale]: {
        ...current?.[locale],
        exercise: { ...current?.[locale]?.exercise, [field]: value },
      },
    }));
  };
  const updateExerciseCheckTranslation = (locale: 'uz' | 'ru' | 'en', checkId: string, field: 'label' | 'expected', value: string) => {
    setTranslations(current => ({
      ...current,
      [locale]: {
        ...current?.[locale],
        exercise: {
          ...current?.[locale]?.exercise,
          checks: {
            ...current?.[locale]?.exercise?.checks,
            [checkId]: { ...current?.[locale]?.exercise?.checks?.[checkId], [field]: value },
          },
        },
      },
    }));
  };
  const updateQuizTranslation = (locale: 'uz' | 'ru' | 'en', questionId: string, field: 'question' | 'explanation', value: string) => {
    setTranslations(current => ({
      ...current,
      [locale]: {
        ...current?.[locale],
        quiz: {
          ...current?.[locale]?.quiz,
          [questionId]: { ...current?.[locale]?.quiz?.[questionId], [field]: value },
        },
      },
    }));
  };
  const updateQuizOptionTranslation = (locale: 'uz' | 'ru' | 'en', questionId: string, optionIndex: number, value: string) => {
    setTranslations(current => {
      const currentQuestion = current?.[locale]?.quiz?.[questionId];
      const options = [...(currentQuestion?.options || quiz.find(question => question.id === questionId)?.options || [])];
      options[optionIndex] = value;
      return {
        ...current,
        [locale]: {
          ...current?.[locale],
          quiz: {
            ...current?.[locale]?.quiz,
            [questionId]: { ...currentQuestion, options },
          },
        },
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let saveSucceeded = false;
    if (!title.trim()) {
      setNotice({ text: text.required, type: 'error' });
      return;
    }
    if (kind === 'test' && (quiz.length === 0 || quiz.length > 10 || quiz.some(question => !question.question.trim() || question.options.length !== 4 || question.options.some(option => !option.trim()) || !Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex > 3))) {
      setNotice({ text: text.incompleteQuestion, type: 'error' });
      return;
    }
    const invalidUrl = ['lesson-video-url', 'lesson-image-url']
      .map(id => document.getElementById(id))
      .find((element): element is HTMLInputElement => element instanceof HTMLInputElement && !element.checkValidity());
    if (kind === 'lesson' && invalidUrl) {
      setActiveTab(0);
      setNotice({ text: tr('Video yoki rasm URL manzili noto‘g‘ri.', 'Неверный URL видео или изображения.', 'The video or image URL is invalid.'), type: 'error' });
      return;
    }
    if ((exerciseInstructions.trim() || exerciseChecks.length) && (!exerciseInstructions.trim() || !exerciseChecks.length || exerciseChecks.some(check => !check.label.trim() || !check.selector.trim() || ((check.type === 'text' || check.type === 'style') && !check.expected?.trim()) || (check.type === 'style' && !check.property?.trim())))) {
      setNotice({ text: text.invalidExercise, type: 'error' });
      return;
    }
    const exercise = exerciseInstructions.trim() ? { instructions: exerciseInstructions.trim(), checks: exerciseChecks } : null;

    if (editingLevel) {
      const res = await updateLevel(currentCourse.id, editingLevel.id, {
        kind,
        title,
        description: kind === 'lesson' ? description : '',
        theory: kind === 'lesson' ? theory : '',
        editorLanguage: kind === 'lesson' ? editorLanguage : undefined,
        starterCode: kind === 'lesson' ? starterCode : undefined,
        difficulty: kind === 'lesson' ? lessonDifficulty : undefined,
        videoUrl: kind === 'lesson' ? (videoUrl.trim() || undefined) : undefined,
        imageUrl: kind === 'lesson' ? (imageUrl.trim() || undefined) : undefined,
        isDraft,
        quiz: kind === 'test' ? quiz : undefined,
        exercise: kind === 'lesson' ? exercise : null,
        translations: Object.keys(translations || {}).length > 0 ? translations : editingLevel.translations,
      });
      setNotice({ text: res.message, type: res.success ? 'success' : 'error' });
      saveSucceeded = res.success;
    } else {
      const res = await addLevel(currentCourse.id, {
        kind,
        title,
        description: kind === 'lesson' ? description : '',
        theory: kind === 'lesson' ? theory : '',
        editorLanguage: kind === 'lesson' ? editorLanguage : undefined,
        starterCode: kind === 'lesson' ? starterCode : undefined,
        difficulty: kind === 'lesson' ? lessonDifficulty : undefined,
        videoUrl: kind === 'lesson' ? (videoUrl.trim() || undefined) : undefined,
        imageUrl: kind === 'lesson' ? (imageUrl.trim() || undefined) : undefined,
        isDraft,
        quiz: kind === 'test' ? quiz : undefined,
        exercise: kind === 'lesson' ? exercise : null,
        levelIndex: currentCourse.levels?.length || 0,
        orderIndex: currentCourse.levels?.length || 0,
      });
      setNotice({ text: res.message, type: res.success ? 'success' : 'error' });
      saveSucceeded = res.success;
      if (res.success && kind === 'lesson' && currentUser) {
        try {
          await createNotification({
            category: 'lesson',
            title: tr(toModernUzbek(`Yangi dars: ${title.trim()}`), `Новый урок: ${title.trim()}`, `New lesson: ${title.trim()}`),
            body: tr(
              toModernUzbek(`${currentCourse.title} kursiga yangi dars qo‘shildi.${description.trim() ? ` ${description.trim()}` : ''}`),
              `В курс «${currentCourse.title}» добавлен новый урок.${description.trim() ? ` ${description.trim()}` : ''}`,
              `A new lesson was added to ${currentCourse.title}.${description.trim() ? ` ${description.trim()}` : ''}`,
            ),
            url: `/courses/${currentCourse.slug}`,
          }, currentUser.id);
        } catch (error) {
          const message = error instanceof Error ? error.message : tr('Bildirishnoma yuborilmadi.', 'Не удалось отправить уведомление.', 'Could not send the notification.');
          console.error('Yangi dars bildirishnomasi yuborilmadi.', error);
          setNotice({
            text: tr(
              `Dars saqlandi, lekin bildirishnoma yuborilmadi: ${message}`,
              `Урок сохранён, но уведомление не отправлено: ${message}`,
              `The lesson was saved, but its notification could not be sent: ${message}`,
            ),
            type: 'error',
          });
        }
      }
    }

    if (saveSucceeded) setModalOpen(false);
    setTimeout(() => setNotice(null), 3000);
  };

  const handleDelete = async (levelId: string, levelTitle: string) => {
    if (confirm(`"${levelTitle}" darsini o‘chirmoqchimisiz?`)) {
      const res = await deleteLevel(currentCourse.id, levelId);
      setNotice({ text: res.message, type: res.success ? 'success' : 'error' });
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const handleDuplicate = async (level: LevelItem) => {
    const { id: _id, slug: _slug, ...lesson } = level;
    const result = await addLevel(currentCourse.id, {
      ...lesson,
      title: `${level.title} — ${tr('nusxa', 'копия', 'copy')}`,
      orderIndex: currentCourse.levels.length,
      levelIndex: currentCourse.levels.length,
    });
    setNotice({ text: result.message, type: result.success ? 'success' : 'error' });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 break-words font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
            <span>📖</span> {text.heading}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {text.intro}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={openAddModal}
            disabled={!currentCourse}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-neon-blue/20 transition-all hover:opacity-95 disabled:opacity-40 sm:w-fit"
          >
            <span>+</span> {text.add}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border flex items-center justify-between animate-fade-in ${
            notice.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          <span>{notice.text}</span>
          <button onClick={() => setNotice(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Course Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/5">
        <span className="text-xs font-bold text-slate-400 mr-2 whitespace-nowrap">{text.choose}</span>
        {courses.map((course) => (
          <button
            key={course.id}
            onClick={() => setSelectedCourseId(course.id)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 border ${
              currentCourse?.id === course.id
                ? 'bg-neon-blue/20 border-neon-cyan/50 text-white shadow-md shadow-neon-blue/15'
                : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <span className="w-5 h-5 rounded bg-white/10 flex shrink-0 items-center justify-center overflow-hidden text-[10px] uppercase font-mono text-neon-cyan">
              <CourseIcon
                course={course}
                className="h-4 w-4 object-contain"
                fallbackClassName="text-[9px] font-mono uppercase text-neon-cyan"
              />
            </span>
            <span>{formatText(course.translations?.[language]?.title || course.title)}</span>
            <span className="text-[10px] opacity-60">({course.levels?.length || 0})</span>
          </button>
        ))}
      </div>

      {/* Current Course Info & Lessons List */}
      {currentCourse ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0a0f24] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="font-bold text-sm text-white">
                {formatText(currentCourse.translations?.[language]?.title || currentCourse.title)} {text.courseLessons}
              </h2>
              <p className="text-xs text-slate-400">{formatText(currentCourse.translations?.[language]?.description || currentCourse.description)}</p>
            </div>
            <span className="shrink-0 text-xs font-mono font-bold text-neon-cyan">
              {text.total} {currentCourse.levels?.length || 0} {text.lessons}
            </span>
          </div>

          <div className="space-y-2">
            {[...(currentCourse.levels || [])].sort((a, b) => a.orderIndex - b.orderIndex).map((level, idx, orderedLevels) => {
              const pairedTest = level.kind === 'test'
                ? undefined
                : orderedLevels.find(candidate => (
                    candidate.kind === 'test'
                    && candidate.orderIndex === level.orderIndex + 1
                    && candidate.title === `${level.title} — Test`
                  ));
              const missingLocales = (['ru', 'en'] as const).filter(locale => (
                levelTranslationIsMissing(level, locale)
                || Boolean(pairedTest && levelTranslationIsMissing(pairedTest, locale))
                || needsTranslation(currentCourse.translations?.[locale]?.title, currentCourse.title)
                || needsTranslation(currentCourse.translations?.[locale]?.description, currentCourse.description)
              ));
              return (
              <div
                key={level.id}
                className="p-4 rounded-xl border border-white/10 bg-[#0a0f24]/70 hover:border-white/20 transition-all flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-mono font-bold text-xs text-slate-300">
                    {idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-xs sm:text-sm text-white truncate">
                        {formatText(level.translations?.[language]?.title || level.title)}
                      </h3>
                      <span className="shrink-0 rounded-full bg-neon-cyan/10 px-2 py-0.5 text-[9px] uppercase text-neon-cyan">{level.kind === 'test' ? tr('Test', 'Тест', 'Test') : tr('Dars', 'Урок', 'Lesson')}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {formatText(level.translations?.[language]?.description || level.description)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {level.kind !== 'test' && missingLocales.length > 0 && (
                    <button
                      type="button"
                      disabled={translatingLevelId !== null}
                      onClick={() => void handleTranslateLesson(level, pairedTest, missingLocales)}
                      className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/20 disabled:opacity-50"
                    >
                      {translatingLevelId === level.id
                        ? (translationStatus || tr('Tarjima...', 'Перевод...', 'Translating...'))
                        : tr('RU/EN ga tarjima qilish', 'Перевести на RU/EN', 'Translate to RU/EN')}
                    </button>
                  )}
                  <button type="button" aria-label={`${text.up}: ${formatText(level.title)}`} disabled={idx === 0} onClick={async () => {
                    const result = await moveLevel(currentCourse.id, level.id, -1);
                    if (!result.success) setNotice({ text: result.message, type: 'error' });
                  }} className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-slate-300 disabled:opacity-30">↑</button>
                  <button type="button" aria-label={`${text.down}: ${formatText(level.title)}`} disabled={idx === orderedLevels.length - 1} onClick={async () => {
                    const result = await moveLevel(currentCourse.id, level.id, 1);
                    if (!result.success) setNotice({ text: result.message, type: 'error' });
                  }} className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-slate-300 disabled:opacity-30">↓</button>
                  <button
                    onClick={() => openEditModal(level)}
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-medium border border-white/10 transition-colors"
                  >
                    ✏️ {text.edit}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadJsonFile(`lesson-${level.slug || level.id}.json`, level)}
                    className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-500/20"
                  >
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(level)}
                    aria-label={`${tr('Darsdan nusxa olish', 'Дублировать урок', 'Duplicate lesson')}: ${formatText(level.title)}`}
                    className="rounded-lg border border-neon-cyan/20 bg-neon-cyan/5 px-2.5 py-1.5 text-xs font-medium text-neon-cyan transition-colors hover:bg-neon-cyan/10"
                  >
                    {tr('Nusxalash', 'Дублировать', 'Duplicate')}
                  </button>
                  <button
                    onClick={() => handleDelete(level.id, formatText(level.title))}
                    className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-medium border border-red-500/20 transition-colors"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              );
            })}

            {(currentCourse.levels || []).length === 0 && (
              <div className="p-8 text-center rounded-xl border border-white/10 bg-[#0a0f24]/50">
                <p className="text-sm text-slate-400 mb-3">{text.none}</p>
                <button
                  onClick={openAddModal}
                  className="px-4 py-2 rounded-xl bg-neon-blue/20 text-neon-cyan border border-neon-cyan/40 text-xs font-bold"
                >
                  + {text.first}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="text-slate-400 text-sm">{text.missingCourse}</p>
      )}

      {/* Modal */}
      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="lesson-modal-title" ref={modalRef} className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm animate-fade-in sm:items-center" onKeyDown={event => {
          if (event.key === 'Escape') {
            setModalOpen(false);
            return;
          }
          if (event.key !== 'Tab') return;
          const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])')).filter(element => element.offsetParent !== null);
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}>
          <div className="my-auto flex max-h-[calc(100dvh-1rem)] w-full max-w-5xl flex-col overflow-hidden overscroll-contain rounded-2xl border border-white/15 bg-[#0d132b] shadow-2xl sm:max-h-[calc(100dvh-2rem)]">
            <div className="sticky top-0 z-10 shrink-0 border-b border-white/10 bg-[#0d132b] px-4 pt-4 sm:px-6 sm:pt-6">
              <div className="flex items-center justify-between pb-4">
              <h2 id="lesson-modal-title" className="font-bold text-base text-white">
                {editingLevel ? text.editTitle : kind === 'test' ? tr('Test qo‘shish', 'Добавить тест', 'Add test') : text.addTitle}
              </h2>
              <button type="button" aria-label={text.cancel} onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

              <div role="tablist" aria-label={tr('Dars bo‘limlari', 'Разделы урока', 'Lesson sections')} className="flex gap-2 overflow-x-auto">
                {[
                  tr('Asosiy', 'Основное', 'Basics'),
                  tr('Dars matni', 'Материал урока', 'Lesson text'),
                  tr('Kod mashqi', 'Практическое задание', 'Coding exercise'),
                ].map((tab, index) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    id={`lesson-tab-${index}`}
                    aria-selected={activeTab === index}
                    aria-controls={`lesson-panel-${index}`}
                    onClick={() => setActiveTab(index)}
                    className={`shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${activeTab === index ? 'border-neon-cyan text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              {notice?.type === 'error' && (
                <div role="alert" className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-200">
                  <span>{notice.text}</span>
                  <button type="button" aria-label={text.cancel} onClick={() => setNotice(null)} className="shrink-0 text-red-200/70 hover:text-white">✕</button>
                </div>
              )}
            </div>

            <form aria-labelledby="lesson-modal-title" onSubmit={handleSave} noValidate className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
              <div className="space-y-4 text-xs">
              <div id="lesson-panel-0" role="tabpanel" aria-labelledby="lesson-tab-0" hidden={activeTab !== 0} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-slate-300 mb-1 font-medium">{text.course}</label>
                <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white font-bold">
                  {formatText(currentCourse.translations?.[language]?.title || currentCourse.title)}
                </div>
              </div>

              <div>
                <label htmlFor="lesson-kind" className="mb-1 block font-medium text-slate-300">{tr('Tarkib turi', 'Тип материала', 'Content type')}</label>
                <select id="lesson-kind" value={kind} onChange={event => setKind(event.target.value as 'lesson' | 'test')} className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none">
                  <option value="lesson">{tr('Oddiy dars', 'Обычный урок', 'Lesson')}</option>
                  <option value="test">{tr('Alohida test', 'Отдельный тест', 'Standalone test')}</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-300 mb-1 font-medium">{kind === 'test' ? tr('Test sarlavhasi', 'Название теста', 'Test title') : text.title} ({text.uzbek}) *</label>
                <input
                  type="text"
                  required
                  placeholder=""
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060914] border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-neon-cyan"
                />
              </div>
              </div>

              {kind === 'lesson' && <div className="mt-4">
              <div>
                <label className="block text-slate-300 mb-1 font-medium">{text.description} ({text.uzbek})</label>
                <textarea
                  rows={3}
                  placeholder="Dars haqida qisqacha..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060914] border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-neon-cyan resize-none"
                />
              </div>
              </div>}
              </div>

              {kind === 'lesson' && <div id="lesson-panel-1" role="tabpanel" aria-labelledby="lesson-tab-1" hidden={activeTab !== 1} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label htmlFor="lesson-theory" className="mb-1 block font-medium text-slate-300">{text.theory} ({text.uzbek})</label>
                <textarea
                  id="lesson-theory"
                  rows={8}
                  placeholder="Dars mavzusi, tushuntirish va misollar..."
                  value={theory}
                  onChange={event => setTheory(event.target.value)}
                  className="w-full resize-y rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white placeholder-slate-600 focus:border-neon-cyan focus:outline-none"
                />
                <p className="mt-2 text-[10px] text-slate-500">Format: # sarlavha, - ro‘yxat, **qalin**, `kod`</p>
              </div>
              <div className="min-h-64 rounded-xl border border-white/10 bg-black/15 p-4">
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{text.preview}</p>
                <LessonContent content={theory || 'Dars matni shu yerda ko‘rinadi.'} />
              </div>
              </div>}
              {kind === 'test' && <div id="lesson-panel-1" role="tabpanel" aria-labelledby="lesson-tab-1" hidden={activeTab !== 1} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-slate-400">
                {tr('Alohida test uchun dars matni kerak emas. Test savollarini “Kod mashqi” bo‘limida kiriting.', 'Для отдельного теста материал урока не нужен. Добавьте вопросы во вкладке «Практическое задание».', 'Standalone tests do not need lesson text. Add test questions in the Coding exercise tab.')}
              </div>}

              {false && <details className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <summary className="cursor-pointer text-xs font-semibold text-slate-200">{translatedLessonFields[language as keyof typeof translatedLessonFields]?.section || translatedLessonFields.en.section}</summary>
                <p className="mt-2 text-[10px] leading-5 text-slate-400">{translatedLessonFields[language as keyof typeof translatedLessonFields]?.hint || translatedLessonFields.en.hint}</p>
                {lessonLocales.map(locale => (
                  <fieldset key={locale.code} className="mt-3 space-y-2 border-t border-white/10 pt-3">
                    <legend className="px-1 text-[11px] font-semibold text-neon-cyan">{locale.label}</legend>
                    <input
                      type="text"
                      value={translations?.[locale.code]?.title || ''}
                      onChange={event => updateLessonTranslation(locale.code, 'title', event.target.value)}
                      placeholder={translatedLessonFields[language as keyof typeof translatedLessonFields]?.title || translatedLessonFields.en.title}
                      aria-label={`${locale.label} — ${translatedLessonFields.en.title}`}
                      className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-neon-cyan focus:outline-none"
                    />
                    <input
                      type="text"
                      value={translations?.[locale.code]?.description || ''}
                      onChange={event => updateLessonTranslation(locale.code, 'description', event.target.value)}
                      placeholder={translatedLessonFields[language as keyof typeof translatedLessonFields]?.description || translatedLessonFields.en.description}
                      aria-label={`${locale.label} — ${translatedLessonFields.en.description}`}
                      className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-neon-cyan focus:outline-none"
                    />
                    <textarea
                      rows={5}
                      value={translations?.[locale.code]?.theory || ''}
                      onChange={event => updateLessonTranslation(locale.code, 'theory', event.target.value)}
                      placeholder={translatedLessonFields[language as keyof typeof translatedLessonFields]?.theory || translatedLessonFields.en.theory}
                      aria-label={`${locale.label} — ${translatedLessonFields.en.theory}`}
                      className="w-full resize-y rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-neon-cyan focus:outline-none"
                    />
                    {exerciseInstructions.trim() && <div className="space-y-2 border-t border-white/10 pt-3">
                      <p className="font-semibold text-slate-300">{text.exercise}</p>
                      <textarea
                        rows={3}
                        value={translations?.[locale.code]?.exercise?.instructions || ''}
                        onChange={event => updateExerciseTranslation(locale.code, 'instructions', event.target.value)}
                        placeholder={text.instructions}
                        aria-label={`${locale.label} — ${text.instructions}`}
                        className="w-full resize-y rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white focus:border-neon-cyan focus:outline-none"
                      />
                      {exerciseChecks.map((check, index) => (
                        <div key={check.id} className="grid gap-2 sm:grid-cols-2">
                          <input
                            value={translations?.[locale.code]?.exercise?.checks?.[check.id]?.label || ''}
                            onChange={event => updateExerciseCheckTranslation(locale.code, check.id, 'label', event.target.value)}
                            placeholder={`${text.checkLabel} ${index + 1}`}
                            aria-label={`${locale.label} — ${text.checkLabel} ${index + 1}`}
                            className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white focus:border-neon-cyan focus:outline-none"
                          />
                          {check.type === 'text' && <input
                            value={translations?.[locale.code]?.exercise?.checks?.[check.id]?.expected || ''}
                            onChange={event => updateExerciseCheckTranslation(locale.code, check.id, 'expected', event.target.value)}
                            placeholder={text.expected}
                            aria-label={`${locale.label} — ${text.expected} ${index + 1}`}
                            className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white focus:border-neon-cyan focus:outline-none"
                          />}
                        </div>
                      ))}
                    </div>}
                    {quiz.length > 0 && <div className="space-y-3 border-t border-white/10 pt-3">
                      <p className="font-semibold text-slate-300">{text.quiz}</p>
                      {quiz.map((question, questionIndex) => (
                        <fieldset key={question.id} className="space-y-2 rounded-lg border border-white/10 p-2">
                          <legend className="px-1 text-[10px] text-slate-400">{text.question} {questionIndex + 1}</legend>
                          <textarea
                            rows={2}
                            value={translations?.[locale.code]?.quiz?.[question.id]?.question || ''}
                            onChange={event => updateQuizTranslation(locale.code, question.id, 'question', event.target.value)}
                            placeholder={text.question}
                            aria-label={`${locale.label} — ${text.question} ${questionIndex + 1}`}
                            className="w-full resize-y rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white focus:border-neon-cyan focus:outline-none"
                          />
                          <div className="grid gap-2 sm:grid-cols-2">
                            {question.options.map((_, optionIndex) => (
                              <input
                                key={`${question.id}-translation-${optionIndex}`}
                                value={translations?.[locale.code]?.quiz?.[question.id]?.options?.[optionIndex] || ''}
                                onChange={event => updateQuizOptionTranslation(locale.code, question.id, optionIndex, event.target.value)}
                                placeholder={`${text.answer} ${optionIndex + 1}`}
                                aria-label={`${locale.label} — ${text.answer} ${optionIndex + 1}`}
                                className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white focus:border-neon-cyan focus:outline-none"
                              />
                            ))}
                          </div>
                          <textarea
                            rows={2}
                            value={translations?.[locale.code]?.quiz?.[question.id]?.explanation || ''}
                            onChange={event => updateQuizTranslation(locale.code, question.id, 'explanation', event.target.value)}
                            placeholder={text.quizExplanation}
                            aria-label={`${locale.label} — ${text.quizExplanation}`}
                            className="w-full resize-y rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-xs text-white focus:border-neon-cyan focus:outline-none"
                          />
                        </fieldset>
                      ))}
                    </div>}
                  </fieldset>
                ))}
              </details>}

              {kind === 'lesson' && <>
              <div hidden={activeTab !== 0} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="lesson-difficulty" className="mb-1 block font-medium text-slate-300">{tr('Qiyinlik darajasi', 'Сложность', 'Difficulty')}</label>
                  <select
                    id="lesson-difficulty"
                    value={lessonDifficulty}
                    onChange={event => setLessonDifficulty(event.target.value as 'beginner' | 'intermediate' | 'advanced')}
                    className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none"
                  >
                    <option value="beginner">{tr('Boshlang‘ich', 'Начальный', 'Beginner')}</option>
                    <option value="intermediate">{tr('O‘rta', 'Средний', 'Intermediate')}</option>
                    <option value="advanced">{tr('Yuqori', 'Продвинутый', 'Advanced')}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="lesson-status" className="mb-1 block font-medium text-slate-300">{tr('Holati', 'Статус', 'Status')}</label>
                  <select
                    id="lesson-status"
                    value={isDraft ? 'draft' : 'published'}
                    onChange={event => setIsDraft(event.target.value === 'draft')}
                    className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none"
                  >
                    <option value="published">{tr('Chop etilgan', 'Опубликован', 'Published')}</option>
                    <option value="draft">{tr('Qoralama', 'Черновик', 'Draft')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="lesson-video-url" className="mb-1 block font-medium text-slate-300">{tr('Video URL (ixtiyoriy)', 'URL видео (необязательно)', 'Video URL (optional)')}</label>
                  <input
                    id="lesson-video-url"
                    type="url"
                    placeholder="https://youtube.com/..."
                    value={videoUrl}
                    onChange={event => setVideoUrl(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white placeholder-slate-600 focus:border-neon-cyan focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="lesson-image-url" className="mb-1 block font-medium text-slate-300">{tr('Rasm URL (ixtiyoriy)', 'URL изображения (необязательно)', 'Image URL (optional)')}</label>
                  <input
                    id="lesson-image-url"
                    type="url"
                    placeholder="https://..."
                    value={imageUrl}
                    onChange={event => setImageUrl(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white placeholder-slate-600 focus:border-neon-cyan focus:outline-none"
                  />
                </div>
              </div>

              </div>
              <div id="lesson-panel-2" role="tabpanel" aria-labelledby="lesson-tab-2" hidden={activeTab !== 2} className="space-y-4">
              <div>
                <label htmlFor="lesson-editor-language" className="mb-1 block font-medium text-slate-300">{text.editorLanguage}</label>
                <select
                  id="lesson-editor-language"
                  value={editorLanguage}
                  onChange={event => setEditorLanguage(event.target.value as NonNullable<LevelItem['editorLanguage']>)}
                  className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none"
                >
                  <option value="html">HTML</option>
                  <option value="css">CSS</option>
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                </select>
              </div>

              <div>
                <label htmlFor="lesson-starter-code" className="mb-1 block font-medium text-slate-300">{text.starterCode}</label>
                <textarea
                  id="lesson-starter-code"
                  rows={6}
                  spellCheck={false}
                  placeholder="<h1>Salom, dunyo!</h1>"
                  value={starterCode}
                  onChange={event => setStarterCode(event.target.value)}
                  className="w-full resize-y rounded-xl border border-white/10 bg-[#060914] px-3 py-2 font-mono text-white placeholder-slate-600 focus:border-neon-cyan focus:outline-none"
                />
              </div>

              <section className="space-y-3 rounded-xl border border-white/10 p-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-white">{text.exercise}</h3>
                    <button type="button" onClick={applyExerciseTemplate} className="rounded-lg border border-neon-cyan/30 bg-neon-cyan/10 px-3 py-2 text-[11px] font-semibold text-neon-cyan transition-colors hover:bg-neon-cyan/20">
                      {tr('Shablon qo‘llash', 'Применить шаблон', 'Apply template')}
                    </button>
                  </div>
                  <p className="mt-1 text-[10px] leading-4 text-slate-400">
                    {tr(
                      'Muhim: Rang yoki CSS uslubini tekshirish uchun "CSS qiymati" turini tanlang (masalan: selector = p, property = color, kutilgan = red — oxirida ";" yozmang). "Matn ichida bor" faqat element ichidagi matnni tekshiradi.',
                      'Важно: для проверки цвета или CSS выбирайте тип «CSS-свойство» (например: selector = p, property = color, expected = red — без ";"). «Текст внутри» проверяет только текст элемента.',
                      'Tip: Use "CSS style" to verify colors/layout (e.g. selector = p, property = color, expected = red — without ";"). Use "Text contains" only for visible text.',
                    )}
                  </p>
                </div>
                <label className="block text-slate-300">
                  {text.instructions}
                  <textarea rows={3} value={exerciseInstructions} onChange={event => setExerciseInstructions(event.target.value)} className="mt-1 w-full resize-y rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none" />
                </label>
                {exerciseChecks.map((check, index) => <fieldset key={check.id} className="space-y-2 rounded-lg border border-white/10 p-3">
                  <legend className="px-1 text-[10px] text-slate-400">{text.checkLabel} {index + 1}</legend>
                  <input aria-label={text.checkLabel} value={check.label} onChange={event => updateExerciseCheck(check.id, { label: event.target.value })} placeholder={text.checkLabelPlaceholder} className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none" />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input aria-label={text.selector} value={check.selector} onChange={event => updateExerciseCheck(check.id, { selector: event.target.value })} placeholder={text.selectorPlaceholder} className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none" />
                    <select aria-label={text.checkType} value={check.type} onChange={event => updateExerciseCheck(check.id, { type: event.target.value as ExerciseCheck['type'] })} className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none">
                      <option value="element">Element mavjud</option><option value="text">Matn ichida bor</option><option value="style">CSS qiymati</option>
                    </select>
                  </div>
                  {(check.type === 'text' || check.type === 'style') && <div className="grid gap-2 sm:grid-cols-2">
                    {check.type === 'style' && <input aria-label={text.property} value={check.property || ''} onChange={event => updateExerciseCheck(check.id, { property: event.target.value })} placeholder={text.property + ' (color)'} className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none" />}
                    <input aria-label={text.expected} value={check.expected || ''} onChange={event => updateExerciseCheck(check.id, { expected: event.target.value })} placeholder={check.type === 'text' ? text.expectedText : text.expected} className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none" />
                  </div>}
                  <button type="button" onClick={() => setExerciseChecks(current => current.filter(item => item.id !== check.id))} className="text-[10px] text-rose-300">{text.removeCheck}</button>
                </fieldset>)}
                <button type="button" onClick={addExerciseCheck} className="rounded-lg border border-neon-cyan/30 px-3 py-2 text-xs font-semibold text-neon-cyan">+ {text.addCheck}</button>
              </section>
              </div>
              </>}

              {kind === 'test' && <div id="lesson-panel-2" role="tabpanel" aria-labelledby="lesson-tab-2" hidden={activeTab !== 2}>
              <section className="space-y-3 rounded-xl border border-white/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-white">{text.quiz}</h3>
                    <p className="mt-1 text-[10px] text-slate-400">Har bir savol uchun 4 ta variant va 1 ta to‘g‘ri javob belgilang.</p>
                  </div>
                  <button type="button" onClick={addQuizQuestion} disabled={quiz.length >= 10} className="rounded-lg border border-neon-cyan/30 bg-neon-cyan/10 px-3 py-2 text-xs font-semibold text-neon-cyan disabled:cursor-not-allowed disabled:opacity-50">
                    + {text.addQuestion}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500">{text.questionLimit}</p>

                {quiz.map((question, questionIndex) => (
                  <fieldset key={question.id} className="space-y-3 rounded-xl border border-white/10 bg-black/10 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <legend className="text-xs font-semibold text-slate-200">{text.question} {questionIndex + 1}</legend>
                      <button
                        type="button"
                        onClick={() => setQuiz(current => current.filter(item => item.id !== question.id))}
                        className="rounded-md px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-400/10"
                      >
                        {text.removeQuestion}
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      required
                      aria-label={`${text.question} ${questionIndex + 1}`}
                      placeholder={`${text.question}...`}
                      value={question.question}
                      onChange={event => updateQuizQuestion(question.id, { question: event.target.value })}
                      className="w-full resize-y rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white placeholder-slate-600 focus:border-neon-cyan focus:outline-none"
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      {question.options.map((option, optionIndex) => (
                        <input
                          key={`${question.id}-option-${optionIndex}`}
                          type="text"
                          required
                          aria-label={`${text.answer} ${optionIndex + 1}`}
                          placeholder={`${text.answer} ${optionIndex + 1}`}
                          value={option}
                          onChange={event => {
                            const options = [...question.options];
                            options[optionIndex] = event.target.value;
                            updateQuizQuestion(question.id, { options });
                          }}
                          className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white placeholder-slate-600 focus:border-neon-cyan focus:outline-none"
                        />
                      ))}
                    </div>
                    <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                      {text.correctAnswer}
                      <select
                        value={question.correctIndex}
                        onChange={event => updateQuizQuestion(question.id, { correctIndex: Number(event.target.value) })}
                        className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none"
                      >
                        {question.options.map((option, optionIndex) => (
                          <option key={optionIndex} value={optionIndex}>{option.trim() || `${text.answer} ${optionIndex + 1}`}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-[11px] text-slate-400">
                      {text.quizExplanation}
                      <textarea
                        rows={2}
                        value={question.explanation || ''}
                        onChange={event => updateQuizQuestion(question.id, { explanation: event.target.value })}
                        maxLength={1000}
                        placeholder={text.quizExplanation}
                        className="mt-1 w-full resize-y rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white placeholder-slate-600 focus:border-neon-cyan focus:outline-none"
                      />
                    </label>
                  </fieldset>
                ))}
              </section>
              </div>}

              <div hidden={activeTab !== 2}>
                <p className="text-[10px] leading-4 text-slate-400">{kind === 'test' ? tr('Test savollari kurs tartibidagi bitta alohida bo‘lim hisoblanadi.', 'Тест — отдельный материал в последовательности курса.', 'The test is a standalone item in the course sequence.') : text.help}</p>
              </div>
              </div>
              </div>
              <footer className="sticky bottom-0 z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0d132b] px-4 py-3 sm:px-6">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-slate-300 transition-colors hover:border-white/20">
                  {text.cancel}
                </button>
                <div className="ml-auto flex gap-2">
                  <button type="button" disabled={activeTab === 0} onClick={() => setActiveTab(tab => Math.max(0, tab - 1))} className="rounded-xl border border-white/10 px-4 py-2 text-slate-300 transition-colors hover:border-white/20 disabled:cursor-not-allowed disabled:opacity-40">
                    {tr('Oldingi', 'Назад', 'Previous')}
                  </button>
                  {activeTab < 2 && <button type="button" onClick={() => setActiveTab(tab => Math.min(2, tab + 1))} className="rounded-xl border border-neon-cyan/30 bg-neon-cyan/10 px-4 py-2 font-semibold text-neon-cyan transition-colors hover:bg-neon-cyan/20">
                    {tr('Keyingi', 'Далее', 'Next')}
                  </button>}
                  <button type="submit" className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-4 py-2 font-bold text-white shadow-md shadow-neon-blue/20">
                    {text.save}
                  </button>
                </div>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
