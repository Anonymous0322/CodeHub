'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CourseCard } from '@/components/courses/CourseCard';
import { useI18n } from '@/components/ui/providers';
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
    <main className="min-h-screen bg-bg-primary text-text-primary">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="ch-surface mb-8 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="ch-badge text-accent-secondary">
              {tr('Interaktiv katalog', 'Интерактивный каталог', 'Course Catalog')}
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
              {t('allCourses')}
            </h1>
            <p className="mt-2 text-sm text-text-secondary sm:text-base">{t('chooseCourse')}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="rounded-xl border border-border-subtle bg-bg-secondary px-5 py-3 text-center min-w-[100px]">
              <p className="text-2xl font-bold text-text-primary">{courses.length}</p>
              <p className="text-[10px] uppercase tracking-wider text-text-secondary">{t('statsCourses')}</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-secondary px-5 py-3 text-center min-w-[100px]">
              <p className="text-2xl font-bold text-accent-secondary">{totalLessons}</p>
              <p className="text-[10px] uppercase tracking-wider text-text-secondary">{t('statsLessons')}</p>
            </div>
          </div>
        </section>

        <section className="ch-surface mb-8 flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDifficulty(tab.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                  difficulty === tab.id
                    ? 'ch-btn-primary'
                    : 'text-text-secondary hover:bg-bg-secondary hover:text-text-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <input
            id="course-search"
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder={tr('Kurs qidiriş...', 'Поиск курса...', 'Search courses...')}
            className="ch-input w-full px-4 py-2 text-xs sm:max-w-xs"
          />
        </section>

        {!initialized ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(n => <div key={n} className="ch-surface h-52 animate-pulse" />)}
          </div>
        ) : filteredCourses.length > 0 ? (
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map(course => <CourseCard key={course.id} course={course as any} />)}
          </section>
        ) : (
          <div className="ch-surface p-12 text-center">
            <h2 className="text-lg font-bold text-text-primary">
              {courses.length === 0 ? t('noCourses') : tr('Heç nima topilmadi', 'Курсы не найдены', 'No matching courses')}
            </h2>
            {(search || difficulty !== 'all') && (
              <button type="button" onClick={() => { setSearch(''); setDifficulty('all'); }} className="ch-btn-secondary mt-4 px-5 py-2 text-xs">
                {tr('Filtrlarni tozalaş', 'Сбросить фильтры', 'Reset filters')}
              </button>
            )}
          </div>
        )}

        <section className="ch-surface mt-10 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-xl font-bold text-text-primary">
              {tr('Qaysi kursdan boshlashni bilmayapsizmi?', 'Не знаете, с чего начать?', 'Not sure which track comes first?')}
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              {tr('Yo‘l xaritasi sizga bosqichma-bosqich tartibni ko‘rsatadi.', 'Откройте карту пути и идите шаг за шагом.', 'Follow our structured developer roadmap.')}
            </p>
          </div>
          <Link href="/roadmap" className="ch-btn-primary shrink-0 px-5 py-2.5 text-xs">
            {t('roadmap')} →
          </Link>
        </section>
      </div>
    </main>
  );
}
