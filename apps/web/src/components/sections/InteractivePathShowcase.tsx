'use client';

import Link from 'next/link';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useI18n } from '@/components/ui/providers';

interface RoadmapStage {
  step: string;
  accent: string;
  progress: number;
  href: string;
  skills: string[];
  uz: { title: string; subtitle: string; description: string; project: string; duration: string; cta: string };
  ru: { title: string; subtitle: string; description: string; project: string; duration: string; cta: string };
  en: { title: string; subtitle: string; description: string; project: string; duration: string; cta: string };
}

const STAGES: RoadmapStage[] = [
  {
    step: '01',
    accent: '#fb923c',
    progress: 25,
    href: '/courses',
    skills: ['HTML5', 'Semantic Tags', 'Forms', 'Accessibility'],
    uz: {
      title: 'Web asoslari',
      subtitle: 'Noldan birinchi sahifagacha',
      description: 'Sahifa tuzilishini to‘g‘ri qurish, teglar, havolalar, rasmlar va formalar bilan ishlashni amaliy misollarda o‘rganing.',
      project: 'Shaxsiy vizitka sahifasi',
      duration: '1–2 hafta',
      cta: 'Kurslarni ko‘rish',
    },
    ru: {
      title: 'Основы веба',
      subtitle: 'С нуля до первой страницы',
      description: 'Научитесь строить структуру сайта с помощью семантических тегов, ссылок, изображений и форм на практике.',
      project: 'Личная страница-визитка',
      duration: '1–2 недели',
      cta: 'Открыть курсы',
    },
    en: {
      title: 'Web Fundamentals',
      subtitle: 'From zero to your first page',
      description: 'Master clean page structure with semantic tags, links, media, and accessible forms through hands-on lessons.',
      project: 'Personal Bio Page',
      duration: '1–2 weeks',
      cta: 'Browse courses',
    },
  },
  {
    step: '02',
    accent: '#38bdf8',
    progress: 50,
    href: '/courses',
    skills: ['CSS3', 'Flexbox', 'CSS Grid', 'Responsive UI'],
    uz: {
      title: 'Dizayn va moslashuvchanlik',
      subtitle: 'Zamonaviy interfeyslar yarating',
      description: 'Ranglar, tipografiya, Flexbox, Grid va animatsiyalar yordamida har qanday ekranda chiroyli ko‘rinadigan saytlar quring.',
      project: 'Responsive landing sahifa',
      duration: '2–3 hafta',
      cta: 'CSS bilan davom etish',
    },
    ru: {
      title: 'Дизайн и адаптивность',
      subtitle: 'Создавайте современные интерфейсы',
      description: 'Освойте цвета, типографику, Flexbox, Grid и плавные анимации для идеального отображения на любых экранах.',
      project: 'Адаптивный лендинг',
      duration: '2–3 недели',
      cta: 'Изучать CSS',
    },
    en: {
      title: 'Styling & Layouts',
      subtitle: 'Design modern interfaces',
      description: 'Use colors, typography, Flexbox, Grid, and smooth CSS transitions to build crisp mobile-friendly layouts.',
      project: 'Responsive Landing Page',
      duration: '2–3 weeks',
      cta: 'Learn CSS',
    },
  },
  {
    step: '03',
    accent: '#facc15',
    progress: 75,
    href: '/challenge',
    skills: ['JavaScript', 'DOM', 'Arrays & Loops', 'Events'],
    uz: {
      title: 'Mantiq va interaktivlik',
      subtitle: 'Sahifalarga jon kiriting',
      description: 'O‘zgaruvchilar, funksiyalar, massivlar va hodisalar yordamida foydalanuvchi harakatlariga javob beruvchi dasturlar yozing.',
      project: 'Interaktiv To-Do ilova',
      duration: '3–4 hafta',
      cta: 'Kunlik mashqni sinash',
    },
    ru: {
      title: 'Логика и интерактив',
      subtitle: 'Оживите ваши страницы',
      description: 'Пишите код с переменными, функциями, массивами и обработчиками событий для создания интерактивных приложений.',
      project: 'Интерактивное To-Do приложение',
      duration: '3–4 недели',
      cta: 'Открыть задание дня',
    },
    en: {
      title: 'Logic & Interactivity',
      subtitle: 'Bring websites to life',
      description: 'Work with variables, functions, array methods, and DOM events to build responsive browser apps.',
      project: 'Interactive To-Do App',
      duration: '3–4 weeks',
      cta: 'Try daily challenge',
    },
  },
  {
    step: '04',
    accent: '#a78bfa',
    progress: 100,
    href: '/projects',
    skills: ['Mini Projects', 'Problem Solving', 'Git Basics', 'Portfolio'],
    uz: {
      title: 'Real loyihalar va portfolio',
      subtitle: 'Bilimni tajribaga aylantiring',
      description: 'O‘rgangan barcha ko‘nikmalaringizni birlashtirib, ishga kirish yoki frilans uchun tayyor loyihalar to‘plamini yarating.',
      project: 'To‘liq Developer Portfolio',
      duration: '4+ hafta',
      cta: 'Loyihalarni boshlash',
    },
    ru: {
      title: 'Реальные проекты и портфолио',
      subtitle: 'Превратите знания в опыт',
      description: 'Объедините все навыки и соберите портфолио готовых проектов для работы, стажировки или фриланса.',
      project: 'Портфолио разработчика',
      duration: '4+ недели',
      cta: 'Начать проекты',
    },
    en: {
      title: 'Projects & Portfolio',
      subtitle: 'Turn skills into proof',
      description: 'Combine everything you learned into real portfolio-ready projects you can share with employers and clients.',
      project: 'Developer Portfolio',
      duration: '4+ weeks',
      cta: 'Explore projects',
    },
  },
];

