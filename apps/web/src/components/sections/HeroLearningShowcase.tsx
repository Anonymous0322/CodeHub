'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { courseMatchesCategory, useCourseStore, type CourseItem } from '@/store/courseStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';

interface RoadmapPoint {
  course: CourseItem;
  progress: number;
  percentage: number;
}

function CourseBrandIcon({ title, languageCode }: Pick<CourseItem, 'title' | 'languageCode'>) {
  const course = `${title} ${languageCode}`.toLowerCase();
  const iconClassName = 'h-8 w-8 shrink-0 object-contain';

  if (course.includes('html')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}>
        <path fill="#e34f26" d="M3 2h18l-1.64 18L12 22l-7.36-2L3 2Z" />
        <text x="12" y="17" fill="#fff" fontSize="13" fontWeight="700" textAnchor="middle">
          5
        </text>
      </svg>
    );
  }
  if (course.includes('css')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}>
        <path fill="#1572b6" d="M3 2h18l-1.64 18L12 22l-7.36-2L3 2Z" />
        <text x="12" y="17" fill="#fff" fontSize="13" fontWeight="700" textAnchor="middle">
          3
        </text>
      </svg>
    );
  }
  if (course.includes('javascript') || course.includes('java script') || course.includes(' js')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}>
        <path fill="#f7df1e" d="M2 2h20v20H2z" />
        <text x="12" y="17" fill="#111" fontSize="9" fontWeight="700" textAnchor="middle">
          JS
        </text>
      </svg>
    );
  }
  if (course.includes('typescript') || course.includes(' ts')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}>
        <path fill="#3178c6" d="M2 2h20v20H2z" />
        <text x="12" y="17" fill="#fff" fontSize="9" fontWeight="700" textAnchor="middle">
          TS
        </text>
      </svg>
    );
  }
  if (course.includes('python')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}>
        <path
          fill="#3776ab"
          d="M11.8 2c-4.2 0-4 .0-4 .0C5.2 2 4 3.1 4 5.2v2.3h4.8v.8H2.9C1.5 8.3 1 9.8 1 12s.5 3.7 1.9 3.7h1.3v-2.1c0-1.7 1.4-3.1 3.1-3.1h5.1c1.3 0 2.4-1.1 2.4-2.4V5.2C14.8 3.1 13.8 2 11.8 2Z"
        />
        <path
          fill="#ffd43b"
          d="M12.2 22c4.2 0 4 0 4 0 2.6 0 3.8-1.1 3.8-3.2v-2.3h-4.8v-.8h5.9c1.4 0 1.9-1.5 1.9-3.7s-.5-3.7-1.9-3.7h-1.3v2.1c0 1.7-1.4 3.1-3.1 3.1h-5.1c-1.3 0-2.4 1.1-2.4 2.4v2.9c0 2.1 1 3.2 3 3.2Z"
        />
      </svg>
    );
  }
  if (course.includes('react')) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={`${iconClassName} fill-none stroke-[#61dafb] stroke-[1.5]`}
      >
        <ellipse cx="12" cy="12" rx="10" ry="3.8" />
        <ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(120 12 12)" />
        <circle cx="12" cy="12" r="1.5" className="fill-[#61dafb]" />
      </svg>
    );
  }
  if (course.includes('sql')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}>
        <ellipse cx="12" cy="5" rx="8.5" ry="3" fill="#4479a1" />
        <path
          d="M3.5 5v6c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3V5M3.5 11v6c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3v-6"
          fill="#4479a1"
        />
        <path
          d="M3.5 5c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3"
          fill="none"
          stroke="#fff"
          strokeOpacity=".8"
        />
      </svg>
    );
  }
  if (course.includes('git')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}>
        <path
          fill="#f05032"
          d="M23.5 11.1 12.9.5a1.7 1.7 0 0 0-2.4 0L8.3 2.7l2.8 2.8a2 2 0 0 1 2.5 2.5l2.7 2.7a2 2 0 1 1-1.2 1.2l-2.5-2.5v6.5a2 2 0 1 1-1.7 0V9.2a2 2 0 0 1-1.1-2.6L7 4.1.5 10.7a1.7 1.7 0 0 0 0 2.4l10.6 10.4a1.7 1.7 0 0 0 2.4 0l10-10a1.7 1.7 0 0 0 0-2.4Z"
        />
      </svg>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold uppercase text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300"
    >
      {languageCode.slice(0, 2)}
    </span>
  );
}

