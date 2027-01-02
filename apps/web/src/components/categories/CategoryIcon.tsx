'use client';

import { useState } from 'react';

interface CategoryIconProps {
  icon: string;
  name: string;
  className?: string;
}

function isImageSource(icon: string) {
  return /^(https?:\/\/|\/|data:image)/i.test(icon);
}

function CategoryImage({ src, fallback }: { src: string; fallback: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <span aria-hidden="true">{fallback}</span>;
  }

  return <img src={src} alt="" className="h-full w-full object-contain" onError={() => setFailed(true)} />;
}

export function CategoryIcon({ icon, name, className = 'h-10 w-10' }: CategoryIconProps) {
  const fallback = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-2 dark:border-white/10 dark:bg-white/5 ${className}`}>
      {isImageSource(icon)
        ? <CategoryImage key={icon} src={icon} fallback={fallback} />
        : <span aria-hidden="true">{icon || fallback}</span>}
    </span>
  );
}
