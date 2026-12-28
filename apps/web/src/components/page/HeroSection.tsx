'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { useI18n } from '@/components/providers';
import { HeroLearningShowcase } from '@/components/page/HeroLearningShowcase';

interface HeroSectionProps {
  ctaLink: string;
}

export function HeroSection({ ctaLink }: HeroSectionProps) {
  const { t, tr } = useI18n();
  const reduceMotion = useReducedMotion();

  const enterProps = reduceMotion ? {} : { opacity: 0, y: 20 };
  const transition = { duration: reduceMotion ? 0 : 0.6, ease: 'easeOut' as const };

  return (
    <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#04060f]">
      {/* Architectural multi-layer ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_50%_at_50%_-10%,rgba(91,140,255,0.28),transparent_70%),radial-gradient(circle_at_15%_40%,rgba(168,85,247,0.14),transparent_40%),radial-gradient(circle_at_85%_55%,rgba(25,212,255,0.12),transparent_40%)]"
      />
      <div
        aria-hidden="true"
        className="premium-grid pointer-events-none absolute inset-0 opacity-45"
      />

      <div className="relative z-10 mx-auto max-w-[1220px] px-4 pb-12 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
        {/* Centered Editorial Header */}
        <motion.div
          className="mx-auto flex max-w-3xl flex-col items-center text-center"
          initial={enterProps}
          animate={{ opacity: 1, y: 0 }}
          transition={transition}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1.5 text-[11px] font-semibold tracking-wide text-indigo-200 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-neon-cyan shadow-[0_0_12px_rgba(25,212,255,0.9)] motion-safe:animate-pulse" aria-hidden="true" />
            {t('heroBadge')}
          </span>

          <h1 className="mt-6 font-[Space_Grotesk] text-4xl font-bold leading-[1.03] tracking-[-0.04em] text-white sm:text-6xl lg:text-[4.6rem]">
            <span className="block">{t('heroTitleFirst')}</span>
            <span className="hero-title-accent block mt-1">{t('heroTitleSecond')}</span>
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base lg:text-lg">
            {t('heroText')}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5b8cff] via-[#7346ff] to-[#a83dff] px-7 py-3.5 text-sm font-bold text-white shadow-[0_14px_40px_rgba(115,70,255,0.38)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_48px_rgba(115,70,255,0.52)]"
            >
              <span>{tr('Bepul boshlash', 'Начать бесплатно', 'Start learning free')}</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href={ctaLink}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition-all hover:-translate-y-0.5 hover:border-neon-cyan/50 hover:bg-white/[0.08]"
            >
              <span>{t('explore')}</span>
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="text-emerald-400 font-bold">✓</span>
              {tr('Tajriba talab qilinmaydi', 'Без опыта', 'Zero experience needed')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="text-cyan-400 font-bold">✓</span>
              {tr('Brauzerda Mini VS Code', 'Mini VS Code в браузере', 'Built-in Mini VS Code')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="text-violet-400 font-bold">✓</span>
              {tr('UZ / RU / EN darslar', 'Уроки на UZ / RU / EN', 'UZ / RU / EN tracks')}
            </span>
          </div>
        </motion.div>

        {/* Expansive Centerpiece 3D Orbital Stage */}
        <motion.div
          className="relative mx-auto mt-10 max-w-4xl rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-4 shadow-[0_30px_100px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:p-8"
          initial={reduceMotion ? false : { opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.75, delay: reduceMotion ? 0 : 0.2 }}
        >
          <HeroLearningShowcase />
        </motion.div>

        {/* Sleek 4-Metric Architecture Strip */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: '⌨', title: t('interactiveLessons'), sub: t('learnByDoing') },
            { icon: '🚀', title: t('realProjects'), sub: t('buildPortfolio') },
            { icon: '🌐', title: t('multiLanguage'), sub: 'UZ / RU / EN' },
            { icon: '📈', title: t('trackProgress'), sub: t('seeGrowth') },
          ].map(item => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0a0f20]/80 px-4 py-3.5 backdrop-blur-md transition-colors hover:border-indigo-400/35"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-sm">
                {item.icon}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">{item.title}</p>
                <p className="truncate text-[10px] text-slate-400">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
