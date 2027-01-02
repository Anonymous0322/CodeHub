'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useCourseStore, type CourseItem } from '@/store/courseStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';

interface RoadmapPoint {
  course: CourseItem;
  x: number;
  y: number;
  progress: number;
  total: number;
}

function CourseBrandIcon({ title, languageCode }: Pick<CourseItem, 'title' | 'languageCode'>) {
  const course = `${title} ${languageCode}`.toLowerCase();
  const iconClassName = 'h-8 w-8 shrink-0';

  if (course.includes('html')) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}><path fill="#e34f26" d="M3 2h18l-1.64 18L12 22l-7.36-2L3 2Z" /><text x="12" y="17" fill="#fff" fontSize="13" fontWeight="700" textAnchor="middle">5</text></svg>;
  }
  if (course.includes('css')) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}><path fill="#1572b6" d="M3 2h18l-1.64 18L12 22l-7.36-2L3 2Z" /><text x="12" y="17" fill="#fff" fontSize="13" fontWeight="700" textAnchor="middle">3</text></svg>;
  }
  if (course.includes('javascript') || course.includes('java script') || course.includes(' js')) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}><path fill="#f7df1e" d="M2 2h20v20H2z" /><text x="12" y="17" fill="#111" fontSize="9" fontWeight="700" textAnchor="middle">JS</text></svg>;
  }
  if (course.includes('typescript') || course.includes(' ts')) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}><path fill="#3178c6" d="M2 2h20v20H2z" /><text x="12" y="17" fill="#fff" fontSize="9" fontWeight="700" textAnchor="middle">TS</text></svg>;
  }
  if (course.includes('python')) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}><path fill="#3776ab" d="M11.8 2c-4.2 0-4 .0-4 .0C5.2 2 4 3.1 4 5.2v2.3h4.8v.8H2.9C1.5 8.3 1 9.8 1 12s.5 3.7 1.9 3.7h1.3v-2.1c0-1.7 1.4-3.1 3.1-3.1h5.1c1.3 0 2.4-1.1 2.4-2.4V5.2C14.8 3.1 13.8 2 11.8 2Z" /><path fill="#ffd43b" d="M12.2 22c4.2 0 4 0 4 0 2.6 0 3.8-1.1 3.8-3.2v-2.3h-4.8v-.8h5.9c1.4 0 1.9-1.5 1.9-3.7s-.5-3.7-1.9-3.7h-1.3v2.1c0 1.7-1.4 3.1-3.1 3.1h-5.1c-1.3 0-2.4 1.1-2.4 2.4v2.9c0 2.1 1 3.2 3 3.2Z" /></svg>;
  }
  if (course.includes('react')) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className={`${iconClassName} fill-none stroke-[#61dafb] stroke-[1.5]`}><ellipse cx="12" cy="12" rx="10" ry="3.8" /><ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(120 12 12)" /><circle cx="12" cy="12" r="1.5" className="fill-[#61dafb]" /></svg>;
  }
  if (course.includes('sql')) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}><ellipse cx="12" cy="5" rx="8.5" ry="3" fill="#4479a1" /><path d="M3.5 5v6c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3V5M3.5 11v6c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3v-6" fill="#4479a1" /><path d="M3.5 5c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3" fill="none" stroke="#fff" strokeOpacity=".8" /></svg>;
  }
  if (course.includes('git')) {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClassName}><path fill="#f05032" d="M23.5 11.1 12.9.5a1.7 1.7 0 0 0-2.4 0L8.3 2.7l2.8 2.8a2 2 0 0 1 2.5 2.5l2.7 2.7a2 2 0 1 1-1.2 1.2l-2.5-2.5v6.5a2 2 0 1 1-1.7 0V9.2a2 2 0 0 1-1.1-2.6L7 4.1.5 10.7a1.7 1.7 0 0 0 0 2.4l10.6 10.4a1.7 1.7 0 0 0 2.4 0l10-10a1.7 1.7 0 0 0 0-2.4Z" /></svg>;
  }

  return (
    <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold uppercase text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
      {languageCode.slice(0, 2)}
    </span>
  );
}

