'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CourseCard } from '@/components/courses/CourseCard';
import { useI18n } from '@/components/providers';
import { useCourseStore } from '@/store/courseStore';

export default function CoursesPage() {
  const { t, tr, formatText } = useI18n();
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);
  const initialized = useCourseStore(state => state.initialized);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');

  const totalLessons = useMemo(
    () => courses.reduce((sum, c) => sum + (c.levels?.length || 0), 0),
    [courses],
  );

  const filteredCourses = useMemo(() => {
    const query = formatText(search.trim()).toLocaleLowerCase();
    return courses.filter(course => {
      const searchableText = formatText(`${course.title} ${course.description} ${course.languageCode}`).toLocaleLowerCase();
      const matchesSearch = !query || searchableText.includes(query);
      return matchesSearch && (difficulty === 'all' || course.difficulty === difficulty);
    });
  }, [courses, difficulty, formatText, search]);

  const filterTabs: Array<{ id: 'all' | 'beginner' | 'intermediate' | 'advanced'; label: string }> = [
    { id: 'all', label: tr('Barçasi', 'Все', 'All') },
    { id: 'beginner', label: t('beginner') },
    { id: 'intermediate', label: t('intermediate') },
    { id: 'advanced', label: t('advanced') },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050711]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(59,130,246,0.22),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[1220px] px-4 py-12 sm:px-6 lg:px-8">
        {/* Catalog Hero Header */}
        <section className="mb-10 flex flex-col justify-between gap-6 rounded-3xl border border-white/10 bg-[#0b1022]/85 p-6 backdrop-blur-xl sm:p-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-neon-cyan/25 bg-neon-cyan/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-neon-cyan">
              {tr('Interaktiv katalog', 'Интерактивный каталог', 'Structured Tracks')}
            </span>
            <h1 className="mt-3 font-[Space_Grotesk] text-3xl font-bold tracking-tight text-white sm:text-5xl">
              {t('allCourses')}
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-400 sm:text-base">
              {t('chooseCourse')}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-center min-w-[100px]">
              <p className="font-[Space_Grotesk] text-2xl font-bold text-white">{courses.length}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">{t('statsCourses')}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-center min-w-[100px]">
              <p className="font-[Space_Grotesk] text-2xl font-bold text-neon-cyan">{totalLessons}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">{t('statsLessons')}</p>
            </div>
          </div>
        </section>

        {/* Filter & Search Toolbar */}
        <section className="mb-8 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0a0f20]/80 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDifficulty(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition-all ${
                  difficulty === tab.id
                    ? 'bg-gradient-to-r from-[#5b8cff] to-[#7346ff] text-white shadow-md'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <input
              id="course-search"
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder={tr('Kurs qidiriş...', 'Поиск курса...', 'Search tracks...')}
              className="w-full rounded-xl border border-white/10 bg-[#060914] py-2.5 pl-4 pr-4 text-xs text-white placeholder:text-slate-500 focus:border-neon-cyan focus:outline-none"
            />
          </div>
        </section>

        {/* Course Grid */}
        {!initialized ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(n => (
              <div key={n} className="h-56 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]" />
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map(course => (
              <CourseCard key={course.id} course={course as any} />
            ))}
          </section>
        ) : (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
            <h2 className="text-lg font-bold text-white">
              {courses.length === 0 ? t('noCourses') : tr('Heç nima topilmadi', 'Курсы не найдены', 'No matching tracks')}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {courses.length === 0 ? t('checkBackCourses') : tr('Boshqa kalit so‘z yoki darajani tanlang.', 'Попробуйте другой запрос или уровень.', 'Try a different keyword or difficulty level.')}
            </p>
            {(search || difficulty !== 'all') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setDifficulty('all'); }}
                className="mt-5 rounded-full border border-neon-cyan/40 bg-neon-cyan/10 px-5 py-2 text-xs font-semibold text-neon-cyan hover:bg-neon-cyan/20"
              >
                {tr('Filtrlarni tozalaş', 'Сбросить фильтры', 'Reset filters')}
              </button>
            )}
          </div>
        )}

        {/* Bottom Roadmap Banner */}
        <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-3xl border border-indigo-400/20 bg-gradient-to-r from-[#111735] to-[#171232] p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-[Space_Grotesk] text-xl font-bold text-white">
              {tr('Qaysi kursdan boshlashni bilmayapsizmi?', 'Не знаете, какой курс выбрать?', 'Not sure which track comes first?')}
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {tr('Interaktiv o‘quv yo‘l xaritasi sizga ketma-ketlikni ko‘rsatadi.', 'Откройте карту пути и идите шаг за шагом.', 'Follow our step-by-step developer skill tree.')}
            </p>
          </div>
          <Link
            href="/roadmap"
            className="shrink-0 rounded-full bg-gradient-to-r from-[#5b8cff] to-[#a83dff] px-5 py-2.5 text-xs font-bold text-white shadow-lg"
          >
            {t('roadmap')} →
          </Link>
        </section>
      </div>
    </main>
  );
}
