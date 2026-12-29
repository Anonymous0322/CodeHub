'use client';

import Link from 'next/link';
import { Course } from '@/types';
import { useI18n } from '@/components/providers';

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  const { t, language, formatText } = useI18n();
  const title = formatText(course.translations?.[language]?.title || course.title);
  const description = formatText(course.translations?.[language]?.description || course.description);

  const difficultyColors = {
    beginner: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    intermediate: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    advanced: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  };

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="card-playful group flex flex-col justify-between p-6 hover:-translate-y-1"
    >
      <div>
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-500/30 bg-[#28221d] p-3 transition-transform group-hover:rotate-[-4deg] group-hover:scale-105">
            <img
              src={course.iconUrl || `/images/logos/${course.languageCode}.svg`}
              alt={`${title} logo`}
              className="h-full w-full object-contain"
            />
          </div>
          <span
            className={`rounded-full border-2 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
              difficultyColors[course.difficulty as keyof typeof difficultyColors] || difficultyColors.beginner
            }`}
          >
            {t(course.difficulty as 'beginner' | 'intermediate' | 'advanced')}
          </span>
        </div>

        <h3 className="font-display text-xl font-bold text-white transition-colors group-hover:text-amber-300">
          {title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm font-semibold text-[#c4b5a5]">
          {description}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t-2 border-[#28221d] pt-3.5 text-xs font-bold">
        <span className="text-[#c4b5a5]">
          {course.levels?.length ?? course.orderIndex + 1} {t('levels')}
        </span>
        <span className="rounded-xl bg-amber-500/15 px-3 py-1 text-amber-300 transition-colors group-hover:bg-amber-500 group-hover:text-[#1f1608]">
          {t('exploreAction')} →
        </span>
      </div>
    </Link>
  );
}
