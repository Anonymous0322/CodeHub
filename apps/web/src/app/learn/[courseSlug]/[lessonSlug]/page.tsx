'use client';

import { LessonPage } from '@/components/lesson/LessonPage';
import { useCourseStore } from '@/store/courseStore';
import { useI18n } from '@/components/ui/providers';
import { useAuthStore } from '@/store/authStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { localizedText } from '@/lib/localization';
import { useEffect } from 'react';

const toSlug = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function LessonDetailPage({ params }: { params: { courseSlug: string; lessonSlug: string } }) {
  const courses = useCourseStore(state => state.courses);
  const initialized = useCourseStore(state => state.initialized);
  const { language, tr, formatText } = useI18n();
  const user = useAuthStore(state => state.currentUser);
  const completedLessonIds = useLearningProgressStore(state => state.completedLessonIds);
  const initializeProgress = useLearningProgressStore(state => state.initialize);
  useEffect(() => { initializeProgress(user?.id || null); }, [initializeProgress, user?.id]);
  const course = courses.find(item => item.slug === params.courseSlug && item.isActive);
  const orderedLevels = [...(course?.levels || [])].sort((a, b) => a.orderIndex - b.orderIndex);
  const lessonIndex = orderedLevels.findIndex(item => (item.slug || toSlug(item.title)) === params.lessonSlug);
  const level = lessonIndex >= 0 ? orderedLevels[lessonIndex] : undefined;
  useEffect(() => {
    if (user && course && level) void trackAnalyticsEvent('lesson_started', `${course.id}:${level.id}`);
  }, [course?.id, level?.id, user?.id]);
  const previousLevel = orderedLevels[lessonIndex - 1];
  const previousCompleted = !previousLevel || completedLessonIds.includes(`${course?.id}:${previousLevel.id}`);
  if (!initialized && (!course || !level)) return <main className="mx-auto max-w-7xl px-4 py-12 text-slate-400">{tr('Dars yuklanmoqda...', 'Загрузка урока...', 'Loading lesson...')}</main>;
  if (!course || !level) return <main className="mx-auto max-w-7xl px-4 py-12 text-slate-400">{tr('Dars topilmadi.', 'Урок не найден.', 'Lesson not found.')}</main>;

  const previousLessonHref = previousLevel ? `/learn/${course.slug}/${previousLevel.slug || toSlug(previousLevel.title)}` : undefined;
  const nextLevel = orderedLevels[lessonIndex + 1];
  const nextLessonHref = nextLevel ? `/learn/${course.slug}/${nextLevel.slug || toSlug(nextLevel.title)}` : undefined;
  const isCompleted = completedLessonIds.includes(`${course.id}:${level.id}`);
  const isFinalLesson = lessonIndex === orderedLevels.length - 1;

  if (!previousCompleted) return <main className="mx-auto max-w-3xl px-4 py-16 text-center">
    <h1 className="text-2xl font-semibold text-white">{tr('Avval oldingi darsni yakunlang', 'Сначала завершите предыдущий урок', 'Complete the previous lesson first')}</h1>
    <p className="mt-3 text-slate-400">{tr('Darslar oldingi dars yakunlangandan keyin ketma-ket oçiladi.', 'Уроки открываются последовательно после завершения предыдущего урока.', 'Lessons unlock in order after the previous lesson is completed.')}</p>
    {previousLessonHref && <a href={previousLessonHref} className="mt-6 inline-flex rounded-lg bg-neon-blue/20 px-4 py-2 text-neon-cyan">{tr('Oldingi darsga ötiş', 'К предыдущему уроку', 'Go to previous lesson')}</a>}
  </main>;

  const localizedCourse = {
    ...course,
    title: formatText(localizedText(course.translations?.[language]?.title, course.title)),
    description: formatText(localizedText(course.translations?.[language]?.description, course.description)),
  };
  const translation = level.translations?.[language];
  const localizedExercise = level.exercise
    ? {
        ...level.exercise,
        instructions: localizedText(translation?.exercise?.instructions, level.exercise.instructions),
        checks: level.exercise.checks.map(check => ({
          ...check,
          label: localizedText(translation?.exercise?.checks?.[check.id]?.label, check.label),
          expected: localizedText(translation?.exercise?.checks?.[check.id]?.expected, check.expected),
        })),
      }
    : level.exercise;
  const localizedQuiz = level.quiz?.map(question => {
    const translatedQuestion = translation?.quiz?.[question.id];
    return {
      ...question,
      question: localizedText(translatedQuestion?.question || translatedQuestion?.prompt, question.question),
      options: question.options.map((option, index) => localizedText(translatedQuestion?.options?.[index], option)),
      explanation: localizedText(translatedQuestion?.explanation, question.explanation),
    };
  });
  const lesson = {
    ...level,
    kind: level.kind || 'lesson',
    title: formatText(localizedText(translation?.title, level.title)),
    description: formatText(localizedText(translation?.description, level.description)),
    slug: level.slug || toSlug(level.title),
    levelId: level.id,
    orderIndex: level.orderIndex,
    difficulty: course.difficulty,
    estimatedTime: '10 min',
    isLocked: false,
    editorLanguage: level.editorLanguage || (['html', 'css', 'javascript'] as const).find(value => value === course.languageCode.toLowerCase()) || 'html',
    starterCode: localizedText(translation?.starterCode, level.starterCode),
    exercise: localizedExercise,
    quiz: localizedQuiz,
    theory: localizedText(translation?.theory, level.theory || level.description),
  };

  return <LessonPage lesson={lesson as any} course={localizedCourse as any} previousLessonHref={previousLessonHref} nextLessonHref={nextLessonHref} isFinalLesson={isFinalLesson} isCompleted={isCompleted} />;
}
