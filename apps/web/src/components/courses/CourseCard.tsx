'use client';

import Link from 'next/link';
import { Course } from '@/types';
import { useI18n } from '@/components/ui/providers';

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  const { t, language, formatText } = useI18n();
  const title = formatText(course.translations?.[language]?.title || course.title);
  const description = formatText(course.translations?.[language]?.description || course.description);

  const difficultyStyles: Record<string, string> = {
    beginner: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
    intermediate: 'bg-amber-500/10 text-amber-500 border-amber-500/25',
    advanced: 'bg-rose-500/10 text-rose-500 border-rose-500/25',
  };

  return (
    <Link
      href={`/courses/${course.slug || course.id}`}
      className="ch-surface ch-surface-hover flex flex-col justify-between p-6"
    >
      <div>
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-border-subtle bg-bg-secondary p-2.5">
            <img
              src={course.iconUrl || `/images/logos/${course.languageCode}.svg`}
              alt={`${title} logo`}
              className="h-full w-full object-contain"
            />
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
              difficultyStyles[course.difficulty] || difficultyStyles.beginner
            }`}
          >
            {t(course.difficulty as 'beginner' | 'intermediate' | 'advanced')}
          </span>
        </div>

        <h3 className="text-lg font-bold text-text-primary">{title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-text-secondary">{description}</p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-4 text-xs font-semibold">
        <span className="text-text-secondary">
          {course.levels?.length ?? 0} {t('levels')}
        </span>
        <span className="text-accent-primary">{t('exploreAction')} →</span>
      </div>
    </Link>
  );
}
