'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/components/ui/providers';
import { useCourseStore, LevelItem, LessonTranslation } from '@/store/courseStore';
import { getSupabase } from '@/lib/supabase';
import { LessonContent } from '@/components/lesson/LessonContent';
import {
  formatLessonMarkdown,
  FREE_GROQ_MODELS,
  FREE_OPENROUTER_MODELS,
  GeneratedLesson,
} from '@/lib/admin/generatedLessonSchema';
import { IconSparkles } from '@/lib/admin/icons';

type AiProvider = 'groq' | 'openrouter';

interface ProviderStatus {
  provider: AiProvider;
  configured: boolean;
  defaultModel: string;
}

const PREFS_KEY = 'codehub-admin-ai-prefs';
const FALLBACK_PROGRAMMING_LANGUAGES = ['HTML', 'CSS', 'JavaScript', 'Python'];

export default function AdminAiGeneratorPage() {
  const { tr, formatText } = useI18n();
  const { courses, addLevels, updateCourse } = useCourseStore();
  const programmingLanguages = courses.length > 0
    ? [...new Set(courses.map(course => course.title.trim()).filter(Boolean))]
    : FALLBACK_PROGRAMMING_LANGUAGES;

  // Provider statuses (fetched from server, never exposes keys)
  const [providerStatuses, setProviderStatuses] = useState<ProviderStatus[]>([]);

  // Form state
  const [programmingLanguage, setProgrammingLanguage] = useState('JavaScript');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [contentLanguage, setContentLanguage] = useState<'uz' | 'ru' | 'en'>('uz');
  const [targetCourseId, setTargetCourseId] = useState('');
  const [lessonOrder, setLessonOrder] = useState<number>(1);
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15>(5);
  const [provider, setProvider] = useState<AiProvider>('groq');
  const [model, setModel] = useState<string>('');
  const [allowFallback, setAllowFallback] = useState<boolean>(true);
  const [maxTokens, setMaxTokens] = useState<number>(8192);
  const [temperature, setTemperature] = useState<number>(0.4);

  // Workflow state
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [usedInfo, setUsedInfo] = useState<{ provider: string; model: string } | null>(null);
  const [lesson, setLesson] = useState<GeneratedLesson | null>(null);
  const [approved, setApproved] = useState(false);
  const [autoTranslateAll, setAutoTranslateAll] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'examples' | 'practice' | 'quiz' | 'preview'>('overview');
  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const selectedCourse = courses.find(c => c.id === targetCourseId) || courses[0] || null;

  useEffect(() => {
    const availableLanguages = courses.length > 0
      ? [...new Set(courses.map(course => course.title.trim()).filter(Boolean))]
      : FALLBACK_PROGRAMMING_LANGUAGES;
    if (availableLanguages.length > 0 && !availableLanguages.includes(programmingLanguage)) {
      setProgrammingLanguage(availableLanguages[0]);
    }
  }, [courses, programmingLanguage]);

  useEffect(() => {
    if (selectedCourse) {
      setLessonOrder(selectedCourse.levels.length + 1);
    }
  }, [selectedCourse?.id, selectedCourse?.levels.length]);

  // Load saved non-secret preferences
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(PREFS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<{
          primaryProvider: AiProvider;
          groqModel: string;
          openrouterModel: string;
          allowFallback: boolean;
          maxTokens: number;
          temperature: number;
        }>;
        if (parsed.primaryProvider === 'groq' || parsed.primaryProvider === 'openrouter') {
          setProvider(parsed.primaryProvider);
          setModel(parsed.primaryProvider === 'groq' ? parsed.groqModel || '' : parsed.openrouterModel || '');
        }
        if (typeof parsed.allowFallback === 'boolean') setAllowFallback(parsed.allowFallback);
        if (typeof parsed.maxTokens === 'number') setMaxTokens(parsed.maxTokens);
        if (typeof parsed.temperature === 'number') setTemperature(parsed.temperature);
      }
    } catch {
      // ignore corrupted preferences
    }

    void (async () => {
      try {
        const { data } = await getSupabase().auth.getSession();
        const token = data.session?.access_token;
        if (!token) return;
        const res = await fetch('/api/admin/ai/status', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const json = await res.json() as { providers?: ProviderStatus[] };
        if (Array.isArray(json.providers)) setProviderStatuses(json.providers);
      } catch {
        // ignore status check error
      }
    })();
  }, []);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!topic.trim()) {
      setNotice({ text: tr('Dars mavzusini kiriting.', 'Введите тему урока.', 'Please enter a lesson topic.'), type: 'error' });
      return;
    }

    setGenerating(true);
    setApproved(false);
    setNotice(null);

    try {
      const { data: sessionData } = await getSupabase().auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error(tr('Qayta tizimga kiring.', 'Войдите снова.', 'Please sign in again.'));

      const response = await fetch('/api/admin/ai/generate-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          programmingLanguage,
          topic: topic.trim(),
          difficulty,
          contentLanguage,
          questionCount,
          provider,
          model: model.trim() || undefined,
          allowFallback,
          maxTokens,
          temperature,
        }),
      });

      const result = await response.json() as {
        provider?: string;
        model?: string;
        lesson?: GeneratedLesson;
        error?: string;
      };

      if (!response.ok || !result.lesson) {
        throw new Error(result.error || tr('AI dars yarata olmadi.', 'Не удалось сгенерировать урок.', 'AI could not generate the lesson.'));
      }

      setLesson(result.lesson);
      setUsedInfo({ provider: result.provider || provider, model: result.model || model });
      setActiveTab('overview');
      setNotice({
        text: tr(
          'Dars va test muvaffaqiyatli yaratildi! Saqlashdan oldin barcha bo‘limlarni ko‘rib chiqing va tahrirlang.',
          'Урок и тест сгенерированы! Проверьте и отредактируйте перед сохранением.',
          'Lesson & quiz generated and validated! Review and edit before approving and saving.',
        ),
        type: 'success',
      });
    } catch (err) {
      setNotice({
        text: err instanceof Error ? err.message : 'Generation failed.',
        type: 'error',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (publish: boolean) => {
    if (!lesson || !selectedCourse) return;
    if (!approved) {
      setNotice({
        text: tr(
          'Avval tasdiqlash katakchasini belgilang.',
          'Сначала отметьте подтверждение проверки.',
          'Please check the approval checkbox before saving.',
        ),
        type: 'error',
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    let originalSaved = false;
    try {
      const theoryMarkdown = formatLessonMarkdown(lesson, programmingLanguage, contentLanguage);
      const editorLang = (() => {
        const lower = programmingLanguage.toLowerCase();
        if (lower === 'css') return 'css' as const;
        if (lower === 'javascript' || lower === 'js') return 'javascript' as const;
        if (lower === 'python' || lower === 'py') return 'python' as const;
        return 'html' as const;
      })();

      const baseOrder = Math.max(0, (lessonOrder || selectedCourse.levels.length + 1) - 1);
      const lessonTitle = lesson.title.trim();
      const lessonDescription = lesson.shortDescription.trim();
      const exercise = lesson.practicalExercises.length > 0
        ? {
            instructions: lesson.practicalExercises
              .map((ex, i) => `${i + 1}. ${ex.title}: ${ex.instructions}${ex.hint ? ` (${ex.hint})` : ''}`)
              .join('\n'),
            checks: (lesson.exerciseChecks || []).map((check, i) => ({
              id: check.id || `chk-${i + 1}`,
              label: check.label,
              selector: check.selector,
              type: check.type,
              ...(check.property ? { property: check.property } : {}),
              ...(check.expected ? { expected: check.expected.replace(/;+$/, '').trim() } : {}),
            })),
          }
        : null;
      const quiz = lesson.quiz.map((q, idx) => ({
        id: `ai-q-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
        question: q.question.trim(),
        options: q.options.map(o => o.trim()),
        correctIndex: q.correctIndex,
        explanation: q.explanation.trim(),
      }));
      const baseLessonTranslation: LessonTranslation = {
        title: lessonTitle,
        description: lessonDescription,
        theory: theoryMarkdown,
        starterCode: lesson.starterCode,
        ...(exercise ? {
          exercise: {
            instructions: exercise.instructions,
            checks: Object.fromEntries(exercise.checks.map(check => [
              check.id,
              {
                label: check.label,
                ...(check.type === 'text' && check.expected ? { expected: check.expected } : {}),
              },
            ])),
          },
        } : {}),
      };
      const testTitle = `${lessonTitle} — Test`;
      const baseTestTranslation: LessonTranslation = {
        title: testTitle,
        description: lessonDescription,
        quiz: Object.fromEntries(quiz.map(question => [
          question.id,
          {
            question: question.question,
            options: question.options,
            explanation: question.explanation,
          },
        ])),
      };
      const translations: NonNullable<LevelItem['translations']> = {
        [contentLanguage]: baseLessonTranslation,
      };
      const testTranslations: NonNullable<LevelItem['translations']> = {
        [contentLanguage]: baseTestTranslation,
      };

      const lessonItem: Omit<LevelItem, 'id'> = {
        kind: 'lesson',
        levelIndex: baseOrder,
        orderIndex: baseOrder,
        title: lessonTitle,
        description: lessonDescription,
        theory: theoryMarkdown,
        editorLanguage: editorLang,
        starterCode: lesson.starterCode,
        difficulty,
        isDraft: !publish,
        exercise,
        translations,
      };

      const testItem: Omit<LevelItem, 'id'> = {
        kind: 'test',
        levelIndex: baseOrder + 1,
        orderIndex: baseOrder + 1,
        title: testTitle,
        description: lessonDescription,
        difficulty,
        isDraft: !publish,
        exercise: null,
        quiz,
        translations: testTranslations,
      };

      setSaveStatus(tr('Supabase’ga saqlanmoqda...', 'Сохранение в Supabase...', 'Saving to Supabase...'));
      const previousLevelIds = new Set(selectedCourse.levels.map(level => level.id));
      const res = await addLevels(selectedCourse.id, [lessonItem, testItem]);
      if (!res.success) throw new Error(res.message);
      originalSaved = true;
      setLesson(null);
      setApproved(false);

      const savedCourse = useCourseStore.getState().courses.find(course => course.id === selectedCourse.id);
      const newLevels = (savedCourse?.levels || [])
        .filter(level => !previousLevelIds.has(level.id))
        .sort((a, b) => a.orderIndex - b.orderIndex);
      const savedLesson = newLevels.find(level => level.kind !== 'test');
      const savedTest = newLevels.find(level => level.kind === 'test');
      if (!savedLesson || !savedTest) {
        throw new Error(tr('Asl dars saqlandi, lekin tarjimalarni yangilash uchun dars identifikatorlari topilmadi.', 'Исходный урок сохранён, но не удалось найти его записи для обновления переводов.', 'The source lesson was saved, but its records could not be found for translation updates.'));
      }

      const sourceSavedMessage = publish
        ? tr('Asl dars va test chop etildi.', 'Исходный урок и тест опубликованы.', 'Source lesson and quiz published.')
        : tr('Asl dars va test qoralama sifatida saqlandi.', 'Исходный урок и тест сохранены как черновики.', 'Source lesson and quiz saved as drafts.');

      if (autoTranslateAll) {
        const { data: sessionData } = await getSupabase().auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) throw new Error(tr('Qayta tizimga kiring.', 'Войдите снова.', 'Please sign in again.'));

        const targetLocales = (['ru', 'en', 'uz'] as const).filter(locale => locale !== contentLanguage);
        const localeLabels = { uz: 'UZ', ru: 'RU', en: 'EN' } as const;
        for (const targetLoc of targetLocales) {
          setSaveStatus(`${localeLabels[contentLanguage]} -> ${localeLabels[targetLoc]} tarjima qilinmoqda...`);
          const sourceCourseTranslation = selectedCourse.translations?.[contentLanguage];
          const courseSource = contentLanguage === 'uz' || (
            sourceCourseTranslation?.title?.trim() && sourceCourseTranslation.description?.trim()
          )
            ? {
                title: sourceCourseTranslation?.title || selectedCourse.title,
                description: sourceCourseTranslation?.description || selectedCourse.description,
              }
            : undefined;
          const fields = {
            ...(courseSource ? { course: courseSource } : {}),
            lesson: {
              title: baseLessonTranslation.title,
              description: baseLessonTranslation.description,
              theory: baseLessonTranslation.theory,
              ...(baseLessonTranslation.starterCode !== undefined
                ? { starterCode: baseLessonTranslation.starterCode }
                : {}),
              ...(baseLessonTranslation.exercise ? { exercise: baseLessonTranslation.exercise } : {}),
            },
            test: {
              title: baseTestTranslation.title,
              description: baseTestTranslation.description,
              ...(baseTestTranslation.quiz ? { quiz: baseTestTranslation.quiz } : {}),
            },
          };
          const tRes = await fetch('/api/admin/ai/translate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              sourceLanguage: contentLanguage,
              targetLanguage: targetLoc,
              provider,
              allowFallback: allowFallback || provider === 'groq',
              fields,
            }),
          });
          const tJson = await tRes.json() as {
            translated?: {
              course?: { title?: string; description?: string };
              lesson?: LessonTranslation;
              test?: LessonTranslation;
            };
            error?: string;
          };
          if (!tRes.ok || !tJson.translated?.lesson || !tJson.translated.test || (courseSource && !tJson.translated.course)) {
            throw new Error(tJson.error || `${localeLabels[targetLoc]} translation failed.`);
          }

          translations[targetLoc] = tJson.translated.lesson;
          testTranslations[targetLoc] = tJson.translated.test;
          const currentCourse = useCourseStore.getState().courses.find(course => course.id === selectedCourse.id);
          if (!currentCourse) throw new Error(tr('Kurs topilmadi.', 'Курс не найден.', 'Course could not be found.'));
          const updatedLevels = currentCourse.levels.map(level => {
            if (level.id === savedLesson.id) return { ...level, translations };
            if (level.id === savedTest.id) return { ...level, translations: testTranslations };
            return level;
          });
          const currentCourseTranslations = currentCourse.translations || {};
          const updateResult = await updateCourse(selectedCourse.id, {
            levels: updatedLevels,
            ...(tJson.translated.course ? { translations: {
              ...currentCourseTranslations,
              [targetLoc]: {
                ...currentCourseTranslations[targetLoc],
                ...tJson.translated.course,
              },
            } } : {}),
          });
          if (!updateResult.success) throw new Error(updateResult.message);
        }
      }

      setNotice({
        text: autoTranslateAll
          ? tr(`${sourceSavedMessage} RU/EN tarjimalari ham saqlandi.`, `${sourceSavedMessage} Переводы RU/EN также сохранены.`, `${sourceSavedMessage} RU/EN translations were saved too.`)
          : sourceSavedMessage,
        type: 'success',
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : tr('Darsni saqlab bo‘lmadi.', 'Не удалось сохранить урок.', 'Could not save the lesson.');
      const detail = originalSaved
        ? tr(
            `Asl dars saqlandi, lekin tarjimani yakunlab bo‘lmadi: ${errorMessage}`,
            `Исходный урок сохранён, но перевод не завершён: ${errorMessage}`,
            `The source lesson was saved, but translation did not finish: ${errorMessage}`,
          )
        : errorMessage;
      setNotice({
        text: detail,
        type: 'error',
      });
    } finally {
      setSaving(false);
      setSaveStatus('');
    }
  };

  const groqStatus = providerStatuses.find(p => p.provider === 'groq');
  const openRouterStatus = providerStatuses.find(p => p.provider === 'openrouter');
  const modelOptions = provider === 'groq' ? FREE_GROQ_MODELS : FREE_OPENROUTER_MODELS;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
            <IconSparkles className="text-violet-400" width={26} height={26} />
            <span>{tr('AI Kontent Generator', 'AI Генератор контента', 'AI Content Generator')}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {tr(
              'Groq (bepul) va OpenRouter (:free) orqali to‘liq dars va testlarni yarating, tahrirlang va Supabase’ga saqlang.',
              'Создавайте полные уроки и тесты через бесплатный Groq API и OpenRouter (:free), редактируйте и сохраняйте в Supabase.',
              'Generate complete Zod-validated lessons & quizzes with Groq (free tier) or OpenRouter (:free fallback).',
            )}
          </p>
        </div>

        <Link
          href="/admin/settings"
          className="rounded-xl border border-violet-400/30 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 w-fit"
        >
          {tr('AI sozlamalari', 'Настройки AI', 'AI Settings')}
        </Link>
      </div>

      {/* Server Provider Status Badges */}
      <div className="flex flex-wrap gap-2 text-[11px] font-mono">
        <span className={`rounded-full border px-3 py-1 ${groqStatus?.configured ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-200'}`}>
          Groq: {groqStatus ? (groqStatus.configured ? 'CONFIGURED' : 'MISSING GROQ_API_KEY') : 'CHECKING...'}
        </span>
        <span className={`rounded-full border px-3 py-1 ${openRouterStatus?.configured ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-slate-500/30 bg-white/5 text-slate-400'}`}>
          OpenRouter (:free): {openRouterStatus ? (openRouterStatus.configured ? 'CONFIGURED' : 'NOT CONFIGURED (OPTIONAL)') : 'CHECKING...'}
        </span>
      </div>

      {notice && (
        <div className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${notice.type === 'success' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Generator Form */}
      <form onSubmit={handleGenerate} className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 space-y-4 text-xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Dasturlash tili', 'Язык программирования', 'Programming language')}</span>
            <select
              value={programmingLanguage}
              onChange={e => {
                const language = e.target.value;
                setProgrammingLanguage(language);
                const matchingCourse = courses.find(course => course.title.trim().toLowerCase() === language.toLowerCase());
                if (matchingCourse) setTargetCourseId(matchingCourse.id);
              }}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              {programmingLanguages.map(language => (
                <option key={language} value={language}>{language}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300 sm:col-span-1 lg:col-span-3">
            <span className="font-semibold">{tr('Dars mavzusi', 'Тема урока', 'Lesson topic')} *</span>
            <input
              required
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="e.g. JavaScript Array Methods (map, filter, reduce)"
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Qiyinlik darajasi', 'Сложность', 'Difficulty')}</span>
            <select
              value={difficulty}
              onChange={e => setDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              <option value="beginner">{tr('Boshlang‘ich', 'Начальный', 'Beginner')}</option>
              <option value="intermediate">{tr('O‘rta', 'Средний', 'Intermediate')}</option>
              <option value="advanced">{tr('Yuqori', 'Продвинутый', 'Advanced')}</option>
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Kontent tili', 'Язык контента', 'Content language')}</span>
            <select
              value={contentLanguage}
              onChange={e => setContentLanguage(e.target.value as 'uz' | 'ru' | 'en')}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              <option value="uz">O‘zbekcha (UZ)</option>
              <option value="ru">Русский (RU)</option>
              <option value="en">English (EN)</option>
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Kurs', 'Курс', 'Course')}</span>
            <select
              value={selectedCourse?.id || ''}
              onChange={e => {
                const courseId = e.target.value;
                setTargetCourseId(courseId);
                const matchingCourse = courses.find(course => course.id === courseId);
                if (matchingCourse) setProgrammingLanguage(matchingCourse.title.trim());
              }}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              {courses.map(c => (
                <option key={c.id} value={c.id}>{formatText(c.title)}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Dars raqami', 'Номер урока', 'Lesson number')}</span>
            <input
              type="number"
              min={1}
              value={lessonOrder}
              onChange={e => setLessonOrder(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            />
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Test savollari', 'Кол-во вопросов', 'Test questions')}</span>
            <select
              value={questionCount}
              onChange={e => setQuestionCount(Number(e.target.value) as 5 | 10 | 15)}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              <option value={5}>5 {tr('savol', 'вопросов', 'questions')}</option>
              <option value={10}>10 {tr('savol', 'вопросов', 'questions')}</option>
              <option value={15}>15 {tr('savol', 'вопросов', 'questions')}</option>
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('AI provayder', 'AI провайдер', 'AI provider')}</span>
            <select
              value={provider}
              onChange={e => {
                const next = e.target.value as AiProvider;
                setProvider(next);
                setModel('');
              }}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              <option value="groq">Groq (Free Tier — Primary)</option>
              <option value="openrouter">OpenRouter (:free only)</option>
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300 lg:col-span-2">
            <span className="font-semibold">{tr('Model (ixtiyoriy)', 'Модель (необязательно)', 'Model (optional)')}</span>
            <select
              value={model}
              onChange={e => setModel(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white font-mono text-[11px]"
            >
              <option value="">{tr('Standart (env dan)', 'По умолчанию (из env)', 'Server default (from env)')}</option>
              {modelOptions.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={allowFallback}
              onChange={e => setAllowFallback(e.target.checked)}
            />
            <span>
              {tr(
                'Limit tugasa OpenRouter (:free) ga o‘tish',
                'Переключаться на OpenRouter (:free) при лимите',
                'Allow optional fallback to free secondary provider on rate limit',
              )}
            </span>
          </label>

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-violet-500/25 hover:opacity-95 disabled:opacity-50"
          >
            <IconSparkles width={15} height={15} />
            <span>
              {generating
                ? tr('Yaratilmoqda...', 'Генерация...', 'Generating lesson...')
                : tr('AI bilan dars yaratish', 'Сгенерировать урок с AI', 'Generate Lesson with AI')}
            </span>
          </button>
        </div>
      </form>

      {/* Editable Preview & Approval */}
      {lesson && (
        <div className="admin-card rounded-2xl border border-violet-400/30 bg-[#0a0f24]/90 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h2 className="text-base font-bold text-white">{tr('Ko‘rib chiqish va tahrirlash', 'Проверка и редактирование', 'Editable Preview & Approval')}</h2>
              {usedInfo && (
                <p className="text-[11px] font-mono text-violet-300">
                  {usedInfo.provider.toUpperCase()} · {usedInfo.model} · {lesson.quiz.length} quiz questions
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['overview', 'examples', 'practice', 'quiz', 'preview'] as const).map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    activeTab === tab
                      ? 'bg-violet-500/25 border border-violet-400/40 text-violet-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab === 'overview'
                    ? tr('Nazariya', 'Теория', 'Theory & Concepts')
                    : tab === 'examples'
                    ? tr('Misollar', 'Примеры', 'Examples')
                    : tab === 'practice'
                    ? tr('Amaliyot', 'Практика', 'Practice')
                    : tab === 'quiz'
                    ? `${tr('Testlar', 'Тест', 'Quiz')} (${lesson.quiz.length})`
                    : tr('Markdown ko‘rinish', 'Предпросмотр', 'Preview')}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-slate-400 font-semibold">{tr('Dars nomi', 'Название', 'Lesson title')}</span>
                  <input value={lesson.title} onChange={e => setLesson({ ...lesson, title: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-sm font-bold text-white" />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-400 font-semibold">{tr('Qisqa tavsif', 'Краткое описание', 'Short description')}</span>
                  <input value={lesson.shortDescription} onChange={e => setLesson({ ...lesson, shortDescription: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-slate-400 font-semibold">{tr('O‘quv maqsadlari (har bir qator bitta)', 'Цели обучения', 'Learning objectives (one per line)')}</span>
                <textarea rows={3} value={lesson.learningObjectives.join('\n')} onChange={e => setLesson({ ...lesson, learningObjectives: e.target.value.split('\n').filter(Boolean) })} className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400 font-semibold">{tr('Nazariy tushuntirish (Markdown)', 'Теория (Markdown)', 'Theoretical explanation (Markdown)')}</span>
                <textarea rows={9} value={lesson.theory} onChange={e => setLesson({ ...lesson, theory: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 font-mono text-xs text-slate-200" />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400 font-semibold">{tr('Ko‘p uchraydigan xatolar', 'Частые ошибки', 'Common mistakes (one per line)')}</span>
                <textarea rows={3} value={lesson.commonMistakes.join('\n')} onChange={e => setLesson({ ...lesson, commonMistakes: e.target.value.split('\n').filter(Boolean) })} className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400 font-semibold">{tr('Xulosa', 'Итог', 'Summary')}</span>
                <textarea rows={2} value={lesson.summary} onChange={e => setLesson({ ...lesson, summary: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white" />
              </label>
            </div>
          )}

          {activeTab === 'examples' && (
            <div className="space-y-4 text-xs">
              {lesson.codeExamples.map((ex, idx) => (
                <div key={idx} className="rounded-xl border border-white/10 bg-[#060914] p-4 space-y-2">
                  <input
                    value={ex.title}
                    onChange={e => {
                      const next = [...lesson.codeExamples];
                      next[idx] = { ...ex, title: e.target.value };
                      setLesson({ ...lesson, codeExamples: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] px-3 py-1.5 font-semibold text-white"
                  />
                  <textarea
                    rows={5}
                    value={ex.code}
                    onChange={e => {
                      const next = [...lesson.codeExamples];
                      next[idx] = { ...ex, code: e.target.value };
                      setLesson({ ...lesson, codeExamples: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] p-2.5 font-mono text-emerald-200"
                  />
                  <textarea
                    rows={2}
                    value={ex.explanation}
                    onChange={e => {
                      const next = [...lesson.codeExamples];
                      next[idx] = { ...ex, explanation: e.target.value };
                      setLesson({ ...lesson, codeExamples: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] p-2.5 text-slate-300"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'practice' && (
            <div className="space-y-4 text-xs">
              {lesson.practicalExercises.map((ex, idx) => (
                <div key={idx} className="rounded-xl border border-white/10 bg-[#060914] p-4 space-y-2">
                  <input
                    value={ex.title}
                    onChange={e => {
                      const next = [...lesson.practicalExercises];
                      next[idx] = { ...ex, title: e.target.value };
                      setLesson({ ...lesson, practicalExercises: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] px-3 py-1.5 font-semibold text-white"
                  />
                  <textarea
                    rows={3}
                    value={ex.instructions}
                    onChange={e => {
                      const next = [...lesson.practicalExercises];
                      next[idx] = { ...ex, instructions: e.target.value };
                      setLesson({ ...lesson, practicalExercises: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] p-2.5 text-slate-200"
                  />
                </div>
              ))}
              <label className="block space-y-1">
                <span className="text-slate-400 font-semibold">{tr('Boshlang‘ich kod', 'Начальный код', 'Starter code')}</span>
                <textarea rows={6} value={lesson.starterCode} onChange={e => setLesson({ ...lesson, starterCode: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 font-mono text-emerald-200" />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400 font-semibold">{tr('Kutilgan natija', 'Ожидаемый вывод', 'Expected output')}</span>
                <textarea rows={3} value={lesson.expectedOutput} onChange={e => setLesson({ ...lesson, expectedOutput: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 font-mono text-cyan-200" />
              </label>

              {/* Editable Automated Exercise Checks */}
              <div className="space-y-3 rounded-xl border border-cyan-500/20 bg-[#060914] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-white">{tr('Avtomatik tekshiruv shartlari', 'Автоматические проверки', 'Automated exercise checks')} ({(lesson.exerciseChecks || []).length})</p>
                    <p className="text-[10px] text-slate-400">
                      {tr('Rang/CSS uchun "style", matn uchun "text", teg borligi uchun "element" ishlating.', 'Для CSS используйте "style", для текста — "text", для наличия тега — "element".', 'Use "style" for CSS/color, "text" for inner text, "element" for tag existence.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const lower = programmingLanguage.toLowerCase();
                      const defaultCheck = lower === 'css'
                        ? { id: `chk-${crypto.randomUUID().slice(0, 6)}`, label: 'CSS style check', selector: 'p', type: 'style' as const, property: 'color', expected: 'red' }
                        : lower === 'javascript' || lower === 'js'
                        ? { id: `chk-${crypto.randomUUID().slice(0, 6)}`, label: 'Output text check', selector: '#output', type: 'text' as const, expected: '' }
                        : { id: `chk-${crypto.randomUUID().slice(0, 6)}`, label: 'Element exists check', selector: 'h1', type: 'element' as const };
                      setLesson({
                        ...lesson,
                        exerciseChecks: [...(lesson.exerciseChecks || []), defaultCheck],
                      });
                    }}
                    className="rounded-lg border border-neon-cyan/30 bg-neon-cyan/10 px-2.5 py-1 text-[11px] font-semibold text-neon-cyan"
                  >
                    + {tr('Tekshiruv', 'Проверка', 'Add check')}
                  </button>
                </div>

                {(lesson.exerciseChecks || []).length === 0 ? (
                  <p className="text-[11px] text-slate-500">{tr('Hozircha avtomatik tekshiruv yo‘q (kod xatosiz ishlasa to‘g‘ri deb qabul qilinadi).', 'Автоматических проверок нет.', 'No automated DOM checks (exercise passes if code runs without errors).')}</p>
                ) : (
                  <div className="space-y-2">
                    {(lesson.exerciseChecks || []).map((check, idx) => (
                      <div key={check.id || idx} className="grid grid-cols-1 gap-2 rounded-lg border border-white/10 bg-[#0a0f24] p-2.5 sm:grid-cols-5">
                        <input
                          value={check.label}
                          onChange={e => {
                            const next = [...(lesson.exerciseChecks || [])];
                            next[idx] = { ...check, label: e.target.value };
                            setLesson({ ...lesson, exerciseChecks: next });
                          }}
                          placeholder="Label"
                          className="rounded-md border border-white/10 bg-[#060914] px-2 py-1 text-white"
                        />
                        <input
                          value={check.selector}
                          onChange={e => {
                            const next = [...(lesson.exerciseChecks || [])];
                            next[idx] = { ...check, selector: e.target.value };
                            setLesson({ ...lesson, exerciseChecks: next });
                          }}
                          placeholder="selector (p, h1)"
                          className="rounded-md border border-white/10 bg-[#060914] px-2 py-1 font-mono text-cyan-200"
                        />
                        <select
                          value={check.type}
                          onChange={e => {
                            const next = [...(lesson.exerciseChecks || [])];
                            next[idx] = { ...check, type: e.target.value as 'element' | 'text' | 'style' };
                            setLesson({ ...lesson, exerciseChecks: next });
                          }}
                          className="rounded-md border border-white/10 bg-[#060914] px-2 py-1 text-white"
                        >
                          <option value="element">element</option>
                          <option value="text">text</option>
                          <option value="style">style (CSS)</option>
                        </select>
                        <input
                          value={check.type === 'style' ? (check.property || '') : ''}
                          disabled={check.type !== 'style'}
                          onChange={e => {
                            const next = [...(lesson.exerciseChecks || [])];
                            next[idx] = { ...check, property: e.target.value };
                            setLesson({ ...lesson, exerciseChecks: next });
                          }}
                          placeholder={check.type === 'style' ? 'color' : '—'}
                          className="rounded-md border border-white/10 bg-[#060914] px-2 py-1 font-mono text-white disabled:opacity-40"
                        />
                        <div className="flex gap-1.5">
                          <input
                            value={check.type === 'element' ? '' : (check.expected || '')}
                            disabled={check.type === 'element'}
                            onChange={e => {
                              const next = [...(lesson.exerciseChecks || [])];
                              next[idx] = { ...check, expected: e.target.value };
                              setLesson({ ...lesson, exerciseChecks: next });
                            }}
                            placeholder={check.type === 'element' ? '—' : 'red'}
                            className="min-w-0 flex-1 rounded-md border border-white/10 bg-[#060914] px-2 py-1 font-mono text-emerald-200 disabled:opacity-40"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = (lesson.exerciseChecks || []).filter((_, i) => i !== idx);
                              setLesson({ ...lesson, exerciseChecks: next });
                            }}
                            className="rounded-md px-2 text-rose-300 hover:bg-rose-500/10"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="space-y-3 text-xs max-h-[55vh] overflow-y-auto pr-1">
              {lesson.quiz.map((q, qIdx) => (
                <div key={qIdx} className="rounded-xl border border-white/10 bg-[#060914] p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-neon-cyan">Q{qIdx + 1}</span>
                    <input
                      value={q.question}
                      onChange={e => {
                        const next = [...lesson.quiz];
                        next[qIdx] = { ...q, question: e.target.value };
                        setLesson({ ...lesson, quiz: next });
                      }}
                      className="flex-1 rounded-lg border border-white/10 bg-[#0a0f24] px-3 py-1.5 font-semibold text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`groq-q-${qIdx}`}
                          checked={q.correctIndex === optIdx}
                          onChange={() => {
                            const next = [...lesson.quiz];
                            next[qIdx] = { ...q, correctIndex: optIdx };
                            setLesson({ ...lesson, quiz: next });
                          }}
                        />
                        <input
                          value={opt}
                          onChange={e => {
                            const next = [...lesson.quiz];
                            const opts = [...q.options] as [string, string, string, string];
                            opts[optIdx] = e.target.value;
                            next[qIdx] = { ...q, options: opts };
                            setLesson({ ...lesson, quiz: next });
                          }}
                          className="flex-1 rounded-lg border border-white/10 bg-[#0a0f24] px-2.5 py-1.5 text-white"
                        />
                      </div>
                    ))}
                  </div>
                  <input
                    value={q.explanation}
                    onChange={e => {
                      const next = [...lesson.quiz];
                      next[qIdx] = { ...q, explanation: e.target.value };
                      setLesson({ ...lesson, quiz: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] px-3 py-1.5 text-slate-300"
                    placeholder="Explanation..."
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'preview' && (
            <div className="rounded-xl border border-white/10 bg-[#060914] p-5 max-h-[60vh] overflow-y-auto">
              <LessonContent content={formatLessonMarkdown(lesson, programmingLanguage, contentLanguage)} />
            </div>
          )}

          {/* Approval Actions */}
          <div className="flex flex-col gap-3 border-t border-white/10 pt-4">
            {saving && saveStatus && <p role="status" className="text-xs font-medium text-neon-cyan">{saveStatus}</p>}
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} />
                <span>{tr('Kontentni ko‘rib chiqdim va tasdiqlayman.', 'Я проверил контент и одобряю сохранение.', 'I have reviewed and approve this lesson and test.')}</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-neon-cyan cursor-pointer">
                <input type="checkbox" checked={autoTranslateAll} onChange={e => setAutoTranslateAll(e.target.checked)} />
                <span>{tr('Saqlashda avtomatik UZ / RU / EN ga tarjima qilish', 'Автоматически перевести на UZ / RU / EN при сохранении', 'Auto-translate to UZ / RU / EN when saving')}</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setLesson(null); setApproved(false); }}
                className="rounded-xl border border-white/15 px-3.5 py-2 text-xs text-slate-300 hover:bg-white/5"
              >
                {tr('Bekor qilish', 'Отмена', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={generating}
                onClick={() => void handleGenerate()}
                className="rounded-xl border border-violet-400/30 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 disabled:opacity-40"
              >
                {tr('Qayta yaratish', 'Перегенерировать', 'Regenerate')}
              </button>
              <button
                type="button"
                disabled={!approved || saving || !selectedCourse}
                onClick={() => void handleSave(false)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
              >
                {tr('Qoralama saqlash', 'Сохранить черновик', 'Save draft')}
              </button>
              <button
                type="button"
                disabled={!approved || saving || !selectedCourse}
                onClick={() => void handleSave(true)}
                className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2 text-xs font-bold text-white shadow-md disabled:opacity-40"
              >
                {saving ? tr('Saqlanmoqda...', 'Сохранение...', 'Saving...') : tr('Tasdiqlash va saqlash', 'Одобрить и сохранить', 'Approve & Save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
