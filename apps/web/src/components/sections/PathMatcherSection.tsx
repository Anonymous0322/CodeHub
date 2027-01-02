'use client';

import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { useI18n } from '@/components/ui/providers';

interface GoalOption {
  id: string;
  accent: string;
  languages: string[];
  href: string;
  duration: string;
  uz: { label: string; headline: string; desc: string; firstLesson: string; cta: string };
  ru: { label: string; headline: string; desc: string; firstLesson: string; cta: string };
  en: { label: string; headline: string; desc: string; firstLesson: string; cta: string };
}

const GOALS: GoalOption[] = [
  {
    id: 'websites',
    accent: '#fb923c',
    languages: ['HTML5', 'CSS3', 'Responsive'],
    href: '/courses',
    duration: '3–4 hafta',
    uz: {
      label: 'Chiroyli saytlar yaratish',
      headline: 'Frontend asoslaridan boshlang',
      desc: 'Dasturlashdan umuman xabaringiz bo‘lmasa ham, HTML va CSS orqali birinchi haftaning o‘zida zamonaviy sayt yaratasiz.',
      firstLesson: 'HTML tuzilma → CSS Flexbox → Landing sahifa',
      cta: 'Sayt yaratishni boshlash',
    },
    ru: {
      label: 'Создавать сайты',
      headline: 'Начните с основ Frontend',
      desc: 'Даже без опыта вы за первую неделю соберёте свою первую современную страницу на HTML и CSS.',
      firstLesson: 'Структура HTML → CSS Flexbox → Лендинг',
      cta: 'Начать создание сайтов',
    },
    en: {
      label: 'Build modern websites',
      headline: 'Start with Frontend Fundamentals',
      desc: 'Even with zero experience, you will craft a real responsive web page in your very first week using HTML & CSS.',
      firstLesson: 'HTML Basics → CSS Flexbox → Landing Page',
      cta: 'Start building websites',
    },
  },
  {
    id: 'apps',
    accent: '#facc15',
    languages: ['JavaScript', 'DOM', 'Logic'],
    href: '/courses',
    duration: '5–6 hafta',
    uz: {
      label: 'Interaktiv web ilovalar',
      headline: 'JavaScript mantiqini egallang',
      desc: 'Tugmalar, kalkulyatorlar, o‘yinlar va ma’lumotlar bilan ishlaydigan aqlli ilovalarni noldan yozishni o‘rganing.',
      firstLesson: 'O‘zgaruvchilar → Funksiyalar → Mini ilova',
      cta: 'JavaScript kursini ochish',
    },
    ru: {
      label: 'Интерактивные веб-приложения',
      headline: 'Освойте логику JavaScript',
      desc: 'Учитесь писать живую логику: формы, калькуляторы, игры и списки задач прямо в браузере.',
      firstLesson: 'Переменные → Функции → Мини-приложение',
      cta: 'Открыть курс JavaScript',
    },
    en: {
      label: 'Build interactive web apps',
      headline: 'Master JavaScript Logic',
      desc: 'Learn variables, functions, arrays, and DOM events to build apps that respond instantly to every click.',
      firstLesson: 'Variables → Functions → Interactive App',
      cta: 'Open JavaScript track',
    },
  },
  {
    id: 'python',
    accent: '#34d399',
    languages: ['Python', 'Algorithms', 'Automation'],
    href: '/courses',
    duration: '4–6 hafta',
    uz: {
      label: 'Python & Avtomatlashtirish',
      headline: 'Eng oson va kuchli tildan boshlang',
      desc: 'Python yangi boshlanuvchilar uchun eng tushunarli til — skriptlar, botlar va sun’iy intellektga birinchi qadam.',
      firstLesson: 'Sintaksis → Sikllar → Foydali skriptlar',
      cta: 'Python bilan boshlash',
    },
    ru: {
      label: 'Python и автоматизация',
      headline: 'Самый понятный старт в программировании',
      desc: 'Изучайте алгоритмы, автоматизацию и основы ИИ на чистом и простом синтаксисе Python.',
      firstLesson: 'Синтаксис → Циклы → Полезные скрипты',
      cta: 'Начать с Python',
    },
    en: {
      label: 'Python & Automation',
      headline: 'The clearest first language',
      desc: 'Write clean, readable code from day one — ideal for problem solving, scripts, bots, and AI fundamentals.',
      firstLesson: 'Syntax → Loops → Real Scripts',
      cta: 'Start Python path',
    },
  },
  {
    id: 'portfolio',
    accent: '#a78bfa',
    languages: ['Projects', 'Challenges', 'Portfolio'],
    href: '/projects',
    duration: '2–3 hafta',
    uz: {
      label: 'Portfolio & Ishga tayyorgarlik',
      headline: 'Amaliy loyihalar bilan kuchaying',
      desc: 'Faqat nazariya emas — tayyor loyihalar yarating, ularni ulashing va bilimingizni amalda isbotlang.',
      firstLesson: 'Mini loyiha → Tekshiruv → Ochiq portfolio',
      cta: 'Loyihalarni ko‘rish',
    },
    ru: {
      label: 'Портфолио и карьера',
      headline: 'Закрепите навыки проектами',
      desc: 'Не просто читайте уроки — создавайте реальные проекты и делитесь готовым портфолио.',
      firstLesson: 'Мини-проект → Проверка → Портфолио',
      cta: 'Смотреть проекты',
    },
    en: {
      label: 'Build a Portfolio',
      headline: 'Prove what you can build',
      desc: 'Ship real projects with guided checklists and share your live portfolio link directly with recruiters.',
      firstLesson: 'Guided Build → Review → Shareable Link',
      cta: 'Explore projects',
    },
  },
];

