'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/components/ui/providers';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { getSupabase } from '@/lib/supabase';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import {
  IconAnalytics,
  IconCourses,
  IconImportExport,
  IconLessons,
  IconPlus,
  IconSparkles,
  IconTests,
  IconUsers,
} from '@/lib/admin/icons';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  adminUsers: number;
  activeLast7Days: number;
  activeLast30Days: number;
  totalQuizAttempts: number;
  totalLessonCompletions: number;
  openFeedback: number;
  openReports: number;
}

interface ActivityPoint {
  day: string;
  new_users: number;
  active_learners: number;
}

export default function AdminDashboardPage() {
  const { currentUser, users } = useAuthStore();
  const { courses } = useCourseStore();
  const { tr, language, formatText } = useI18n();
  const [rpcStats, setRpcStats] = useState<DashboardStats | null>(null);
  const [statsUnavailable, setStatsUnavailable] = useState(false);
  const [activitySeries, setActivitySeries] = useState<ActivityPoint[]>([]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = getSupabase();
        const [statsRes, seriesRes] = await Promise.all([
          supabase.rpc('get_admin_dashboard_stats'),
          supabase.rpc('get_admin_activity_series', { days_count: 14 }),
        ]);
        if (!active) return;
        if (!statsRes.error && statsRes.data) {
          setRpcStats(statsRes.data as DashboardStats);
          setStatsUnavailable(false);
        } else {
          setStatsUnavailable(true);
        }
        if (!seriesRes.error && Array.isArray(seriesRes.data)) {
          setActivitySeries(seriesRes.data as ActivityPoint[]);
        }
      } catch {
        if (active) setStatsUnavailable(true);
      }
    })();
    return () => { active = false; };
  }, []);

  const metrics = useMemo(() => {
    const lessonItems = courses.flatMap(c => (c.levels || []).filter(l => l.kind !== 'test').map(l => ({ course: c, level: l })));
    const testItems = courses.flatMap(c => (c.levels || []).filter(l => l.kind === 'test').map(l => ({ course: c, level: l })));
    const activeCourses = courses.filter(c => c.isActive).length;
    const totalUsers = rpcStats?.totalUsers ?? users.length;
    const activeUsers = rpcStats?.activeUsers ?? users.filter(u => u.status === 'active').length;
    return {
      totalCourses: courses.length,
      activeCourses,
      totalLessons: lessonItems.length,
      totalTests: testItems.length,
      totalUsers,
      activeUsers,
      activeLast7Days: rpcStats?.activeLast7Days ?? null,
      totalLessonCompletions: rpcStats?.totalLessonCompletions ?? null,
      totalQuizAttempts: rpcStats?.totalQuizAttempts ?? null,
      openFeedback: rpcStats?.openFeedback ?? null,
      openReports: rpcStats?.openReports ?? null,
      recentLessons: [...lessonItems]
        .sort((a, b) => (b.course.createdAt || '').localeCompare(a.course.createdAt || ''))
        .slice(0, 6),
      popularCourses: [...courses]
        .sort((a, b) => (b.levels?.length || 0) - (a.levels?.length || 0))
        .slice(0, 5),
    };
  }, [courses, users, rpcStats]);

  const maxChartValue = useMemo(
    () => Math.max(1, ...activitySeries.map(p => Math.max(Number(p.active_learners || 0), Number(p.new_users || 0)))),
    [activitySeries],
  );

  const locale = language === 'uz' ? 'uz-UZ' : language === 'ru' ? 'ru-RU' : 'en-US';

  const statCards = [
    {
      label: tr('Jami kurslar', 'Всего курсов', 'Total courses'),
      value: metrics.totalCourses,
      sub: `${metrics.activeCourses} ${tr('ta faol', 'активных', 'active')}`,
      icon: IconCourses,
      accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
      href: '/admin/courses',
    },
    {
      label: tr('Jami darslar', 'Всего уроков', 'Total lessons'),
      value: metrics.totalLessons,
      sub: tr('Interaktiv darslar', 'Интерактивные уроки', 'Interactive lessons'),
      icon: IconLessons,
      accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
      href: '/admin/lessons',
    },
    {
      label: tr('Jami testlar', 'Всего тестов', 'Total tests'),
      value: metrics.totalTests,
      sub: tr('Quiz modullari', 'Модули викторин', 'Quiz modules'),
      icon: IconTests,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      href: '/admin/tests',
    },
    {
      label: tr('Röyxatdan ötganlar', 'Зарегистрировано', 'Registered users'),
      value: metrics.totalUsers,
      sub: `${metrics.activeUsers} ${tr('ta faol hisob', 'активных аккаунтов', 'active accounts')}`,
      icon: IconUsers,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      href: '/admin/users',
    },
    {
      label: tr('Faol foydalanuvçilar (7 kun)', 'Активные (7 дней)', 'Active users (7d)'),
      value: metrics.activeLast7Days,
      sub: metrics.activeLast7Days === null
        ? tr('RPC migratsiya kutilmoqda', 'Требуется SQL миграция', 'Requires SQL migration')
        : tr('Oxirgi 7 kundagi faollik', 'Активность за 7 дней', 'Active in last 7 days'),
      icon: IconAnalytics,
      accent: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
      href: '/admin/analytics',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-neon-cyan">
            {tr('Boşqaruv paneli', 'Панель управления', 'Overview Dashboard')}
          </p>
          <h1 className="mt-1 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
            {tr('Xuş kelibsiz', 'Добро пожаловать', 'Welcome back')}, {currentUser?.name}
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {tr('CodeHub platformasining real Supabase statistikalari va tezkor boshqaruv vositalari.', 'Реальная статистика CodeHub из Supabase и быстрые инструменты управления.', 'Live CodeHub metrics from Supabase and quick management shortcuts.')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/ai-generator"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-500/20 hover:opacity-95 transition"
          >
            <IconSparkles width={14} height={14} />
            <span>{tr('AI Dars yaratish', 'AI Генератор', 'Generate with AI')}</span>
          </Link>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-neon-blue/20 hover:opacity-95 transition"
          >
            <IconPlus width={14} height={14} />
            <span>{tr('Kurs qöşiş', 'Новый курс', 'Add course')}</span>
          </Link>
          <Link
            href="/admin/import-export"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:border-neon-cyan/40 transition"
          >
            <IconImportExport width={14} height={14} />
            <span>JSON Import</span>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="admin-card group rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-4 transition-all hover:border-neon-cyan/30"
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${card.accent}`}>
                  <Icon width={17} height={17} />
                </div>
                <span className="font-[Space_Grotesk] text-2xl font-extrabold text-white">
                  {card.value === null ? '—' : <AnimatedNumber value={card.value} locale={locale} />}
                </span>
              </div>
              <p className="mt-3 text-xs font-semibold text-white">{card.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{card.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Notice if optional RPC stats migration isn't applied yet */}
      {statsUnavailable && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <strong>{tr('Ma’lumot:', 'Примечание:', 'Note:')}</strong>{' '}
          {tr(
            '7/30 kunlik faol foydalanuvchilar va faollik grafigi uchun Supabase SQL Editor’da 20261226000000_admin_panel_upgrade.sql migratsiyasini ishga tushiring.',
            'Для графиков активности и метрик за 7/30 дней примените миграцию 20261226000000_admin_panel_upgrade.sql в Supabase SQL Editor.',
            'To enable 7/30-day active user metrics and activity charts, run migration 20261226000000_admin_panel_upgrade.sql in the Supabase SQL Editor.',
          )}
        </div>
      )}

      {/* Activity Chart & Learning Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 14-Day Activity Chart */}
        <div className="admin-card lg:col-span-2 rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-white">
                {tr('Foydalanuvchi faolligi (oxirgi 14 kun)', 'Активность пользователей (14 дней)', 'User activity (last 14 days)')}
              </h2>
              <p className="text-[11px] text-slate-400">
                {tr('Real Supabase ma’lumotlari asosida', 'На основе реальных данных Supabase', 'Based on live Supabase records')}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" />
                {tr('Faol öquvçilar', 'Активные', 'Active learners')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" />
                {tr('Yangi hisoblar', 'Новые', 'New signups')}
              </span>
            </div>
          </div>

          {activitySeries.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-slate-400 text-center px-4">
              {tr(
                'Faollik grafigi ma’lumotlari hali mavjud emas (migratsiya qo‘llanmagan).',
                'Данные графика активности пока недоступны (миграция не применена).',
                'Activity chart data is not available yet (run the SQL migration to populate).',
              )}
            </div>
          ) : (
            <div className="flex h-52 items-end gap-1.5 pt-4 sm:gap-2">
              {activitySeries.map(point => {
                const activeH = Math.round((Number(point.active_learners || 0) / maxChartValue) * 100);
                const newH = Math.round((Number(point.new_users || 0) / maxChartValue) * 100);
                const dayLabel = point.day.slice(5);
                return (
                  <div key={point.day} className="group flex flex-1 flex-col items-center gap-1 h-full justify-end">
                    <div className="flex w-full items-end justify-center gap-0.5 flex-1">
                      <div
                        title={`${point.day}: ${point.active_learners} active`}
                        className="w-1/2 max-w-[14px] rounded-t bg-cyan-400/80 transition-all group-hover:bg-cyan-300"
                        style={{ height: `${Math.max(activeH, point.active_learners > 0 ? 6 : 2)}%` }}
                      />
                      <div
                        title={`${point.day}: ${point.new_users} new`}
                        className="w-1/2 max-w-[14px] rounded-t bg-violet-400/80 transition-all group-hover:bg-violet-300"
                        style={{ height: `${Math.max(newH, point.new_users > 0 ? 6 : 2)}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-mono text-slate-500 hidden sm:block">{dayLabel}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Completion & Moderation Summary */}
        <div className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-white">
              {tr('O‘qish va moderatsiya', 'Обучение и модерация', 'Completions & moderation')}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {tr('Joriy platforma ko‘rsatkichlari', 'Текущие показатели платформы', 'Current platform counters')}
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3.5 py-2.5">
              <span className="text-slate-400">{tr('Yakunlangan darslar', 'Завершённые уроки', 'Lesson completions')}</span>
              <span className="font-mono font-bold text-emerald-400">
                {metrics.totalLessonCompletions === null ? tr('Mavjud emas', 'Н/Д', 'N/A') : metrics.totalLessonCompletions}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3.5 py-2.5">
              <span className="text-slate-400">{tr('Topshirilgan testlar', 'Попытки тестов', 'Quiz attempts')}</span>
              <span className="font-mono font-bold text-cyan-400">
                {metrics.totalQuizAttempts === null ? tr('Mavjud emas', 'Н/Д', 'N/A') : metrics.totalQuizAttempts}
              </span>
            </div>
            <Link
              href="/admin/feedback"
              className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3.5 py-2.5 hover:border-amber-400/30 transition"
            >
              <span className="text-slate-400">{tr('Ochiq fikrlar', 'Открытые отзывы', 'Open feedback')}</span>
              <span className="font-mono font-bold text-amber-300">
                {metrics.openFeedback === null ? tr('Mavjud emas', 'Н/Д', 'N/A') : metrics.openFeedback}
              </span>
            </Link>
            <Link
              href="/admin/reports"
              className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3.5 py-2.5 hover:border-rose-400/30 transition"
            >
              <span className="text-slate-400">{tr('Ochiq shikoyatlar', 'Открытые жалобы', 'Open reports')}</span>
              <span className="font-mono font-bold text-rose-300">
                {metrics.openReports === null ? tr('Mavjud emas', 'Н/Д', 'N/A') : metrics.openReports}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Popular Courses & Recent Lessons */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Popular Courses by Content Volume */}
        <div className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">{tr('Eng katta kurslar', 'Крупнейшие курсы', 'Top courses by content')}</h3>
              <p className="text-[11px] text-slate-400">{tr('Dars va testlar soni bo‘yicha', 'По количеству уроков и тестов', 'Sorted by total lessons and tests')}</p>
            </div>
            <Link href="/admin/courses" className="text-xs text-neon-cyan hover:underline">
              {tr('Barçasi', 'Все', 'Manage all')} →
            </Link>
          </div>
          <div className="space-y-2.5">
            {metrics.popularCourses.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">{tr('Hozirça kurslar yöq.', 'Курсов пока нет.', 'No courses yet.')}</p>
            ) : (
              metrics.popularCourses.map(course => (
                <div
                  key={course.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 hover:border-white/15 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neon-blue/15 border border-neon-cyan/25 font-mono text-xs font-bold uppercase text-neon-cyan">
                      {course.languageCode.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        {formatText(course.translations?.[language]?.title || course.title)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {course.levels?.filter(l => l.kind !== 'test').length || 0} {tr('dars', 'уроков', 'lessons')} ·{' '}
                        {course.levels?.filter(l => l.kind === 'test').length || 0} {tr('test', 'тестов', 'tests')}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
                      course.isActive
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-500/15 text-slate-400 border border-slate-500/30'
                    }`}
                  >
                    {course.isActive ? tr('FAOL', 'АКТИВЕН', 'LIVE') : tr('QORALAMA', 'ЧЕРНОВИК', 'DRAFT')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Lessons */}
        <div className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">{tr('So‘nggi darslar', 'Недавние уроки', 'Recent lessons')}</h3>
              <p className="text-[11px] text-slate-400">{tr('Kurslardan olingan darslar', 'Уроки из курсов', 'Lessons from active courses')}</p>
            </div>
            <Link href="/admin/lessons" className="text-xs text-neon-cyan hover:underline">
              {tr('Darslar', 'Уроки', 'Manage lessons')} →
            </Link>
          </div>
          <div className="space-y-2.5">
            {metrics.recentLessons.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">{tr('Hali darslar yöq.', 'Уроков пока нет.', 'No lessons yet.')}</p>
            ) : (
              metrics.recentLessons.map(({ course, level }) => (
                <div
                  key={`${course.id}-${level.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 hover:border-white/15 transition"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">
                      {formatText(level.translations?.[language]?.title || level.title)}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      {formatText(course.translations?.[language]?.title || course.title)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] font-mono uppercase text-slate-300">
                    {level.editorLanguage || course.languageCode}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
