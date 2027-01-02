'use client';

import { useState } from 'react';

interface CourseIconProps {
  course: { iconUrl?: string | null; languageCode: string };
  className?: string;
  fallbackClassName?: string;
}

function normalizeImageSource(source: string) {
  const trimmed = source.trim();
  const withoutPublicPrefix = trimmed.replace(/^\/?public\//i, '/');

  if (/^(https?:\/\/|\/|data:image\/|blob:)/i.test(withoutPublicPrefix)) {
    return withoutPublicPrefix;
  }
  if (/^(?:\.{1,2}\/)?[\w./%+-]+\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#].*)?$/i.test(withoutPublicPrefix)) {
    return `/${withoutPublicPrefix.replace(/^\.\//, '')}`;
  }
  return null;
}

export function CourseIcon({ course, className = 'h-full w-full object-contain', fallbackClassName = '' }: CourseIconProps) {
  const icon = course.iconUrl?.trim();
  const iconSource = icon ? normalizeImageSource(icon) : null;
  const fallbackSource = `/images/logos/${course.languageCode}.svg`;
  const [failedSource, setFailedSource] = useState<string | null>(null);

  if (icon && !iconSource) {
    return <span className={fallbackClassName} aria-hidden="true">{icon}</span>;
  }

  const source = failedSource === iconSource ? fallbackSource : iconSource || fallbackSource;
  if (failedSource === fallbackSource) {
    return <span className={fallbackClassName} aria-hidden="true">{course.languageCode.slice(0, 2)}</span>;
  }

  return (
    <img
      src={source}
      alt=""
      aria-hidden="true"
      className={className}
      onError={() => setFailedSource(source)}
    />
  );
}
