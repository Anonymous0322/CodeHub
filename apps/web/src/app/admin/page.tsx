'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ChartNoAxesCombined, ClipboardCheck, FileText, Plus, Sparkles, Users, type LucideIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '@/components/ui/providers';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { getSupabase } from '@/lib/supabase';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { CourseIcon } from '@/components/courses/CourseIcon';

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

interface DashboardStatCard {
  label: string;
  value: number | null;
  sub: string;
  icon: LucideIcon;
  accent: string;
  href: string;
  sparkline?: number[];
  sparklineColor?: string;
}

function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const range = Math.max(1, Math.max(...data) - min);
  const points = data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 28 - ((value - min) / range) * 24;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 100 32" className="h-8 w-20 overflow-visible" aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AdminDashboardPage() {
  const { currentUser, users } = useAuthStore();
  const { courses } = useCourseStore();
  const { tr, language, formatText, theme } = useI18n();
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

  const locale = language === 'uz' ? 'uz-UZ' : language === 'ru' ? 'ru-RU' : 'en-US';

  const statCards: DashboardStatCard[] = [
    {
      label: tr('Jami kurslar', 'Всего курсов', 'Total courses'),
      value: metrics.totalCourses,
      sub: `${metrics.activeCourses} ${tr('ta faol', 'активных', 'active')}`,
      icon: BookOpen,
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-500/10 dark:border-indigo-400/20',
      href: '/admin/courses',
    },
    {
      label: tr('Jami darslar', 'Всего уроков', 'Total lessons'),
      value: metrics.totalLessons,
      sub: tr('Interaktiv darslar', 'Интерактивные уроки', 'Interactive lessons'),
      icon: FileText,
      accent: 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-500/10 dark:border-blue-400/20',
      href: '/admin/lessons',
    },
    {
      label: tr('Jami testlar', 'Всего тестов', 'Total tests'),
      value: metrics.totalTests,
      sub: tr('Quiz modullari', 'Модули викторин', 'Quiz modules'),
      icon: ClipboardCheck,
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-500/10 dark:border-indigo-400/20',
      href: '/admin/tests',
    },
    {
      label: tr('Ro‘yxatdan o‘tganlar', 'Зарегистрировано', 'Registered users'),
      value: metrics.totalUsers,
      sub: `${metrics.activeUsers} ${tr('ta faol hisob', 'активных аккаунтов', 'active accounts')}`,
      icon: Users,
      accent: 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-500/10 dark:border-blue-400/20',
      sparkline: activitySeries.map(point => Number(point.new_users || 0)),
      sparklineColor: '#3B82F6',
      href: '/admin/users',
    },
    {
      label: tr('Faol foydalanuvchilar (7 kun)', 'Активные (7 дней)', 'Active users (7d)'),
      value: metrics.activeLast7Days,
      sub: metrics.activeLast7Days === null
        ? tr('RPC migratsiya kutilmoqda', 'Требуется SQL миграция', 'Requires SQL migration')
        : tr('Oxirgi 7 kundagi faollik', 'Активность за 7 дней', 'Active in last 7 days'),
      icon: ChartNoAxesCombined,
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-500/10 dark:border-indigo-400/20',
      sparkline: activitySeries.map(point => Number(point.active_learners || 0)),
      sparklineColor: '#6366F1',
      href: '/admin/analytics',
    },
  ];

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 pb-1 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-300">
            {tr('Boshqaruv paneli', 'Панель управления', 'Overview Dashboard')}
          </p>
          <h1 className="mt-1 font-[Space_Grotesk] text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-3xl">
            {tr('Xush kelibsiz', 'Добро пожаловать', 'Welcome back')}, {currentUser?.name}
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400 sm:text-sm">
            {tr('CodeHub platformasining real Supabase statistikalari va tezkor boshqaruv vositalari.', 'Реальная статистика CodeHub из Supabase и быстрые инструменты управления.', 'Live CodeHub metrics from Supabase and quick management shortcuts.')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/ai-generator"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-400/30 hover:bg-indigo-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-indigo-500/10"
          >
            <Sparkles size={14} className="text-indigo-300" />
            <span>{tr('AI Dars yaratish', 'AI Генератор', 'Generate with AI')}</span>
          </Link>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400"
          >
            <Plus size={14} />
            <span>{tr('Kurs qo‘shish', 'Новый курс', 'Add course')}</span>
          </Link>
          <Link
            href="/admin/import-export"
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 sm:inline-flex dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20"
          >
            <ChartNoAxesCombined size={14} />
            <span>JSON Import</span>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="admin-card group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 backdrop-blur-xl transition-all hover:border-indigo-400/30 dark:border-white/10 dark:bg-zinc-900/60 dark:hover:bg-zinc-900/80"
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg border ${card.accent}`}>
                  <Icon size={17} strokeWidth={1.8} />
                </div>
                {card.sparkline && <MiniSparkline data={card.sparkline} color={card.sparklineColor || '#6366F1'} />}
                <span className="font-[Space_Grotesk] text-2xl font-bold tabular-nums text-slate-900 dark:text-zinc-100">
                  {card.value === null ? '—' : <AnimatedNumber value={card.value} locale={locale} />}
                </span>
              </div>
              <p className="mt-3 text-xs font-semibold text-slate-900 dark:text-zinc-100">{card.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-zinc-400">{card.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Notice if optional RPC stats migration isn't applied yet */}
      {statsUnavailable && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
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
        <div className="admin-card lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/60">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                {tr('Foydalanuvchi faolligi (oxirgi 14 kun)', 'Активность пользователей (14 дней)', 'User activity (last 14 days)')}
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                {tr('Real Supabase ma’lumotlari asosida', 'На основе реальных данных Supabase', 'Based on live Supabase records')}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-400" />
                {tr('Faol o‘quvchilar', 'Активные', 'Active learners')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-400" />
                {tr('Yangi hisoblar', 'Новые', 'New signups')}
              </span>
            </div>
          </div>

          {activitySeries.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-200 px-4 text-center text-xs text-slate-600 dark:border-white/10 dark:text-zinc-400">
              {tr(
                'Faollik grafigi ma’lumotlari hali mavjud emas (migratsiya qo‘llanmagan).',
                'Данные графика активности пока недоступны (миграция не применена).',
                'Activity chart data is not available yet (run the SQL migration to populate).',
              )}
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activitySeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="activeLearnersFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366F1" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#6366F1" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="newUsersFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={theme === 'light' ? '#CBD5E1' : '#27272A'} strokeDasharray="3 5" />
                  <XAxis
                    dataKey="day"
                    tickFormatter={(day: string) => day.slice(5)}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={20}
                    tick={{ fill: theme === 'light' ? '#475569' : '#A1A1AA', fontSize: 10 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    width={34}
                    tick={{ fill: theme === 'light' ? '#475569' : '#A1A1AA', fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'light' ? '#FFFFFF' : '#18181B',
                      border: `1px solid ${theme === 'light' ? '#E2E8F0' : 'rgba(255,255,255,0.12)'}`,
                      borderRadius: 10,
                      fontSize: 11,
                    }}
                    labelStyle={{ color: theme === 'light' ? '#475569' : '#A1A1AA', marginBottom: 4 }}
                    itemStyle={{ padding: 0, color: theme === 'light' ? '#0F172A' : '#FAFAFA' }}
                    formatter={(value, name) => [
                      value,
                      name === 'active_learners'
                        ? tr('Faol o‘quvchilar', 'Активные', 'Active learners')
                        : tr('Yangi hisoblar', 'Новые', 'New signups'),
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="active_learners"
                    stroke="#6366F1"
                    strokeWidth={2}
                    fill="url(#activeLearnersFill)"
                    activeDot={{ r: 4, strokeWidth: 0, fill: '#818CF8' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="new_users"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    fill="url(#newUsersFill)"
                    activeDot={{ r: 4, strokeWidth: 0, fill: '#60A5FA' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Completion & Moderation Summary */}
        <div className="admin-card flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/60">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              {tr('O‘qish va moderatsiya', 'Обучение и модерация', 'Completions & moderation')}
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-zinc-400">
              {tr('Joriy platforma ko‘rsatkichlari', 'Текущие показатели платформы', 'Current platform counters')}
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-white/5 dark:bg-white/[0.02]">
              <span className="text-slate-600 dark:text-slate-400">{tr('Yakunlangan darslar', 'Завершённые уроки', 'Lesson completions')}</span>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {metrics.totalLessonCompletions === null ? tr('Mavjud emas', 'Н/Д', 'N/A') : metrics.totalLessonCompletions}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-white/5 dark:bg-white/[0.02]">
              <span className="text-slate-600 dark:text-slate-400">{tr('Topshirilgan testlar', 'Попытки тестов', 'Quiz attempts')}</span>
              <span className="font-mono font-bold text-blue-700 dark:text-blue-300">
                {metrics.totalQuizAttempts === null ? tr('Mavjud emas', 'Н/Д', 'N/A') : metrics.totalQuizAttempts}
              </span>
            </div>
            <Link
              href="/admin/feedback"
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 transition hover:border-indigo-400/30 dark:border-white/5 dark:bg-white/[0.02]"
            >
              <span className="text-slate-600 dark:text-slate-400">{tr('Ochiq fikrlar', 'Открытые отзывы', 'Open feedback')}</span>
              <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                {metrics.openFeedback === null ? tr('Mavjud emas', 'Н/Д', 'N/A') : metrics.openFeedback}
              </span>
            </Link>
            <Link
              href="/admin/reports"
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 transition hover:border-blue-400/30 dark:border-white/5 dark:bg-white/[0.02]"
            >
              <span className="text-slate-600 dark:text-slate-400">{tr('Ochiq shikoyatlar', 'Открытые жалобы', 'Open reports')}</span>
              <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                {metrics.openReports === null ? tr('Mavjud emas', 'Н/Д', 'N/A') : metrics.openReports}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Popular Courses & Recent Lessons */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Popular Courses by Content Volume */}
        <div className="admin-card rounded-2xl border border-slate-200 bg-white p-5 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/60">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">{tr('Eng katta kurslar', 'Крупнейшие курсы', 'Top courses by content')}</h3>
              <p className="text-[11px] text-slate-600 dark:text-zinc-400">{tr('Dars va testlar soni bo‘yicha', 'По количеству уроков и тестов', 'Sorted by total lessons and tests')}</p>
            </div>
            <Link href="/admin/courses" className="text-xs text-indigo-700 hover:underline dark:text-indigo-300">
              {tr('Barchasi', 'Все', 'Manage all')} →
            </Link>
          </div>
          <div className="space-y-2.5">
            {metrics.popularCourses.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-600 dark:text-zinc-400">{tr('Hozircha kurslar yo‘q.', 'Курсов пока нет.', 'No courses yet.')}</p>
            ) : (
              metrics.popularCourses.map(course => (
                <div
                  key={course.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 transition hover:border-slate-300 dark:border-white/5 dark:bg-white/[0.02] dark:hover:border-white/15"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 dark:border-indigo-400/20 dark:bg-indigo-500/10">
                      <CourseIcon
                        course={course}
                        className="h-6 w-6 object-contain"
                        fallbackClassName="font-mono text-xs font-bold uppercase text-indigo-700 dark:text-indigo-300"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-zinc-100">
                        {formatText(course.translations?.[language]?.title || course.title)}
                      </p>
                      <p className="text-[10px] text-slate-600 dark:text-zinc-400">
                        {course.levels?.filter(l => l.kind !== 'test').length || 0} {tr('dars', 'уроков', 'lessons')} ·{' '}
                        {course.levels?.filter(l => l.kind === 'test').length || 0} {tr('test', 'тестов', 'tests')}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
                      course.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30'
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
        <div className="admin-card rounded-2xl border border-slate-200 bg-white p-5 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/60">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">{tr('So‘nggi darslar', 'Недавние уроки', 'Recent lessons')}</h3>
              <p className="text-[11px] text-slate-600 dark:text-zinc-400">{tr('Kurslardan olingan darslar', 'Уроки из курсов', 'Lessons from active courses')}</p>
            </div>
            <Link href="/admin/lessons" className="text-xs text-indigo-700 hover:underline dark:text-indigo-300">
              {tr('Darslar', 'Уроки', 'Manage lessons')} →
            </Link>
          </div>
          <div className="space-y-2.5">
            {metrics.recentLessons.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-600 dark:text-zinc-400">{tr('Hali darslar yo‘q.', 'Уроков пока нет.', 'No lessons yet.')}</p>
            ) : (
              metrics.recentLessons.map(({ course, level }) => (
                <div
                  key={`${course.id}-${level.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 transition hover:border-slate-300 dark:border-white/5 dark:bg-white/[0.02] dark:hover:border-white/15"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-zinc-100">
                      {formatText(level.translations?.[language]?.title || level.title)}
                    </p>
                    <p className="truncate text-[10px] text-slate-600 dark:text-zinc-400">
                      {formatText(course.translations?.[language]?.title || course.title)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-mono uppercase text-slate-700 dark:bg-white/5 dark:border-white/10 dark:text-slate-300">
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
