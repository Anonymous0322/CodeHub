'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CourseCard } from '@/components/courses/CourseCard';
import { useI18n } from '@/components/ui/providers';
import { useAuthStore } from '@/store/authStore';
import { courseMatchesCategory, useCourseStore } from '@/store/courseStore';

export default function CoursesPage() {
  const { t, tr, formatText } = useI18n();
  const currentUser = useAuthStore(state => state.currentUser);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);
  const categories = useCourseStore(state => state.categories).filter(category => category.isActive);
  const initialized = useCourseStore(state => state.initialized);
  const selectedCategoryId = useCourseStore(state => state.selectedCategoryId);
  const syncError = useCourseStore(state => state.syncError);
  const setSelectedCategoryId = useCourseStore(state => state.setSelectedCategoryId);
  const syncSelectedCategoryPreference = useCourseStore(state => state.syncSelectedCategoryPreference);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');

  useEffect(() => {
    if (currentUser) void syncSelectedCategoryPreference(currentUser.id);
  }, [currentUser, syncSelectedCategoryPreference]);

  const activeCategory = categories.find(category => category.id === activeCategoryId) || null;
  const trackCourses = useMemo(
    () => activeCategory ? courses.filter(course => courseMatchesCategory(course, activeCategory.id)) : [],
    [activeCategory, courses],
  );
  const totalLessons = useMemo(
    () => courses.reduce((sum, course) => sum + (course.levels?.length || 0), 0),
    [courses],
  );
  const filteredCourses = useMemo(() => {
    const query = formatText(search.trim()).toLocaleLowerCase();
    return trackCourses.filter(course => {
      const searchableText = formatText(`${course.title} ${course.description} ${course.languageCode}`).toLocaleLowerCase();
      const matchesSearch = !query || searchableText.includes(query);
      return matchesSearch && (difficulty === 'all' || course.difficulty === difficulty);
    });
  }, [difficulty, formatText, search, trackCourses]);

  const filterTabs: Array<{ id: 'all' | 'beginner' | 'intermediate' | 'advanced'; label: string }> = [
    { id: 'all', label: tr('Barçasi', 'Все', 'All') },
    { id: 'beginner', label: t('beginner') },
    { id: 'intermediate', label: t('intermediate') },
    { id: 'advanced', label: t('advanced') },
  ];

  const openTrack = (categoryId: string) => {
    setActiveCategoryId(categoryId);
    setSearch('');
    setDifficulty('all');
    void setSelectedCategoryId(categoryId);
  };

  return (
    <main className="min-h-screen bg-bg-primary text-text-primary">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="ch-surface mb-8 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="ch-badge text-accent-secondary">
              {tr('Yo‘nalishlar bo‘yicha o‘rganing', 'Учитесь по направлениям', 'Learn by track')}
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
              {activeCategory?.name || tr('O‘rganish yo‘nalishlari', 'Направления обучения', 'Learning tracks')}
            </h1>
            <p className="mt-2 text-sm text-text-secondary sm:text-base">
              {activeCategory?.description || t('chooseCourse')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="min-w-[100px] rounded-xl border border-border-subtle bg-bg-secondary px-5 py-3 text-center">
              <p className="text-2xl font-bold text-text-primary">{courses.length}</p>
              <p className="text-[10px] uppercase tracking-wider text-text-secondary">{t('statsCourses')}</p>
            </div>
            <div className="min-w-[100px] rounded-xl border border-border-subtle bg-bg-secondary px-5 py-3 text-center">
              <p className="text-2xl font-bold text-accent-secondary">{totalLessons}</p>
              <p className="text-[10px] uppercase tracking-wider text-text-secondary">{t('statsLessons')}</p>
            </div>
          </div>
        </section>

        {!initialized ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(number => <div key={number} className="ch-surface h-52 animate-pulse" />)}
          </div>
        ) : activeCategory ? (
          <>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setActiveCategoryId(null)}
                className="w-fit rounded-xl border border-border-subtle bg-bg-secondary px-4 py-2 text-sm font-semibold text-text-primary transition-colors hover:border-accent-secondary"
              >
                ← {tr('Yo‘nalishlar', 'Направления', 'Learning tracks')}
              </button>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-secondary p-1.5">
                  {filterTabs.map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDifficulty(tab.id)}
                      className={`rounded-xl px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                        difficulty === tab.id ? 'ch-btn-primary' : 'text-text-secondary hover:text-text-primary'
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
                  className="ch-input w-full px-4 py-2 text-xs sm:w-64"
                />
              </div>
            </div>
            {filteredCourses.length > 0 ? (
              <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredCourses.map(course => <CourseCard key={course.id} course={course as any} />)}
              </section>
            ) : (
              <div className="ch-surface p-12 text-center">
                <h2 className="text-lg font-bold text-text-primary">
                  {trackCourses.length === 0
                    ? tr('Bu yo‘nalishda hozircha kurs yo‘q.', 'В этом направлении пока нет курсов.', 'No courses in this track yet.')
                    : tr('Heç nima topilmadi', 'Курсы не найдены', 'No matching courses')}
                </h2>
                {(search || difficulty !== 'all') && (
                  <button type="button" onClick={() => { setSearch(''); setDifficulty('all'); }} className="ch-btn-secondary mt-4 px-5 py-2 text-xs">
                    {tr('Filtrlarni tozalaş', 'Сбросить фильтры', 'Reset filters')}
                  </button>
                )}
              </div>
            )}
          </>
        ) : categories.length > 0 ? (
          <section aria-label={tr('O‘rganish yo‘nalishlari', 'Направления обучения', 'Learning tracks')} className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {categories.map(category => {
              const categoryCourses = courses.filter(course => courseMatchesCategory(course, category.id));
              const languageCount = new Set(categoryCourses.map(course => course.languageCode)).size;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => openTrack(category.id)}
                  className={`ch-surface ch-surface-hover group flex min-h-56 flex-col items-start p-6 text-left transition-all ${
                    selectedCategoryId === category.id ? 'border-accent-secondary/50' : ''
                  }`}
                >
                  <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-border-subtle bg-bg-secondary text-3xl">
                    {category.icon}
                  </span>
                  <h2 className="text-xl font-bold text-text-primary">{category.name}</h2>
                  <p className="mt-2 flex-1 text-sm leading-6 text-text-secondary">{category.description}</p>
                  <div className="mt-5 flex w-full items-center justify-between border-t border-border-subtle pt-4 text-xs">
                    <span className="text-text-secondary">
                      {categoryCourses.length} {tr('kurs', 'курсов', 'courses')} · {languageCount} {tr('til', 'языков', 'languages')}
                    </span>
                    <span className="font-semibold text-accent-primary">{tr('Ko‘rish', 'Открыть', 'Explore')} →</span>
                  </div>
                </button>
              );
            })}
          </section>
        ) : (
          <div className="ch-surface p-12 text-center">
            <h2 className="text-lg font-bold text-text-primary">{tr('Hozircha yo‘nalishlar yo‘q.', 'Направлений пока нет.', 'No learning tracks yet.')}</h2>
            <p className="mt-2 text-sm text-text-secondary">{tr('Kurslar katalogi tez orada yangilanadi.', 'Каталог курсов скоро обновится.', 'The course catalog will be updated soon.')}</p>
          </div>
        )}

        {syncError && <p role="status" className="mt-4 text-xs text-amber-600">{syncError}</p>}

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
