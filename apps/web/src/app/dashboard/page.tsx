'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';
import { useLearningExtrasStore } from '@/store/learningExtrasStore';
import { useI18n } from '@/components/ui/providers';
import { ProgressBar, ProgressRing, StatTile } from '@/components/ui/SystemComponents';

export default function DashboardPage() {
  const { tr, language, formatText } = useI18n();
  const user = useAuthStore(state => state.currentUser);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);
  const initialized = useCourseStore(state => state.initialized);
  const completedLessonIds = useLearningProgressStore(state => state.completedLessonIds);
  const activeDays = useLearningProgressStore(state => state.activeDays);
  const progressUserId = useLearningProgressStore(state => state.userId);
  const initializeProgress = useLearningProgressStore(state => state.initialize);
  const initializeExtras = useLearningExtrasStore(state => state.initialize);
  const savedLessons = useLearningExtrasStore(state => state.savedLessons);
  const extrasUserId = useLearningExtrasStore(state => state.userId);

  useEffect(() => { initializeProgress(user?.id || null); }, [initializeProgress, user?.id]);
  useEffect(() => { initializeExtras(user?.id || null); }, [initializeExtras, user?.id]);

  const savedItems = user?.id === extrasUserId ? Object.values(savedLessons).filter(item => item.saved) : [];
  const completedIds = user?.id === progressUserId ? completedLessonIds : [];
  const totalLessons = courses.reduce((sum, c) => sum + (c.levels?.length || 0), 0);
  const completedCount = courses.reduce(
    (sum, c) => sum + (c.levels || []).filter(l => completedIds.includes(`${c.id}:${l.id}`)).length,
    0,
  );
  const overallPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const nextLesson = useMemo(() => {
    for (const course of courses) {
      const levels = [...(course.levels || [])].sort((a, b) => a.orderIndex - b.orderIndex);
      const level = levels.find(item => !completedIds.includes(`${course.id}:${item.id}`));
      if (level) {
        return {
          course,
          level,
          done: levels.filter(item => completedIds.includes(`${course.id}:${item.id}`)).length,
          total: levels.length,
        };
      }
    }
    return null;
  }, [completedIds, courses]);

  const sidebarLinks = [
    { href: '/dashboard', label: tr('Dashboard', 'Дашборд', 'Dashboard'), active: true },
    { href: '/courses', label: tr('Mening kurslarim', 'Мои курсы', 'My Courses') },
    { href: '/roadmap', label: tr('Yo‘l xaritasi', 'Карта пути', 'Learning Roadmap') },
    { href: '/challenge', label: tr('Amaliyot', 'Практика', 'Daily Challenge') },
    { href: '/projects', label: tr('Loyihalar', 'Проекты', 'Projects') },
    { href: '/achievements', label: tr('Yutuqlar', 'Достижения', 'Achievements') },
    { href: '/study-plan', label: tr('Haftalik reja', 'План недели', 'Study Plan') },
    { href: '/portfolio', label: tr('Portfolio', 'Портфолио', 'Portfolio') },
    { href: '/forum', label: tr('Forum', 'Форум', 'Forum') },
    { href: '/profile', label: tr('Profil', 'Профиль', 'Profile') },
    { href: '/settings', label: tr('Sozlamalar', 'Настройки', 'Settings') },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Left Sidebar */}
        <aside className="ch-surface hidden h-fit p-3 lg:sticky lg:top-24 lg:block">
          <nav className="space-y-1">
            {sidebarLinks.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  link.active
                    ? 'bg-accent-primary/15 text-accent-primary font-semibold'
                    : 'text-text-secondary hover:bg-bg-secondary hover:text-text-primary'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="min-w-0 space-y-6">
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-secondary">CodeHub Workspace</p>
              <h1 className="mt-1 text-2xl font-bold text-text-primary sm:text-3xl">
                {user ? `${tr('Xush kelibsiz', 'Добро пожаловать', 'Welcome back')}, ${user.name}` : tr('Öquvçi paneli', 'Панель обучения', 'Student Dashboard')}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <ProgressRing percentage={overallPct} size={64} strokeWidth={6} />
              <div className="text-xs">
                <p className="font-semibold text-text-primary">{tr('Umumiy natija', 'Общий прогресс', 'Overall progress')}</p>
                <p className="text-text-secondary">{completedCount} / {totalLessons} {tr('dars', 'уроков', 'lessons')}</p>
              </div>
            </div>
          </header>

          {/* Real Stats Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatTile
              label={tr('Yakunlangan darslar', 'Завершённые уроки', 'Completed lessons')}
              value={completedCount}
              sub={`${totalLessons} ${tr('tadan', 'из', 'total lessons')}`}
            />
            <StatTile
              label={tr('Faol kunlar', 'Активные дни', 'Active days')}
              value={user?.id === progressUserId ? activeDays.length : 0}
              sub={tr('Supabase faollik yozuvi', 'Записано в Supabase', 'Recorded in Supabase')}
            />
            <StatTile
              label={tr('Saqlangan darslar', 'Сохранённые уроки', 'Saved lessons')}
              value={savedItems.length}
              sub={tr('Tezkor kirish', 'Быстрый доступ', 'Quick access')}
            />
          </div>

          {/* Continue Learning */}
          {nextLesson && (
            <section className="ch-surface p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <span className="ch-badge text-accent-secondary">
                    {user ? tr('O‘qishni davom ettirish', 'Продолжить обучение', 'Continue Learning') : tr('Boshlash uchun tavsiya', 'Рекомендация', 'Recommended Start')}
                  </span>
                  <h2 className="mt-3 text-xl font-bold text-text-primary">
                    {formatText(nextLesson.level.translations?.[language]?.title || nextLesson.level.title)}
                  </h2>
                  <p className="mt-1 text-sm text-text-secondary">
                    {formatText(nextLesson.course.translations?.[language]?.title || nextLesson.course.title)}
                  </p>
                  <div className="mt-3 max-w-sm">
                    <ProgressBar value={nextLesson.done} max={Math.max(1, nextLesson.total)} />
                    <p className="mt-1 text-xs text-text-secondary">{nextLesson.done} / {nextLesson.total} {tr('yakunlangan', 'завершено', 'completed')}</p>
                  </div>
                </div>
                <Link
                  href={`/learn/${nextLesson.course.slug}/${nextLesson.level.slug || nextLesson.level.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`}
                  className="ch-btn-primary shrink-0 px-5 py-3 text-sm"
                >
                  {tr('Davom ettirish', 'Продолжить', 'Resume')} →
                </Link>
              </div>
            </section>
          )}

          {/* Active Courses */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-text-primary">{tr('Mavjud kurslar', 'Доступные курсы', 'Courses')}</h2>
              <Link href="/courses" className="text-xs font-semibold text-accent-primary hover:underline">{tr('Barchasi', 'Все', 'View all')} →</Link>
            </div>
            {!initialized ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map(n => <div key={n} className="ch-surface h-32 animate-pulse" />)}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map(course => {
                  const done = (course.levels || []).filter(l => completedIds.includes(`${course.id}:${l.id}`)).length;
                  const total = course.levels?.length || 0;
                  return (
                    <Link key={course.id} href={`/courses/${course.slug}`} className="ch-surface ch-surface-hover p-5">
                      <p className="font-semibold text-text-primary">{formatText(course.translations?.[language]?.title || course.title)}</p>
                      <p className="mt-1 text-xs text-text-secondary">{done} / {total} {tr('dars', 'уроков', 'lessons')}</p>
                      <ProgressBar value={done} max={Math.max(1, total)} className="mt-3" />
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
