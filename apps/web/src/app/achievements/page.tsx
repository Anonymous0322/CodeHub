'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { QuizResult, useLearningProgressStore } from '@/store/learningProgressStore';
import { useI18n } from '@/components/ui/providers';

interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export default function AchievementsPage() {
  const { tr } = useI18n();
  const user = useAuthStore(state => state.currentUser);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);
  const completedLessonIds = useLearningProgressStore(state => state.completedLessonIds);
  const activeDays = useLearningProgressStore(state => state.activeDays);
  const initializeProgress = useLearningProgressStore(state => state.initialize);
  const loadQuizResults = useLearningProgressStore(state => state.loadQuizResults);
  const [quizResults, setQuizResults] = useState<Record<string, QuizResult>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { initializeProgress(user?.id || null); }, [initializeProgress, user?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setQuizResults({});
      setLoading(false);
      return () => { cancelled = true; };
    }
    setLoading(true);
    loadQuizResults(user.id)
      .then(results => {
        if (!cancelled) {
          setQuizResults(results);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled) setError(tr('Test natijalarini yuklab bo‘lmadi. Internet va Supabase RLS sozlamalarini tekshiring.', 'Не удалось загрузить результаты тестов. Проверьте подключение и настройки RLS в Supabase.', 'Could not load quiz results. Check your internet connection and Supabase RLS settings.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [loadQuizResults, tr, user]);

  const completedCount = useMemo(() => courses.reduce(
    (count, course) => count + (course.levels || []).filter(level => completedLessonIds.includes(`${course.id}:${level.id}`)).length,
    0,
  ), [completedLessonIds, courses]);
  const resultList = Object.values(quizResults);
  const correctAnswers = resultList.reduce((sum, result) => sum + result.score, 0);
  const xp = completedCount * 20 + correctAnswers * 10;
  const achievements: Achievement[] = [
    { id: 'first-lesson', title: tr('Birinchi qadam', 'Первый шаг', 'First step'), description: tr('Birinchi darsni yakunlang.', 'Завершите первый урок.', 'Complete your first lesson.'), unlocked: completedCount >= 1 },
    { id: 'first-quiz', title: tr('Bilim sinovi', 'Проверка знаний', 'Knowledge check'), description: tr('Birinchi mini-testni topshiring.', 'Пройдите первый мини-тест.', 'Complete your first quiz.'), unlocked: resultList.length >= 1 },
    { id: 'five-lessons', title: tr('Izchil o‘quvchi', 'Настойчивый ученик', 'Consistent learner'), description: tr('5 ta darsni yakunlang.', 'Завершите 5 уроков.', 'Complete 5 lessons.'), unlocked: completedCount >= 5 },
    { id: 'perfect-quiz', title: tr('A’lo natija', 'Идеальный результат', 'Perfect score'), description: tr('Mini-testlardan birini 100% natija bilan yakunlang.', 'Наберите 100% в одном из мини-тестов.', 'Score 100% on one of the quizzes.'), unlocked: resultList.some(result => result.percentage === 100) },
    { id: 'three-quizzes', title: tr('Bilimdon', 'Эрудит', 'Quiz master'), description: tr('3 ta turli dars mini-testini topshiring.', 'Пройдите мини-тесты по 3 разным урокам.', 'Complete quizzes for 3 different lessons.'), unlocked: resultList.length >= 3 },
    { id: 'active-week', title: tr('Faol o‘quvchi', 'Активный ученик', 'Active learner'), description: tr('Kamida 7 kun o‘quv faoliyati qayd etilsin.', 'Занимайтесь не менее 7 дней.', 'Record learning activity on at least 7 days.'), unlocked: activeDays.length >= 7 },
  ];
  const unlockedCount = achievements.filter(achievement => achievement.unlocked).length;
  const level = Math.floor(xp / 500) + 1;
  const levelProgress = xp % 500;
  const rarityBorders = [
    'border-sky-300 shadow-[0_0_24px_rgba(56,189,248,0.07)] hover:border-sky-400 dark:border-sky-300/30 dark:hover:border-sky-200/60',
    'border-indigo-300 shadow-[0_0_24px_rgba(99,102,241,0.08)] hover:border-indigo-400 dark:border-indigo-300/30 dark:hover:border-indigo-200/60',
    'border-violet-300 shadow-[0_0_24px_rgba(167,139,250,0.08)] hover:border-violet-400 dark:border-violet-300/30 dark:hover:border-violet-200/60',
    'border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.08)] hover:border-amber-400 dark:border-amber-300/35 dark:hover:border-amber-200/60',
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300">{tr('O‘quv motivatsiyasi', 'Мотивация к обучению', 'Learning motivation')}</p>
          <h1 className="mt-1 font-[Space_Grotesk] text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-3xl">{tr('Yutuqlar va tajriba ballari', 'Достижения и очки опыта', 'Achievements and experience points')}</h1>
        </div>
        {user && <div className="flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-700 shadow-sm dark:border-white/10 dark:bg-zinc-900/60 dark:text-zinc-300 dark:shadow-none">{loading ? '—' : `${xp} XP`}</span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-700 shadow-sm dark:border-white/10 dark:bg-zinc-900/60 dark:text-zinc-300 dark:shadow-none">{loading ? '—' : correctAnswers} {tr('to‘g‘ri javob', 'правильных ответов', 'correct answers')}</span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-700 shadow-sm dark:border-white/10 dark:bg-zinc-900/60 dark:text-zinc-300 dark:shadow-none">{unlockedCount}/{achievements.length} {tr('ochiq', 'открыто', 'unlocked')}</span>
        </div>}
      </header>
      {user ? (
        <section className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">{tr('Daraja', 'Уровень', 'Level')} {level} <span className="ml-1 font-normal text-slate-600 dark:text-zinc-400">· {tr('Keyingi daraja', 'Следующий уровень', 'Next level')}</span></p>
              <p className="font-mono text-[11px] text-slate-600 dark:text-zinc-400">{loading ? '—' : `${levelProgress} / 500 XP`}</p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.07]">
              <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-400 shadow-[0_0_14px_rgba(99,102,241,0.35)] transition-all duration-700" style={{ width: `${loading ? 0 : levelProgress / 5}%` }} />
            </div>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-zinc-400">{tr('Dars: +20 XP · Testdagi har to‘g‘ri javob: +10 XP', 'Урок: +20 XP · Каждый правильный ответ: +10 XP', 'Lesson: +20 XP · Each correct quiz answer: +10 XP')}</p>
        </section>
      ) : (
        <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none">
          <p className="text-sm text-slate-600 dark:text-zinc-400">{tr('Har bir yakunlangan dars va mini-test natijasi tajriba ballariga qo‘shiladi.', 'За каждый завершённый урок и мини-тест начисляются очки опыта.', 'Every completed lesson and quiz adds experience points.')}</p>
          <Link href="/auth/login" className="inline-flex rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-400/25 dark:bg-indigo-400/[0.08] dark:text-indigo-200 dark:hover:bg-indigo-400/[0.14]">{tr('Natijalarni saqlash uchun tizimga kiring', 'Войдите, чтобы сохранять результаты', 'Sign in to save your results')}</Link>
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-[Space_Grotesk] text-lg font-semibold text-slate-900 dark:text-zinc-100">{tr('Yutuqlar', 'Достижения', 'Achievements')}</h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">{tr('Darslarni o‘qing, mini-testlarni bajaring va yangi belgilarni oching.', 'Изучайте уроки, проходите мини-тесты и открывайте новые награды.', 'Study lessons, take quizzes, and unlock new achievements.')}</p>
          </div>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">{error}</p>}
        {user && loading ? <p className="mt-6 text-sm text-slate-600 dark:text-zinc-400">{tr('Natijalar yuklanmoqda…', 'Загрузка результатов…', 'Loading results…')}</p> : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.map((achievement, index) => (
              <article key={achievement.id} className={`min-h-40 rounded-xl border p-4 shadow-sm transition-all dark:shadow-none ${achievement.unlocked ? `bg-white ${rarityBorders[index % rarityBorders.length]} dark:bg-zinc-900/50` : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/[0.08] dark:bg-zinc-900/30 dark:hover:border-white/15'} ${index === 0 ? 'lg:col-span-2' : ''}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-lg text-lg ${achievement.unlocked ? 'bg-amber-100 text-amber-800 dark:bg-amber-300/10 dark:text-amber-200' : 'border border-slate-200 bg-slate-100 grayscale dark:border-white/[0.07] dark:bg-black/20'}`}>{achievement.unlocked ? '🏆' : '🔒'}</span>
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${achievement.unlocked ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-300/20 dark:bg-amber-300/[0.06] dark:text-amber-200' : 'border-slate-200 text-slate-600 dark:border-white/[0.07] dark:text-zinc-400'}`}>{achievement.unlocked ? tr('Ochildi', 'Открыто', 'Unlocked') : tr('Yopiq', 'Закрыто', 'Locked')}</span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-zinc-100">{achievement.title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-zinc-400">{achievement.description}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/courses" className="rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-400/25 dark:bg-indigo-400/[0.08] dark:text-indigo-200 dark:hover:bg-indigo-400/[0.14]">{tr('Kurslarga o‘tish', 'Перейти к курсам', 'Go to courses')} →</Link>
        <Link href="/projects" className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-indigo-300 dark:border-white/10 dark:bg-zinc-900/40 dark:text-zinc-300 dark:shadow-none dark:hover:border-indigo-500/40">{tr('Loyihalarni ko‘rish', 'Смотреть проекты', 'View projects')}</Link>
      </div>
    </main>
  );
}