export function PathMatcherSection() {
  const { language, tr } = useI18n();
  const reduceMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState(GOALS[0].id);
  const active = GOALS.find(g => g.id === selectedId) || GOALS[0];
  const copy = active[language] || active.en;

  return (
    <section className="gsap-reveal relative border-b border-white/[0.08] bg-[#060914] py-12 sm:py-16">
      <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#0d1328] via-[#090e1e] to-[#0c1020] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.45)] sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-neon-cyan/20 bg-neon-cyan/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-neon-cyan">
                {tr('Noldan boshlovchilar uchun', 'Для полных новичков', 'Complete Beginner Guide')}
              </span>
              <h2 className="mt-3 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
                {tr('Nimadan boshlashni bilmayapsizmi?', 'Не знаете, с чего начать?', 'Not sure where to start?')}
              </h2>
              <p className="mt-2 text-xs leading-6 text-slate-400 sm:text-sm">
                {tr(
                  'Maqsadingizni tanlang — sizga eng to‘g‘ri yo‘nalish va birinchi qadamni darhol ko‘rsatamiz.',
                  'Выберите цель — мы сразу подберём оптимальный маршрут и первый шаг.',
                  'Pick your goal and we will immediately map your clearest starting track.',
                )}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {GOALS.map(goal => {
                  const isSelected = goal.id === selectedId;
                  const gCopy = goal[language] || goal.en;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setSelectedId(goal.id)}
                      className={`rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-all ${
                        isSelected
                          ? 'bg-white/[0.08] text-white shadow-lg'
                          : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:border-white/20 hover:text-white'
                      }`}
                      style={isSelected ? { borderColor: `${goal.accent}88` } : undefined}
                    >
                      <span
                        className="mr-2 inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: goal.accent }}
                      />
                      {gCopy.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#060914]/90 p-5 sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-3xl transition-colors duration-500"
                style={{ backgroundColor: `${active.accent}28` }}
              />
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="relative space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: active.accent }}>
                      {tr('Tavsiya etilgan yo‘l', 'Рекомендуемый путь', 'Recommended path')}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
                      ⏱ {active.duration}
                    </span>
                  </div>
                  <h3 className="font-[Space_Grotesk] text-xl font-bold text-white sm:text-2xl">{copy.headline}</h3>
                  <p className="text-xs leading-6 text-slate-300 sm:text-sm">{copy.desc}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {active.languages.map(lang => (
                      <span key={lang} className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-slate-200">
                        {lang}
                      </span>
                    ))}
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 font-mono text-[11px] text-slate-300">
                    {copy.firstLesson}
                  </div>
                  <Link
                    href={active.href}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-slate-950 transition-transform hover:scale-[1.03]"
                    style={{ backgroundColor: active.accent }}
                  >
                    <span>{copy.cta}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
