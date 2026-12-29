'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';

export function SurfaceCard({
  children,
  className,
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={clsx('ch-surface', hover && 'ch-surface-hover', className)}>
      {children}
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  className,
  barColor,
}: {
  value: number;
  max?: number;
  className?: string;
  barColor?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div
      className={clsx('h-2 w-full overflow-hidden rounded-full bg-bg-secondary border border-border-subtle', className)}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{
          width: `${pct}%`,
          background: barColor || 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
        }}
      />
    </div>
  );
}

export function ProgressRing({
  percentage,
  size = 84,
  strokeWidth = 7,
  label,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(percentage)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-color)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute text-center">
        <span className="block text-sm font-bold text-text-primary">{clamped}%</span>
        {label && <span className="block text-[9px] text-text-secondary">{label}</span>}
      </div>
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="ch-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-text-secondary">{label}</span>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-secondary border border-border-subtle text-accent-secondary">
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2.5 text-2xl font-bold tracking-tight text-text-primary">{value}</p>
      {sub && <p className="mt-1 text-xs text-text-secondary">{sub}</p>}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
}) {
  return (
    <div className={clsx(align === 'center' && 'text-center mx-auto max-w-2xl')}>
      {eyebrow && (
        <span className="inline-flex items-center rounded-full border border-border-subtle bg-bg-secondary px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-secondary">
          {eyebrow}
        </span>
      )}
      <h2 className="mt-3 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
        {title}
      </h2>
      {description && (
        <p className="mt-2 text-sm leading-6 text-text-secondary sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}
