'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Course, Lesson } from '@/types';
import { useI18n } from '@/components/providers';
import { useAuthStore } from '@/store/authStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';
import { LessonPlayground } from '@/components/lesson/LessonPlayground';
import { LessonQuiz } from '@/components/lesson/LessonQuiz';
import { LessonContent } from '@/components/lesson/LessonContent';
import { LessonTools } from '@/components/lesson/LessonTools';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { normalizeEscapedText } from '@/lib/utils';

interface LessonPageProps {
  lesson: Lesson;
  course: Course;
  previousLessonHref?: string;
  nextLessonHref?: string;
  isFinalLesson: boolean;
  isCompleted: boolean;
}

const copy = {
  en: { lesson: 'Lesson', test: 'Test', description: 'Read the lesson, try the code, and mark it complete when you are ready.', testDescription: 'Answer the questions and submit the test to continue.', complete: 'Completed', finish: 'Mark complete', submitTest: 'Submit the test before completing this item.', next: 'Next item', previous: 'Previous item', signIn: 'Sign in to save your progress and continue.', saved: 'Your progress could not be saved. Check your connection and try again.', course: 'Course' },
  ru: { lesson: 'Урок', test: 'Тест', description: 'Изучите материал, попробуйте код и отметьте урок завершённым.', testDescription: 'Ответьте на вопросы и отправьте тест, чтобы продолжить.', complete: 'Завершено', finish: 'Завершить', submitTest: 'Перед завершением отправьте ответы на тест.', next: 'Следующий материал', previous: 'Предыдущий материал', signIn: 'Войдите, чтобы сохранить прогресс и продолжить.', saved: 'Не удалось сохранить прогресс. Проверьте соединение и повторите попытку.', course: 'Курс' },
  uz: { lesson: 'Dars', test: 'Test', description: 'Darslikni öqing, kodni sinab köring va tayyor bölgaç darsni yakunlang.', testDescription: 'Savollarga javob bering va davom etish uchun testni yuboring.', complete: 'Yakunlandi', finish: 'Yakunlash', submitTest: 'Bu bo‘limni yakunlashdan oldin test javoblarini yuboring.', next: 'Keyingi bo‘lim', previous: 'Oldingi bo‘lim', signIn: 'Davom etiş va natijani saqlaş uçun tizimga kiring.', saved: 'Natijani saqlab bölmadi. Internetni tekşirib qayta urinib köring.', course: 'Kurs' },
} as const;

export function LessonPage({ lesson, course, previousLessonHref, nextLessonHref, isFinalLesson, isCompleted }: LessonPageProps) {
  const { language, formatText, tr } = useI18n();
  const rawText = copy[language as keyof typeof copy] || copy.en;
  const text = language === 'uz'
    ? Object.fromEntries(Object.entries(rawText).map(([key, value]) => [key, formatText(value)])) as typeof copy.uz
    : rawText;
  const user = useAuthStore(state => state.currentUser);
  const completeLesson = useLearningProgressStore(state => state.completeLesson);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [exercisePassed, setExercisePassed] = useState(false);
  const lessonId = `${course.id}:${lesson.id}`;
  const quizResult = useLearningProgressStore(state => state.quizResults[lessonId]);
  const isTest = lesson.kind === 'test';
  const requiresExerciseCheck = !isTest && Boolean(lesson.exercise && lesson.exercise.checks.length > 0);

  const handleComplete = async () => {
    if (isCompleted || saving) return;
    if (isTest && !quizResult) { setError(text.submitTest); return; }
    if (requiresExerciseCheck && !exercisePassed) {
      setError(tr(
        'Darsni yakunlashdan oldin "Bajardim — tekşiriş" tugmasini bosib, barcha vazifalarni to‘g‘ri bajaring.',
        'Перед завершением урока нажмите «Проверить задание» и выполните все проверки без ошибок.',
        'Please click "Check exercise" and pass all exercise checks before completing this lesson.',
      ));
      return;
    }
    if (!user) { setError(text.signIn); return; }
    setSaving(true);
    setError('');
    try {
      await completeLesson(lessonId);
      void trackAnalyticsEvent('lesson_completed', lessonId);
      if (isFinalLesson) void trackAnalyticsEvent('course_completed', course.id);
    }
    catch { setError(text.saved); }
    finally { setSaving(false); }
  };

  return <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_280px] sm:px-6">
    <section className="min-w-0">
      <Link href={`/courses/${course.slug}`} className="text-sm text-neon-cyan hover:underline">← {formatText(course.title)}</Link>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <span className="rounded-full border border-neon-cyan/20 bg-neon-cyan/10 px-3 py-1 text-xs text-neon-cyan">{isTest ? text.test : text.lesson} {lesson.orderIndex + 1}</span>
        {isCompleted && <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">✓ {text.complete}</span>}
      </div>
      <h1 className="mt-3 font-[Space_Grotesk] text-3xl font-semibold text-white sm:text-4xl">{formatText(lesson.title)}</h1>
      {!isTest && <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:p-6">
        <LessonContent content={lesson.theory || lesson.description || text.description} />
      </div>}
      {!isTest && (
        <LessonPlayground
          editorLanguage={lesson.editorLanguage}
          starterCode={normalizeEscapedText(lesson.starterCode)}
          exercise={lesson.exercise || undefined}
          onExerciseResult={result => {
            setExercisePassed(result.completed);
            if (result.completed) setError('');
          }}
        />
      )}
      {isTest && lesson.quiz && <LessonQuiz lessonId={lessonId} questions={lesson.quiz} />}
      {!isTest && <LessonTools courseId={course.id} lessonId={lesson.id} courseSlug={course.slug} lessonSlug={lesson.slug} lessonTitle={lesson.title || ''} />}

      {saving && <p className="mt-3 text-sm text-slate-400">{tr('Natija saqlanmoqda…', 'Сохраняем прогресс…', 'Saving progress…')}</p>}
      {error && <p role="alert" className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">{error}</p>}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
        {previousLessonHref ? <Link href={previousLessonHref} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:border-white/25">← {text.previous}</Link> : <span />}
        {!isCompleted && <button type="button" onClick={handleComplete} disabled={saving || (isTest && !quizResult)} className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60">{text.finish} ✓</button>}
        {isCompleted && nextLessonHref && <Link href={nextLessonHref} className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-5 py-2.5 text-sm font-semibold text-white">{text.next} →</Link>}
        {isCompleted && !nextLessonHref && <Link href={`/courses/${course.slug}`} className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-5 py-2.5 text-sm font-semibold text-white">{text.course} ✓</Link>}
      </div>
    </section>

    <aside className="h-fit rounded-2xl border border-white/10 bg-white/[0.035] p-5">
      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{text.course}</p>
      <h2 className="mt-2 font-semibold text-white">{formatText(course.title)}</h2>
      <p className="mt-1 text-sm text-slate-400">{isTest ? text.testDescription : text.description}</p>
    </aside>
  </main>;
}
