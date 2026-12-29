'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/components/providers';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';
import { getSupabase } from '@/lib/supabase';
import { AnimatedNumber } from '@/components/AnimatedNumber';

export default function HomePage() {
  const { tr, language, formatText } = useI18n();
  const currentUser = useAuthStore(state => state.currentUser);
  const completedIds = useLearningProgressStore(state => state.completedLessonIds);
  const activeDays = useLearningProgressStore(state => state.activeDays);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);
  const initialized = useCourseStore(state => state.initialized);

  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<'html' | 'css' | 'javascript' | 'python'>('html');

  useEffect(() => {
    let cancelled = false;
    const supabase = getSupabase();
    void Promise.resolve(supabase.rpc('get_project_member_count'))
      .then(({ data, error }) => {
        if (error) return;
        const count = Number(data);
        if (!cancelled && Number.isSafeInteger(count) && count >= 0) setMemberCount(count);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const totalLessons = courses.reduce((sum, c) => sum + (c.levels?.length || 0), 0);
  const xpEarned = completedIds.length * 25;
  const streakCount = activeDays.length;
  const nextGoalXp = Math.max(100, Math.ceil((xpEarned + 1) / 100) * 100);
  const xpPercent = Math.min(100, Math.round((xpEarned / nextGoalXp) * 100));

  const goals = [
    {
      id: 'html' as const,
      label: 'HTML5',
      badge: '01',
      color: 'bg-orange-500/20 text-orange-300 border-orange-500/35',
      uz: 'Birinchi veb sahifangizni yarating',
      ru: 'Создайте первую веб-страницу',
      en: 'Build your first web page',
    },
    {
      id: 'css' as const,
      label: 'CSS3',
      badge: '02',
      color: 'bg-amber-500/20 text-amber-300 border-amber-500/35',
      uz: 'Chiroyli dizayn va animatsiya qiling',
      ru: 'Освойте дизайн и анимации',
      en: 'Style crisp responsive layouts',
    },
    {
      id: 'javascript' as const,
      label: 'JavaScript',
      badge: '03',
      color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35',
      uz: 'Interaktiv ilovalar mantiqini yozing',
      ru: 'Пишите логику интерактивных приложений',
      en: 'Code real interactive logic',
    },
    {
      id: 'python' as const,
      label: 'Python',
      badge: '04',
      color: 'bg-rose-500/20 text-rose-300 border-rose-500/35',
      uz: 'Algoritm va avtomatlashtirishni o‘rganing',
      ru: 'Изучайте алгоритмы и скрипты',
      en: 'Automate and solve problems',
    },
  ];

  const activeGoal = goals.find(g => g.id === selectedGoal) || goals[0];

  const quests = [
    {
      href: '/challenge',
      emoji: '🔥',
      title: tr('Kunlik mashq', 'Задание дня', 'Daily Quest'),
      desc: tr('Bugungi kod sinovini bajaring', 'Решите задачу дня', 'Keep your streak alive'),
      accent: 'border-orange-500/40 bg-orange-500/10',
    },
    {
      href: '/projects',
      emoji: '🛠️',
      title: tr('Amaliy loyihalar', 'Проекты', 'Mini Projects'),
      desc: tr('Portfoliongizni boyiting', 'Пополните портфолио', 'Ship real portfolio builds'),
      accent: 'border-emerald-500/40 bg-emerald-500/10',
    },
    {
      href: '/achievements',
      emoji: '🏆',
      title: tr('Yutuqlar & Badge', 'Достижения', 'Achievements'),
      desc: tr('XP yig‘ib sovrinlar oching', 'Открывайте новые награды', 'Unlock badges as you grow'),
      accent: 'border-amber-500/40 bg-amber-500/10',
    },
  ];

  return (
    <main className="warm-dots-bg min-h-screen bg-[#141210] py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Split Dashboard Architecture */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">

          {/* LEFT: Main Interactive Hub */}
          <div className="space-y-6">
            {/* Warm Gamified Welcome Banner */}
            <section className="card-playful relative overflow-hidden bg-gradient-to-br from-[#28221d] via-[#1e1a16] to-[#241c15] p-6 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-500/15 blur-3xl"
              />
              <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-2 rounded-full border-2 border-amber-500/35 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                    <span>⚡</span>
                    {currentUser
                      ? `${tr('Xuş kelibsiz', 'С возвращением', 'Welcome back')}, ${currentUser.name}`
                      : tr('Noldan dasturlash o‘yini', 'Учите код играючи', 'Playful Coding School')}
                  </span>

                  <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
                    {tr('O‘ynab o‘rganing.', 'Учитесь с азартом.', 'Learn by playing.')}{' '}
                    <span className="gradient-text">
                      {tr('Kod yarating!', 'Создавайте код!', 'Ship real code!')}
                    </span>
                  </h1>

                  <p className="mt-3 text-sm font-semibold leading-6 text-[#c4b5a5] sm:text-base">
                    {tr(
                      'Qisqa interaktiv darslar, brauzer ichidagi Mini VS Code, jonli tekshiruv va XP tizimi bilan noldan boshlang.',
                      'Короткие уроки, встроенный Mini VS Code, проверка задач и XP — начните с нуля прямо сейчас.',
                      'Bite-sized interactive lessons, built-in Mini VS Code, instant verification, and XP streaks — zero experience required.',
                    )}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href={currentUser ? '/courses' : '/auth/register'}
                      className="btn-playful-amber inline-flex items-center gap-2 px-6 py-3 text-sm"
                    >
                      <span>{currentUser ? tr('Darsni davom ettirish', 'Продолжить обучение', 'Continue learning') : tr('Bepul boshlash', 'Начать бесплатно', 'Start free quest')}</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                    <Link
                      href="/roadmap"
                      className="btn-playful-outline inline-flex items-center gap-2 px-5 py-3 text-sm"
                    >
                      <span>🗺️</span>
                      <span>{tr('Yo‘l xaritasi', 'Карта пути', 'View roadmap')}</span>
                    </Link>
                  </div>
                </div>

                {/* Tactile Badge Emblem */}
                <div className="hidden shrink-0 flex-col items-center justify-center rounded-3xl border-2 border-amber-500/30 bg-[#141210]/70 p-5 text-center sm:flex">
                  <span className="text-4xl">🚀</span>
                  <span className="mt-2 font-display text-lg font-bold text-amber-300">
                    {courses.length} {tr('kurs', 'курса', 'tracks')}
                  </span>
                  <span className="text-[11px] font-bold text-[#c4b5a5]">
                    {totalLessons} {tr('dars & test', 'уроков', 'lessons')}
                  </span>
                </div>
              </div>
            </section>

            {/* Quick Daily Quests Strip */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {quests.map(q => (
                <Link
                  key={q.href}
                  href={q.href}
                  className={`card-playful group flex items-start gap-3.5 p-4 transition-transform hover:-translate-y-1 ${q.accent}`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-white/10 bg-[#141210]/50 text-xl transition-transform group-hover:scale-110">
                    {q.emoji}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-bold text-white">{q.title}</h2>
                    <p className="mt-0.5 text-xs font-semibold text-[#c4b5a5]">{q.desc}</p>
                  </div>
                </Link>
              ))}
            </section>

            {/* Live Courses Grid from Supabase */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {tr('Sizning yo‘nalishlaringiz', 'Курсы и треки', 'Pick your coding track')}
                  </h2>
                  <p className="text-xs font-semibold text-[#c4b5a5]">
                    {tr('Har bir kurs amaliy topshiriq va testlar bilan', 'Каждый курс с практикой и тестами', 'Every track includes hands-on checks and quizzes')}
                  </p>
                </div>
                <Link href="/courses" className="btn-playful-outline px-3.5 py-2 text-xs shrink-0">
                  {tr('Barchasi', 'Все', 'All tracks')} →
                </Link>
              </div>

              {!initialized ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[1, 2, 3, 4].map(n => (
                    <div key={n} className="h-44 animate-pulse rounded-3xl border-2 border-[#3a3129] bg-[#1e1a16]" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {courses.map(course => {
                    const lessonCount = (course.levels || []).filter(l => l.kind !== 'test').length;
                    const testCount = (course.levels || []).filter(l => l.kind === 'test').length;
                    return (
                      <Link
                        key={course.id}
                        href={`/courses/${course.slug}`}
                        className="card-playful group flex flex-col justify-between p-5 hover:-translate-y-1"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-amber-500/30 bg-[#28221d] p-2.5 transition-transform group-hover:rotate-[-4deg] group-hover:scale-105">
                              <img
                                src={course.iconUrl || `/images/logos/${course.languageCode}.svg`}
                                alt={course.title}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <span className="rounded-full border-2 border-[#3a3129] bg-[#28221d] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                              {course.difficulty}
                            </span>
                          </div>

                          <h3 className="mt-4 font-display text-xl font-bold text-white group-hover:text-amber-300 transition-colors">
                            {formatText(course.translations?.[language]?.title || course.title)}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-5 text-[#c4b5a5]">
                            {formatText(course.translations?.[language]?.description || course.description)}
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t-2 border-[#28221d] pt-3.5 text-xs font-bold">
                          <span className="text-[#c4b5a5]">
                            📖 {lessonCount} · ✅ {testCount}
                          </span>
                          <span className="rounded-xl bg-amber-500/15 px-3 py-1 text-amber-300 group-hover:bg-amber-500 group-hover:text-[#1f1608] transition-colors">
                            {tr('Boshlash', 'Начать', 'Start')} →
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT: Sticky Gamification Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-[88px] lg:self-start">
            {/* Player XP & Streak Card */}
            <div className="card-playful p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {tr('Sizning natijangiz', 'Ваш прогресс', 'Player Stats')}
                </h2>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                  {currentUser ? 'ONLINE' : tr('MEHMON', 'ГОСТЬ', 'GUEST')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border-2 border-[#3a3129] bg-[#28221d] p-3 text-center">
                  <span className="text-xl">🔥</span>
                  <p className="mt-1 font-display text-2xl font-bold text-orange-300">
                    <AnimatedNumber value={streakCount} />
                  </p>
                  <p className="text-[10px] font-bold uppercase text-[#c4b5a5]">
                    {tr('Faol kun', 'Дней подряд', 'Day streak')}
                  </p>
                </div>
                <div className="rounded-2xl border-2 border-[#3a3129] bg-[#28221d] p-3 text-center">
                  <span className="text-xl">⚡</span>
                  <p className="mt-1 font-display text-2xl font-bold text-amber-300">
                    <AnimatedNumber value={xpEarned} />
                  </p>
                  <p className="text-[10px] font-bold uppercase text-[#c4b5a5]">XP</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#c4b5a5]">{tr('Keyingi daraja', 'Следующий уровень', 'Next level')}</span>
                  <span className="text-emerald-300">{xpEarned} / {nextGoalXp} XP</span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#3a3129] bg-[#141210]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${Math.max(xpPercent, 6)}%` }}
                  />
                </div>
              </div>

              {!currentUser && (
                <Link href="/auth/register" className="btn-playful-emerald block w-full py-2.5 text-center text-xs">
                  {tr('Natijani saqlash uchun kirish', 'Создать аккаунт и копить XP', 'Sign up to save XP')}
                </Link>
              )}
            </div>

            {/* Interactive Mini Track Selector */}
            <div className="card-playful p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-white">
                {tr('Nimadan boshlaymiz?', 'С чего начнём?', 'Quick Path Guide')}
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {goals.map(goal => (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => setSelectedGoal(goal.id)}
                    className={`rounded-xl border-2 px-3 py-2 text-xs font-extrabold transition-all ${
                      selectedGoal === goal.id
                        ? goal.color
                        : 'border-[#3a3129] bg-[#28221d] text-[#c4b5a5] hover:border-amber-500/40'
                    }`}
                  >
                    {goal.badge}. {goal.label}
                  </button>
                ))}
              </div>
              <div className="rounded-2xl border-2 border-[#3a3129] bg-[#141210] p-3.5 text-xs font-semibold text-[#c4b5a5]">
                <p className="font-bold text-white">{activeGoal.label}</p>
                <p className="mt-1">{activeGoal[language] || activeGoal.en}</p>
              </div>
              <Link
                href={`/courses/${activeGoal.id}`}
                className="btn-playful-amber block w-full py-2.5 text-center text-xs"
              >
                {tr('Shu yo‘nalishni ochish', 'Открыть трек', 'Open track')} →
              </Link>
            </div>

            {/* Live Community Pulse */}
            <div className="card-playful flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-lg">👥</span>
                <div>
                  <p className="font-display text-lg font-bold text-white">
                    {memberCount === null ? '—' : <AnimatedNumber value={memberCount} />}
                  </p>
                  <p className="text-[11px] font-bold text-[#c4b5a5]">
                    {tr('Hamjamiyat a’zolari', 'Участников в CodeHub', 'Community learners')}
                  </p>
                </div>
              </div>
              <Link href="/forum" className="rounded-xl bg-[#28221d] border-2 border-[#3a3129] px-3 py-1.5 text-xs font-bold text-amber-300 hover:border-amber-500/40">
                {tr('Forum', 'Форум', 'Forum')}
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
