'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useI18n } from '@/components/providers';
import { HeroLearningShowcase } from '@/components/page/HeroLearningShowcase';

interface HeroSectionProps {
  ctaLink: string;
}

export function HeroSection({ ctaLink }: HeroSectionProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const enterFromBelow = reduceMotion ? {} : { opacity: 0, y: 18 };
  const enterTransition = { duration: reduceMotion ? 0 : 0.55, ease: 'easeOut' as const };

  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[#050711]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_25%,rgba(39,73,224,0.22),transparent_33%),radial-gradient(circle_at_20%_35%,rgba(126,47,255,0.12),transparent_32%),linear-gradient(180deg,#080b18_0%,#050711_100%)]" />
      <div className="premium-grid absolute inset-0 opacity-50" />

      <div className="relative z-10 mx-auto max-w-[1220px] px-4 pb-6 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
        <div className="grid items-center gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-2">
          <motion.div
            className="relative z-20 max-w-xl lg:pr-4"
            initial={enterFromBelow}
            animate={{ opacity: 1, y: 0 }}
            transition={enterTransition}
          >
            <motion.div
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-medium text-slate-300 shadow-lg"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...enterTransition, delay: reduceMotion ? 0 : 0.12 }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-neon-cyan shadow-[0_0_10px_rgba(25,212,255,0.8)]" aria-hidden="true" />
              {t('heroBadge')}
            </motion.div>
            <h1 className="font-[Space_Grotesk] text-4xl font-semibold leading-[1.04] tracking-[-0.04em] text-white sm:text-5xl lg:text-[3.7rem]">
              <motion.span
                className="block"
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...enterTransition, delay: reduceMotion ? 0 : 0.2 }}
              >
                {t('heroTitleFirst')}
              </motion.span>
              <motion.span
                className="hero-title-accent block"
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...enterTransition, delay: reduceMotion ? 0 : 0.32 }}
              >
                {t('heroTitleSecond')}
              </motion.span>
            </h1>
            <motion.p
              className="mt-5 max-w-md text-sm leading-6 text-slate-400 sm:text-base"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.5, delay: reduceMotion ? 0 : 0.42 }}
            >
              {t('heroText')}
            </motion.p>
            <motion.div
              className="mt-7 flex flex-wrap gap-3"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...enterTransition, delay: reduceMotion ? 0 : 0.5 }}
            >
              <a href={ctaLink} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7346ff] to-[#a83dff] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_25px_rgba(132,65,255,0.32)] transition-transform hover:-translate-y-0.5">{t('start')}<span>→</span></a>
              <a href="#languages" className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-slate-200 hover:border-white/40"><span>◎</span> {t('explore')}</a>
            </motion.div>
          </motion.div>

          <HeroLearningShowcase />
        </div>

        <div className="relative z-20 mt-7 grid grid-cols-2 overflow-hidden rounded-xl border border-white/10 bg-[#10152b]/80 shadow-[0_12px_35px_rgba(0,0,0,0.25)] backdrop-blur sm:grid-cols-4">
          {[
            ['◉', t('interactiveLessons'), t('learnByDoing')],
            ['✥', t('realProjects'), t('buildPortfolio')],
            ['◎', t('multiLanguage'), 'EN / RU / UZ'],
            ['⌁', t('trackProgress'), t('seeGrowth')],
          ].map(([icon, label, text]) => (
            <div
              key={label}
              className="group relative flex items-center gap-2 border-white/10 px-3 py-3 transition-colors duration-300 hover:bg-indigo-400/[0.08] active:bg-indigo-400/[0.12] first:border-0 sm:border-l sm:px-5 motion-reduce:transition-none"
            >
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-indigo-500/[0.09] via-purple-500/[0.04] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none" />
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-indigo-300/10 bg-indigo-500/15 text-sm text-purple-300 shadow-[0_0_0_rgba(99,102,241,0)] transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 group-hover:border-indigo-300/30 group-hover:bg-indigo-500/25 group-hover:text-white group-hover:shadow-[0_0_18px_rgba(99,102,241,0.3)] motion-reduce:transform-none motion-reduce:transition-none">
                {icon}
              </span>
              <span className="relative min-w-0">
                <strong className="block truncate text-[9px] font-medium text-white transition-colors duration-300 group-hover:text-indigo-100 sm:text-[10px] motion-reduce:transition-none">{label}</strong>
                <small className="block truncate text-[8px] text-slate-500 transition-colors duration-300 group-hover:text-slate-300 motion-reduce:transition-none">{text}</small>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
