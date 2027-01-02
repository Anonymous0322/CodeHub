'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useI18n, Language } from '@/components/ui/providers';

function Flag({ code }: { code: Language }) {
  const svgProps = {
    viewBox: '0 0 32 20',
    className: 'h-3 w-4 flex-shrink-0 overflow-hidden rounded-sm sm:h-3.5 sm:w-5',
    fill: 'none',
    'aria-hidden': true as const,
  };

  if (code === 'en') {
    return (
      <svg {...svgProps}>
        <rect width="32" height="20" fill="#012169"/>
        <path d="M0 0L32 20M32 0L0 20" stroke="#FFF" strokeWidth="4.5"/>
        <path d="M0 0L32 20M32 0L0 20" stroke="#C8102E" strokeWidth="2.2"/>
        <path d="M16 0V20M0 10H32" stroke="#FFF" strokeWidth="6"/>
        <path d="M16 0V20M0 10H32" stroke="#C8102E" strokeWidth="3.6"/>
      </svg>
    );
  }

  if (code === 'ru') {
    return (
      <svg {...svgProps}>
        <rect width="32" height="6.67" fill="#FFF"/>
        <rect y="6.67" width="32" height="6.67" fill="#0039A6"/>
        <rect y="13.34" width="32" height="6.66" fill="#D52B1E"/>
      </svg>
    );
  }

  return (
    <svg {...svgProps}>
      <rect width="32" height="6.5" fill="#0099B5"/>
      <rect y="6.5" width="32" height="0.5" fill="#CE1126"/>
      <rect y="7" width="32" height="6" fill="#FFF"/>
      <rect y="13" width="32" height="0.5" fill="#CE1126"/>
      <rect y="13.5" width="32" height="6.5" fill="#1EB53A"/>
      <circle cx="5.2" cy="3.25" r="2.1" fill="#FFF"/>
      <circle cx="5.9" cy="3.25" r="1.8" fill="#0099B5"/>
      {[
        [8.5, 1.9], [9.8, 1.9], [11.1, 1.9],
        [8.5, 3.25], [9.8, 3.25], [11.1, 3.25], [12.4, 3.25],
        [8.5, 4.6], [9.8, 4.6], [11.1, 4.6], [12.4, 4.6], [13.7, 4.6],
      ].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.42" fill="#FFF"/> )}
    </svg>
  );
}

const LANGS = [
  { code: 'uz' as Language, short: 'UZ', label: "O'zbekcha" },
  { code: 'ru' as Language, short: 'RU', label: 'Русский' },
  { code: 'en' as Language, short: 'EN', label: 'English' },
];

export function LanguageSwitcher() {
  const { language, setLanguage } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const current = LANGS.find(lang => lang.code === language) || LANGS[2];

  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === 'Escape') setOpen(false);
        return;
      }
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', handler);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative select-none">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={clsx(
          'flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white/80 px-2 py-1 text-xs font-semibold text-slate-900 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white motion-reduce:transition-none dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-100 dark:hover:bg-white/10 dark:focus-visible:ring-offset-[#09090b] sm:h-9 sm:gap-1 sm:px-3 sm:py-1.5 sm:text-sm'
        )}
      >
        <Flag code={current.code} />
        <span className="font-mono tracking-wide">{current.short}</span>
        <svg className={clsx('h-3 w-3 text-slate-500 transition-transform duration-300 dark:text-zinc-400', open && 'rotate-180 text-indigo-600 dark:text-indigo-300')} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={shouldReduceMotion ? false : { opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.15, ease: 'easeOut' }}
            className="absolute right-0 top-full z-50 mt-2 w-44 space-y-0.5 rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-[#09090B]/95"
          >
            {LANGS.map(({ code, label }) => {
              const active = code === language;
              return (
                <button
                  key={code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setLanguage(code);
                    setOpen(false);
                  }}
                  className={clsx(
                    'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-300 motion-reduce:transition-none',
                    active
                      ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-white/5'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Flag code={code} />
                    <span>{label}</span>
                  </div>
                  {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}