export function InteractivePathShowcase({ courseCount }: { courseCount: number }) {
  const { language, tr } = useI18n();
  const reduceMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  const stage = STAGES[activeIdx];
  const copy = stage[language] || stage.en;

  return (
    <section className="relative overflow-hidden border-y border-white/[0.08] bg-[#070b17] py-14 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_30%,rgba(91,140,255,0.09),transparent_42%),radial-gradient(ellipse_at_85%_70%,rgba(168,85,247,0.1),transparent_40%)]"
      />

      <div className="relative mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-10">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-400/[0.08] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-300">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 motion-safe:animate-pulse" aria-hidden="true" />
              {tr('Interaktiv o‘quv xaritasi', 'Интерактивный путь обучения', 'Interactive Learning Path')}
            </p>
            <h2 className="mt-3 font-[Space_Grotesk] text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {tr('Noldan tayyor dasturchigacha', 'От новичка до разработчика', 'From absolute zero to builder')}
            </h2>
          </div>
          <Link
            href="/roadmap"
            className="text-xs font-semibold text-neon-cyan hover:underline w-fit"
          >
            {tr('To‘liq yo‘l xaritasi', 'Полная карта пути', 'View full roadmap')} →
          </Link>
        </div>

        {/* Two-column interactive layout */}
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          {/* Left: Clickable animated stage list */}
          <div className="space-y-3">
            {STAGES.map((item, idx) => {
              const itemCopy = item[language] || item.en;
              const isActive = idx === activeIdx;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`group relative flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                    isActive
                      ? 'border-white/20 bg-white/[0.06] shadow-[0_12px_36px_rgba(0,0,0,0.3)]'
                      : 'border-white/[0.06] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="roadmap-active-bar"
                      className="absolute inset-y-3 left-0 w-1 rounded-r-full"
                      style={{ backgroundColor: item.accent }}
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-mono text-sm font-bold transition-transform group-hover:scale-105"
                    style={{
                      borderColor: isActive ? `${item.accent}66` : 'rgba(255,255,255,0.1)',
                      backgroundColor: isActive ? `${item.accent}1a` : 'rgba(255,255,255,0.03)',
                      color: isActive ? item.accent : '#94a3b8',
                    }}
                  >
                    {item.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`truncate text-sm font-bold ${isActive ? 'text-white' : 'text-slate-300'}`}>
                        {itemCopy.title}
                      </h3>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500">{itemCopy.duration}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-400">{itemCopy.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Animated detail showcase card */}
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b1122]/90 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.45)] sm:p-8">
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -bottom-16 h-60 w-60 rounded-full blur-3xl"
              animate={{ backgroundColor: `${stage.accent}24` }}
              transition={{ duration: 0.5 }}
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={stage.step}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.28 }}
                className="relative space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span
                    className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-bold"
                    style={{ borderColor: `${stage.accent}55`, backgroundColor: `${stage.accent}18`, color: stage.accent }}
                  >
                    {tr('Bosqich', 'Этап', 'Stage')} {stage.step} / 04
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {courseCount} {tr('ta faol kurs', 'активных курсов', 'live courses')}
                  </span>
                </div>

                <div>
                  <h3 className="font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">{copy.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{copy.description}</p>
                </div>

                {/* Animated Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{tr('Yo‘ldagi taraqqiyot', 'Прогресс пути', 'Path milestone')}</span>
                    <span className="font-mono font-bold" style={{ color: stage.accent }}>{stage.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: stage.accent }}
                      initial={{ width: 0 }}
                      animate={{ width: `${stage.progress}%` }}
                      transition={{ duration: reduceMotion ? 0 : 0.6, ease: 'easeOut' }}
                    />
                  </div>
                </div>

                {/* Skill Chips */}
                <div className="flex flex-wrap gap-2">
                  {stage.skills.map(skill => (
                    <span
                      key={skill}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                {/* Milestone Project + CTA */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">
                      {tr('Natija loyihasi', 'Итоговый проект', 'Milestone project')}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">{copy.project}</p>
                  </div>
                  <Link
                    href={stage.href}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7346ff] to-[#a83dff] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_24px_rgba(132,65,255,0.28)] transition-transform hover:-translate-y-0.5"
                  >
                    <span>{copy.cta}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
