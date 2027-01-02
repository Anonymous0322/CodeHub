'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { courseMatchesCategory, useCourseStore, type CourseItem } from '@/store/courseStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';

interface RoadmapPoint {
  course: CourseItem;
  x: number;
  y: number;
  progress: number;
  total: number;
  percentage: number;
}

const desktopXPositions = [190, 540, 350, 690, 480, 800, 580, 690];

function CourseBrandIcon({ title, languageCode }: Pick<CourseItem, 'title' | 'languageCode'>) {
  const course = `${title} ${languageCode}`.toLowerCase();
  const iconClassName = 'h-8 w-8 shrink-0';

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
      .filter((course) => course.isActive && selectedCategoryId && courseMatchesCategory(course, selectedCategoryId))
      .sort((first, second) => first.orderIndex - second.orderIndex);
    const height = Math.max(420, 420 + Math.max(0, activeCourses.length - 4) * 80);

    return activeCourses.map((course, index) => {
      const progress = (course.levels || []).filter((level) =>
        completedLessonIds.includes(`${course.id}:${level.id}`)
      ).length;
      const total = course.levels?.length || 0;

      return {
        course,
        x: desktopXPositions[index % desktopXPositions.length],
        y: height - 75 - index * 80,
        progress,
        total,
        percentage: total > 0 ? Math.round((progress / total) * 100) : 0,
      };
    });
  }, [completedLessonIds, courses, selectedCategoryId]);

  const stageHeight = Math.max(420, 420 + Math.max(0, points.length - 4) * 80);
  const completedCourses = points.filter((point) => point.percentage === 100).length;
  const isTrackComplete = points.length > 0 && completedCourses === points.length;
  const completedLevels = points.reduce((sum, point) => sum + point.progress, 0);
  const trackXp = completedLevels * 20;
  const routePoints = [
    ...points.map((point) => ({ x: point.x, y: point.y })),
    ...(points.length ? [{ x: 850, y: 34 }] : []),
  ];
  const connectors = routePoints.slice(0, -1).map((point, index) => {
    const nextPoint = routePoints[index + 1];
    const middleX = (point.x + nextPoint.x) / 2;
    return `M ${point.x} ${point.y} C ${middleX} ${point.y}, ${middleX} ${nextPoint.y}, ${nextPoint.x} ${nextPoint.y}`;
  });

  const getCourseStatus = (point: RoadmapPoint, index: number) => {
    const isComplete = point.percentage === 100;
    const status = isComplete
      ? 'COMPLETE'
      : point.progress > 0
        ? `${point.progress}/${point.total} DONE`
        : index === 0
          ? 'START HERE'
          : 'READY';
    return { isComplete, status, percentage: point.percentage };
  };

  const renderCourseContent = (point: RoadmapPoint, status: string, isComplete: boolean, percentage: number) => {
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
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 dark:bg-white/5 ${haloClass}`}
        >
          {point.course.iconUrl ? (
            <img src={point.course.iconUrl} alt="" className="h-8 w-8 object-contain" />
          ) : (
            <CourseBrandIcon title={point.course.title} languageCode={point.course.languageCode} />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-bold leading-tight text-slate-900 dark:text-zinc-100">
            {point.course.title}
          </span>
          <span
            className={`mt-1.5 flex items-center gap-1.5 text-[9px] font-bold tracking-wide ${isComplete ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'}`}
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
    <div className="w-full min-w-0 max-w-full">
      <div className="mb-3 flex min-w-0 items-center justify-between gap-3">
        <p className="min-w-0 truncate text-xs font-semibold text-slate-600 dark:text-zinc-400">
          {selectedCategory?.name || 'Choose a learning track'}
        </p>
        <button
          type="button"
          onClick={openTrackPicker}
          className="shrink-0 rounded-full border border-indigo-200/80 bg-white/80 px-3 py-1.5 text-[10px] font-semibold text-indigo-700 transition-colors hover:border-indigo-400 dark:border-white/15 dark:bg-zinc-900/70 dark:text-indigo-300"
        >
          {selectedCategory ? 'Change track' : 'Choose track'}
        </button>
      </div>
      <div role="region" aria-label="Interactive course roadmap" className="w-full min-w-0">
        <div
          className="relative mx-auto hidden min-h-[420px] w-full max-w-[540px] md:block"
          style={{ height: stageHeight }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[2rem] opacity-80"
            style={{
              background:
                'radial-gradient(ellipse at 52% 48%, rgba(99,102,241,0.19), transparent 48%), radial-gradient(ellipse at 72% 34%, rgba(59,130,246,0.13), transparent 44%)',
            }}
          />
          <div className="absolute inset-0 [transform:perspective(1000px)_rotateX(6deg)_rotateY(-8deg)]">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 1000 ${stageHeight}`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="roadmap-route-gradient" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stopColor="#818cf8" stopOpacity=".28" />
                  <stop offset="55%" stopColor="#60a5fa" stopOpacity=".8" />
                  <stop offset="100%" stopColor="#a5b4fc" stopOpacity=".7" />
                </linearGradient>
                <filter id="roadmap-glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {connectors.map((path, index) => (
                <g key={path}>
                  <path
                    d={path}
                    fill="none"
                    stroke="url(#roadmap-route-gradient)"
                    strokeWidth="2.5"
                    strokeDasharray="5 8"
                  />
                  {!reduceMotion && (
                    <motion.path
                      d={path}
                      fill="none"
                      stroke="#c7d2fe"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="0.06 0.94"
                      pathLength="1"
                      filter="url(#roadmap-glow)"
                      initial={{ strokeDashoffset: 1 }}
                      animate={{ strokeDashoffset: 0 }}
                      transition={{
                        duration: 2.8,
                        repeat: Infinity,
                        ease: 'linear',
                        delay: index * 0.4,
                      }}
                    />
                  )}
                </g>
              ))}
            </svg>

            <div className="absolute right-1 top-2 z-10 rounded-2xl border border-indigo-200/80 bg-white/90 px-3.5 py-2.5 shadow-[0_8px_24px_rgba(99,102,241,0.18)] backdrop-blur-xl dark:border-white/15 dark:bg-zinc-900/85">
              <p className="whitespace-nowrap text-[11px] font-bold tracking-wide text-slate-800 dark:text-zinc-100">
                {isTrackComplete ? 'Level 2' : 'Level 1'}
              </p>
              <p className="mt-1 text-right text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                {isTrackComplete
                  ? 'Keyingi bosqichga tayyor'
                  : `${completedCourses}/${points.length} courses · ${trackXp} XP`}
              </p>
            </div>

            {points.map((point, index) => {
              const { isComplete, status, percentage } = getCourseStatus(point, index);

              return (
                <motion.div
                  key={point.course.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.45,
                    delay: reduceMotion ? 0 : index * 0.06,
                  }}
                  className="absolute z-10 w-44 -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${point.x / 10}%`, top: point.y }}
                >
                  <Link
                    href={`/courses/${point.course.slug || point.course.id}`}
                    aria-label={`${point.course.title} course — ${status.toLowerCase()}`}
                    className="group flex min-h-[76px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/90 p-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-white/15 dark:bg-zinc-900/80"
                  >
                    {renderCourseContent(point, status, isComplete, percentage)}
                  </Link>
                </motion.div>
              );
            })}

            {points.length === 0 && initialized && !syncError && (
              <div className="absolute inset-x-4 bottom-8 rounded-2xl border border-slate-200 bg-white/85 px-4 py-5 text-center text-sm text-slate-600 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300">
                {selectedCategoryId
                  ? 'Courses will appear here as they become available.'
                  : 'Choose a learning track to see your roadmap.'}
              </div>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3 md:hidden">
          <div className="self-end rounded-full border border-indigo-200/80 bg-white/90 px-3.5 py-2 shadow-sm shadow-indigo-500/10 dark:border-white/15 dark:bg-zinc-900/80">
            <p className="whitespace-nowrap text-[11px] font-bold text-slate-800 dark:text-zinc-100">
              {isTrackComplete ? 'Level 2' : 'Level 1'}{' '}
              <span className="ml-1 text-indigo-600 dark:text-indigo-300">
                {isTrackComplete
                  ? '· Keyingi bosqichga tayyor'
                  : `· ${completedCourses}/${points.length} courses · ${trackXp} XP`}
              </span>
            </p>
          </div>
          {points.map((point, index) => {
            const { isComplete, status, percentage } = getCourseStatus(point, index);

            return (
              <div key={point.course.id} className="flex min-w-0 items-stretch gap-3">
                <div aria-hidden="true" className="flex w-3 shrink-0 flex-col items-center">
                  <span
                    className={`mt-4 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-indigo-500/10 ${isComplete ? 'bg-emerald-500' : 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.7)]'}`}
                  />
                  {index < points.length - 1 && (
                    <span className="mt-1 w-px flex-1 rounded-full bg-gradient-to-b from-indigo-400 via-indigo-400/60 to-blue-400/20" />
                  )}
                </div>
                <Link
                  href={`/courses/${point.course.slug || point.course.id}`}
                  aria-label={`${point.course.title} course — ${status.toLowerCase()}`}
                  className="flex min-h-[76px] w-full min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/90 p-3.5 shadow-sm shadow-slate-900/5 backdrop-blur-xl transition-colors hover:border-indigo-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-white/15 dark:bg-zinc-900/80 dark:shadow-black/20"
                >
                  {renderCourseContent(point, status, isComplete, percentage)}
                </Link>
              </div>
            );
          })}
          {points.length === 0 && initialized && !syncError && (
            <div className="rounded-2xl border border-slate-200 bg-white/85 px-4 py-5 text-center text-sm text-slate-600 dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300">
              {selectedCategoryId
                ? 'Courses will appear here as they become available.'
                : 'Choose a learning track to see your roadmap.'}
            </div>
          )}
        </div>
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