export function HeroLearningShowcase() {
  const courses = useCourseStore((state) => state.courses);
  const categories = useCourseStore((state) => state.categories);
  const selectedCategoryId = useCourseStore((state) => state.selectedCategoryId);
  const initialized = useCourseStore((state) => state.initialized);
  const syncError = useCourseStore((state) => state.syncError);
  const initialize = useCourseStore((state) => state.initialize);
  const completedLessonIds = useLearningProgressStore((state) => state.completedLessonIds);
  const reduceMotion = useReducedMotion();
  const selectedCategory = categories.find((category) => category.id === selectedCategoryId);

  useEffect(() => {
    if (!initialized) void initialize();
  }, [initialize, initialized]);

  const points = useMemo<RoadmapPoint[]>(() => {
    const activeCourses = courses
      .filter(
        (course) =>
          course.isActive && selectedCategoryId && courseMatchesCategory(course, selectedCategoryId)
      )
      .sort((first, second) => first.orderIndex - second.orderIndex);
    return activeCourses.map((course) => {
      const progress = (course.levels || []).filter((level) =>
        completedLessonIds.includes(`${course.id}:${level.id}`)
      ).length;
      const total = course.levels?.length || 0;

      return {
        course,
        progress,
        percentage: total > 0 ? Math.round((progress / total) * 100) : 0,
      };
    });
  }, [completedLessonIds, courses, selectedCategoryId]);

  const completedCourses = points.filter((point) => point.percentage === 100).length;
  const isTrackComplete = points.length > 0 && completedCourses === points.length;
  const completedLevels = points.reduce((sum, point) => sum + point.progress, 0);
  const trackXp = completedLevels * 20;

  const getCourseStatus = (point: RoadmapPoint) => {
    const isComplete = point.percentage === 100;
    const status = isComplete ? 'COMPLETE' : 'READY';
    return { isComplete, status, percentage: point.percentage };
  };

  const renderCourseContent = (
    point: RoadmapPoint,
    status: string,
    isComplete: boolean,
    percentage: number
  ) => {
    const language = `${point.course.title} ${point.course.languageCode}`.toLowerCase();
    const haloClass = language.includes('html')
      ? 'shadow-[0_0_18px_rgba(227,79,38,0.3)]'
      : language.includes('css')
        ? 'shadow-[0_0_18px_rgba(21,114,182,0.3)]'
        : language.includes('javascript') || language.includes(' js')
          ? 'shadow-[0_0_18px_rgba(247,223,30,0.3)]'
          : language.includes('python')
            ? 'shadow-[0_0_18px_rgba(55,118,171,0.35)]'
            : 'shadow-[0_0_18px_rgba(99,102,241,0.2)]';

    return (
      <>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/80 dark:bg-white/5 ${haloClass}`}
        >
          {point.course.iconUrl ? (
            <img src={point.course.iconUrl} alt="" className="h-8 w-8 shrink-0 object-contain" />
          ) : (
            <CourseBrandIcon title={point.course.title} languageCode={point.course.languageCode} />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate whitespace-nowrap text-sm font-bold leading-tight text-slate-900 dark:text-zinc-100">
            {point.course.title}
          </span>
          <span
            className={`mt-1 flex items-center gap-1.5 text-[9px] font-bold tracking-wide ${isComplete ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'}`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${isComplete ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-indigo-400 shadow-[0_0_7px_rgba(99,102,241,0.7)]'}`}
            />
            <span>{status}</span>
          </span>
        </span>
        {isComplete ? (
          <span
            aria-label="Completed"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-sm font-bold text-emerald-600 dark:text-emerald-400"
          >
            ✓
          </span>
        ) : (
          <span
            aria-label={`${percentage}% complete`}
            className="shrink-0 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-bold tabular-nums text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300"
          >
            {percentage}%
          </span>
        )}
      </>
    );
  };

  const openTrackPicker = () => {
    window.dispatchEvent(new Event('codehub:open-track-modal'));
  };

  return (
    <div className="w-full min-w-0 max-w-full overflow-x-clip">
      <div className="mb-4 flex min-w-0 items-center justify-between gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700 dark:text-zinc-200">
          {selectedCategory?.name || 'Choose a learning track'}
        </p>
        <span className="shrink-0 whitespace-nowrap rounded-full border border-indigo-200/80 bg-white/90 px-2.5 py-1.5 text-[10px] font-bold tabular-nums text-slate-700 dark:border-white/15 dark:bg-zinc-900/85 dark:text-zinc-200">
          {isTrackComplete ? 'Level 2' : 'Level 1'} · {completedCourses}/{points.length} · {trackXp}{' '}
          XP
        </span>
        <button
          type="button"
          onClick={openTrackPicker}
          className="shrink-0 rounded-full border border-indigo-200/80 bg-white/80 px-2.5 py-1.5 text-[10px] font-semibold text-indigo-700 transition-colors hover:border-indigo-400 dark:border-white/15 dark:bg-zinc-900/70 dark:text-indigo-300"
        >
          {selectedCategory ? 'Change track' : 'Choose track'}
        </button>
      </div>
      <div
        role="region"
        aria-label="Interactive course roadmap"
        className="mx-auto grid w-full min-w-0 max-w-[520px] grid-cols-1 gap-3 min-[420px]:grid-cols-2"
      >
        {points.map((point, index) => {
          const { isComplete, status, percentage } = getCourseStatus(point);

          return (
            <motion.div
              key={point.course.id}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.35,
                delay: reduceMotion ? 0 : index * 0.04,
              }}
              className="min-w-0"
            >
              <Link
                href={`/courses/${point.course.slug || point.course.id}`}
                aria-label={`${point.course.title} course — ${status.toLowerCase()}`}
                className="group flex min-h-[64px] min-w-0 items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm shadow-slate-900/5 transition-colors hover:border-indigo-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-white/15 dark:bg-zinc-900/80 dark:shadow-black/20"
              >
                {renderCourseContent(point, status, isComplete, percentage)}
              </Link>
            </motion.div>
          );
        })}
        {points.length === 0 && initialized && !syncError && (
          <div className="col-span-full rounded-xl border border-slate-200 bg-white/85 px-4 py-5 text-center text-sm text-slate-600 dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300">
            {selectedCategoryId
              ? 'Courses will appear here as they become available.'
              : 'Choose a learning track to see your roadmap.'}
          </div>
        )}
      </div>
      {syncError && (
        <p
          role="status"
          className="mt-2 max-w-full text-center text-xs text-rose-700 dark:text-rose-300"
        >
          {syncError}
        </p>
      )}
    </div>
  );
}
