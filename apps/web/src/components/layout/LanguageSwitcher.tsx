'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useI18n, Language } from '@/components/ui/providers';

function Flag({ code, size = 'sm' }: { code: Language; size?: 'sm' | 'md' }) {
  const dimensions = size === 'sm' ? 'w-4 h-[11px]' : 'w-5 h-[14px]';
  const svgProps = {
    viewBox: '0 0 32 20',
    className: `${dimensions} flex-shrink-0 overflow-hidden rounded-[2px] border border-white/20`,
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
  { code: 'uz' as Language, short: 'UZ', label: "O'zbekcha", sub: "O'zbek tili" },
  { code: 'ru' as Language, short: 'RU', label: 'Русский', sub: 'Русский язык' },
  { code: 'en' as Language, short: 'EN', label: 'English', sub: 'English (US)' },
];

export function LanguageSwitcher() {
  const { language, setLanguage, tr } = useI18n();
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
          'group flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none transition-all duration-300 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white motion-reduce:transition-none dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-100 dark:hover:bg-white/10 dark:focus-visible:ring-offset-[#09090b]',
          open
            ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
            : 'hover:-translate-y-0.5 hover:border-indigo-400/40 motion-reduce:transform-none'
        )}
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 ring-1 ring-slate-200 transition-colors group-hover:bg-slate-200 dark:bg-white/[0.08] dark:ring-white/10 dark:group-hover:bg-white/[0.12]">
          <Flag code={current.code} />
        </span>
        <span className="font-mono tracking-wide">{current.short}</span>
        <svg className={clsx('h-3 w-3 text-slate-500 transition-transform duration-300 dark:text-zinc-400', open && 'rotate-180 text-indigo-600 dark:text-indigo-300')} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: 'easeOut' }}
            className="absolute right-0 top-full z-50 mt-2 w-[232px] overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-[#09090B]/95"
          >
            <div className="mb-1 flex items-center gap-2 border-b border-slate-200 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:border-white/10 dark:text-zinc-400">
              <svg className="h-3 w-3 text-indigo-600 dark:text-indigo-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
              {tr('Tilni tanlang', 'Выберите язык', 'Select language')}
            </div>
            {LANGS.map(({ code, short, label, sub }) => {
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
                    'group/option flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-indigo-300 motion-reduce:transition-none',
                    active
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-transparent text-slate-900 hover:bg-slate-100 dark:text-zinc-100 dark:hover:bg-white/5'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={clsx('flex h-9 w-9 items-center justify-center rounded-xl border transition-colors', active ? 'border-indigo-200 bg-indigo-100 dark:border-indigo-400/20 dark:bg-indigo-400/10' : 'border-slate-200 bg-slate-50 group-hover/option:border-slate-300 group-hover/option:bg-slate-100 dark:border-white/5 dark:bg-white/[0.04] dark:group-hover/option:border-white/10 dark:group-hover/option:bg-white/[0.07]')}>
                      <Flag code={code} size="md" />
                    </span>
                    <div>
                      <div className="text-xs font-semibold leading-none">{label}</div>
                      <div className="mt-1 text-[10px] leading-none text-slate-500 dark:text-zinc-400">{sub}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">{short}</span>
                    {active
                      ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-400/20"><svg className="h-3 w-3 text-indigo-600 dark:text-indigo-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg></span>
                      : <span className="h-5 w-5"/>
                    }
                  </div>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}