export function HeroLearningShowcase() {
  const courses = useCourseStore(state => state.courses);
  const initialized = useCourseStore(state => state.initialized);
  const syncError = useCourseStore(state => state.syncError);
  const initialize = useCourseStore(state => state.initialize);
  const completedLessonIds = useLearningProgressStore(state => state.completedLessonIds);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!initialized) void initialize();
  }, [initialize, initialized]);

  const points = useMemo<RoadmapPoint[]>(() => {
    const activeCourses = courses
      .filter(course => course.isActive)
      .sort((first, second) => first.orderIndex - second.orderIndex);
    const rowCount = Math.ceil(activeCourses.length / 2);
    const height = 220 + Math.max(0, rowCount - 1) * 112;
    const topRow = rowCount - 1;

    return activeCourses.map((course, index) => {
      const progress = (course.levels || []).filter(level => completedLessonIds.includes(`${course.id}:${level.id}`)).length;
      const row = Math.floor(index / 2);
      const positionInRow = index % 2;
      const rowSize = Math.min(2, activeCourses.length - row * 2);
      const leftToRight = (topRow - row) % 2 === 0;

      return {
        course,
        x: rowSize === 1 ? 720 : (positionInRow === 0) === leftToRight ? 280 : 720,
        y: height - 100 - row * 112,
        progress,
        total: course.levels?.length || 0,
      };
    });
  }, [completedLessonIds, courses]);

  const stageHeight = 220 + Math.max(0, Math.ceil(points.length / 2) - 1) * 112;
  const connectors = points.slice(0, -1).map((point, index) => {
    const nextPoint = points[index + 1];
    const middleY = (point.y + nextPoint.y) / 2;
    if (point.y === nextPoint.y) {
      const middleX = (point.x + nextPoint.x) / 2;
      return `M ${point.x} ${point.y} C ${middleX} ${point.y - 40}, ${middleX} ${point.y + 40}, ${nextPoint.x} ${nextPoint.y}`;
    }
    return `M ${point.x} ${point.y} C ${point.x} ${middleY}, ${nextPoint.x} ${middleY}, ${nextPoint.x} ${nextPoint.y}`;
  });

  return (
    <div className="w-full max-w-full overflow-x-clip">
      <div
        role="region"
        aria-label="Interactive course roadmap"
        className="relative mx-auto w-full max-w-full overflow-x-clip"
        style={{ height: stageHeight }}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          viewBox={`0 0 1000 ${stageHeight}`}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="roadmap-route-gradient" x1="0" x2="1">
              <stop offset="0%" stopColor="#818cf8" stopOpacity=".18" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity=".7" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity=".35" />
            </linearGradient>
            <filter id="roadmap-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {connectors.map((path, index) => (
            <g key={path}>
              <path d={path} fill="none" stroke="url(#roadmap-route-gradient)" strokeWidth="2" strokeDasharray="5 8" />
              {!reduceMotion && (
                <motion.path
                  d={path}
                  fill="none"
                  stroke="#a5b4fc"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="0.08 0.92"
                  pathLength="1"
                  filter="url(#roadmap-glow)"
                  initial={{ strokeDashoffset: 1 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'linear', delay: index * 0.4 }}
                />
              )}
            </g>
          ))}
        </svg>

        <div className="absolute right-2 top-2 z-10 rounded-2xl border border-indigo-200/80 bg-white/90 px-3.5 py-2.5 shadow-xl shadow-indigo-500/10 backdrop-blur-md dark:border-white/15 dark:bg-zinc-900/80 sm:right-5 sm:top-4 sm:px-4">
          <p className="whitespace-nowrap text-[11px] font-bold tracking-wide text-slate-800 dark:text-zinc-100 sm:text-xs">Level 1 <span className="text-indigo-500">→</span> Senior</p>
          <p className="mt-1 text-right text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">✦ +140 XP</p>
        </div>

        {points.map((point, index) => {
          const isComplete = point.total > 0 && point.progress >= point.total;
          const status = isComplete
            ? 'COMPLETE'
            : point.progress > 0
              ? `${point.progress}/${point.total} DONE`
              : index === 0
                ? 'START HERE'
                : 'READY';

          return (
            <motion.div
              key={point.course.id}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : index * 0.06 }}
              className="absolute z-10 w-[min(11rem,44vw)] -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${point.x / 10}%`, top: point.y }}
            >
              <Link
                href={`/courses/${point.course.slug || point.course.id}`}
                aria-label={`${point.course.title} course — ${status.toLowerCase()}`}
                className="group flex min-h-[76px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/90 p-2.5 shadow-xl shadow-indigo-950/[0.06] backdrop-blur-md [transform:perspective(700px)_rotateX(7deg)_rotateZ(-2deg)] transition-transform duration-200 hover:scale-105 hover:border-indigo-300/80 hover:shadow-indigo-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-white/15 dark:bg-zinc-900/80 dark:shadow-black/20 dark:hover:border-indigo-400/50 sm:gap-3 sm:p-3"
              >
                {point.course.iconUrl ? (
                  <img src={point.course.iconUrl} alt="" className="h-8 w-8 shrink-0 object-contain" />
                ) : (
                  <CourseBrandIcon title={point.course.title} languageCode={point.course.languageCode} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-900 dark:text-zinc-100 sm:text-sm">{point.course.title}</span>
                  <span className={`mt-1.5 flex items-center gap-1.5 text-[9px] font-semibold tracking-wide ${isComplete ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'}`}>
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isComplete ? 'bg-emerald-500' : 'bg-indigo-400'}`} />
                    <span className="truncate">{status}</span>
                  </span>
                </span>
              </Link>
            </motion.div>
          );
        })}

        {points.length === 0 && initialized && !syncError && (
          <div className="absolute inset-x-4 bottom-8 rounded-2xl border border-slate-200 bg-white/85 px-4 py-5 text-center text-sm text-slate-600 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300">
            Courses will appear here as they become available.
          </div>
        )}
      </div>
      {syncError && (
        <p role="status" className="mt-2 max-w-full text-center text-xs text-rose-700 dark:text-rose-300">
          {syncError}
        </p>
      )}
    </div>
  );
}
