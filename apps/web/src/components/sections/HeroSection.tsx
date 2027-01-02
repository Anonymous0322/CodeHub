'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { useI18n } from '@/components/ui/providers';
import { HeroLearningShowcase } from '@/components/sections/HeroLearningShowcase';

interface HeroSectionProps {
  ctaLink: string;
  primaryLink?: string;
  primaryLabel?: string;
}

export function HeroSection({
  ctaLink,
  primaryLink = '/auth/register',
  primaryLabel,
}: HeroSectionProps) {
  const { t, tr } = useI18n();
  const reduceMotion = useReducedMotion();

  const enterProps = reduceMotion ? {} : { opacity: 0, y: 20 };
  const transition = { duration: reduceMotion ? 0 : 0.6, ease: 'easeOut' as const };

  return (
    <section className="relative w-full max-w-full overflow-x-clip overflow-y-hidden border-b border-slate-200 bg-slate-50 dark:border-white/[0.08] dark:bg-[#09090b]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(ellipse_65%_58%_at_50%_-8%,rgba(79,70,229,0.12),transparent_72%),radial-gradient(ellipse_35%_38%_at_82%_18%,rgba(59,130,246,0.08),transparent_75%)] dark:bg-[radial-gradient(ellipse_65%_58%_at_50%_-8%,rgba(79,70,229,0.30),transparent_72%),radial-gradient(ellipse_35%_38%_at_82%_18%,rgba(59,130,246,0.12),transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.28] dark:hidden"
        style={{
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.035) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'linear-gradient(to bottom, black, transparent 78%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden opacity-[0.28] dark:block"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'linear-gradient(to bottom, black, transparent 78%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1220px] px-4 pb-14 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pb-16 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10">
          <motion.div
            className="mx-auto max-w-[620px] text-center lg:mx-0 lg:text-left"
            initial={enterProps}
            animate={{ opacity: 1, y: 0 }}
            transition={transition}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-300/50 bg-indigo-100 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-indigo-800 backdrop-blur-md dark:border-indigo-400/25 dark:bg-indigo-500/[0.08] dark:text-indigo-200">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 shadow-[0_0_10px_rgba(129,140,248,0.9)]" aria-hidden="true" />
              {t('heroBadge')}
            </span>

            <h1 className="mt-6 text-5xl font-bold leading-[1.02] tracking-[-0.045em] text-slate-900 dark:text-zinc-100 sm:text-6xl lg:text-[4.75rem]">
              <span className="block">{t('heroTitleFirst')}</span>
              <span className="mt-1 block bg-gradient-to-r from-indigo-700 via-blue-700 to-cyan-700 bg-clip-text text-transparent dark:from-[#818cf8] dark:via-[#60a5fa] dark:to-[#38bdf8]">
                {t('heroTitleSecond')}
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-slate-600 dark:text-zinc-400 sm:text-lg lg:mx-0">
              {t('heroText')}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <Link
                href={primaryLink}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-300/20 bg-gradient-to-r from-indigo-500 to-blue-500 px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_35px_rgba(79,70,229,0.38)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_42px_rgba(59,130,246,0.48)]"
              >
                <span>{primaryLabel || tr('Bepul boshlash', 'Начать бесплатно', 'Start learning free')}</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href={ctaLink}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition-all hover:-translate-y-0.5 hover:border-indigo-400/40 hover:bg-indigo-50 dark:border-white/10 dark:bg-white/[0.035] dark:text-zinc-100 dark:hover:bg-white/[0.07]"
              >
                <span>{tr("Kurslarni ko'rish", 'Посмотреть курсы', 'View courses')}</span>
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-zinc-400 lg:justify-start">
              {[
                tr('Tajriba talab qilinmaydi', 'Без опыта', 'Zero experience needed'),
                tr('Brauzerda Mini VS Code', 'Mini VS Code в браузере', 'Built-in Mini VS Code'),
                tr('UZ / RU / EN darslar', 'Уроки на UZ / RU / EN', 'UZ / RU / EN tracks'),
              ].map((item) => (
                <span key={item} className="flex items-center gap-1.5">
                  <span className="text-indigo-400">✓</span>
                  {item}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="relative mx-auto w-full max-w-[620px]"
            initial={reduceMotion ? false : { opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.75, delay: reduceMotion ? 0 : 0.15 }}
          >
            <div
              aria-hidden="true"
              className="absolute -inset-8 -z-10 rounded-[3rem] bg-indigo-500/[0.08] blur-3xl"
            />
            <HeroLearningShowcase />
          </motion.div>
        </div>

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
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm backdrop-blur-md transition-colors hover:border-indigo-300 dark:border-white/[0.08] dark:bg-white/[0.025] dark:shadow-none dark:hover:border-indigo-400/35"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm dark:border-white/10 dark:bg-white/[0.05]">
                {item.icon}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-zinc-100">{item.title}</p>
                <p className="truncate text-[10px] text-slate-600 dark:text-zinc-400">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
