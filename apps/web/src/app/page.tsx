'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useI18n } from '@/components/providers';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';
import { getSupabase } from '@/lib/supabase';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { ProgressBar, SectionHeading, StatTile } from '@/components/ui/SystemComponents';

export default function HomePage() {
  const { t, tr, language, formatText } = useI18n();
  const reduceMotion = useReducedMotion();
  const currentUser = useAuthStore(state => state.currentUser);
  const completedIds = useLearningProgressStore(state => state.completedLessonIds);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);
  const initialized = useCourseStore(state => state.initialized);

  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let cancelled = false;
    const supabase = getSupabase();
    void Promise.resolve(supabase.rpc('get_project_member_count'))
      .then(({ data, error }) => {
        if (error) return;
        const count = Number(data);
        if (!cancelled && Number.isSafeInteger(count) && count >= 0) setMemberCount(count);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const totalLessons = courses.reduce((sum, c) => sum + (c.levels?.length || 0), 0);

  const features = [
    {
      title: tr('Interaktiv darslar', 'Интерактивные уроки', 'Interactive Lessons'),
      desc: tr('Qisqa va tushunarli tushuntirishlar, real kod misollari bilan.', 'Пошаговые объяснения и практические примеры кода.', 'Step-by-step theory paired with runnable examples.'),
      badge: '01',
    },
    {
      title: tr('Brauzerda Mini VS Code', 'Mini VS Code в браузере', 'Browser Code Editor'),
      desc: tr('Dastur o‘rnatmasdan HTML, CSS, JavaScript va Python yozing.', 'Пишите HTML, CSS, JavaScript и Python без установки.', 'Write, run, and verify code with zero local setup.'),
      badge: '02',
    },
    {
      title: tr('Aniq tekshiruv tizimi', 'Умная проверка задач', 'Instant Verification'),
      desc: tr('Har bir amaliy topshiriq avtomatik tekshiriladi va xato sababi ko‘rsatiladi.', 'Каждое задание проверяется с понятной обратной связью.', 'Immediate pass/fail feedback before moving forward.'),
      badge: '03',
    },
    {
      title: tr('Progress va XP', 'Прогресс и XP', 'Gamified Analytics'),
      desc: tr('Yakunlangan darslar, kunlik streak va yutuqlarni kuzatib boring.', 'Отслеживайте пройденные уроки, серии и награды.', 'Track streaks, levels, completed lessons, and badges.'),
      badge: '04',
    },
  ];

  const steps = [
    { num: '01', title: t('stepChooseTitle'), desc: t('stepChooseText') },
    { num: '02', title: t('stepStartTitle'), desc: t('stepStartText') },
    { num: '03', title: t('stepLearnTitle'), desc: t('stepLearnText') },
    { num: '04', title: t('stepBuildTitle'), desc: t('stepBuildText') },
  ];

  const faqs = [
    {
      q: t('faqQ1'),
      a: t('faqA1'),
    },
    {
      q: t('faqQ2'),
      a: t('faqA2'),
    },
    {
      q: t('faqQ3'),
      a: t('faqA3'),
    },
    {
      q: t('faqQ4'),
      a: t('faqA4'),
    },
  ];

  return (
    <main className="bg-bg-primary text-text-primary">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-border-subtle">
        <div aria-hidden="true" className="ch-grid-bg pointer-events-none absolute inset-0 opacity-60" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-[420px] w-[420px] rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--accent-primary), transparent 70%)' }}
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
            >
              <span className="ch-badge text-accent-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-secondary" />
                {t('heroBadge')}
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-text-primary sm:text-5xl lg:text-6xl">
                {tr('Dasturlashni o‘rganing.', 'Учитесь программировать.', 'Learn to Code.')}{' '}
                <span className="gradient-text block mt-1">
                  {tr('Kelajagingizni quring.', 'Создавайте будущее.', 'Build Your Future.')}
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-text-secondary">
                {t('heroText')}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href={currentUser ? '/dashboard' : '/auth/register'}
                  className="ch-btn-primary px-6 py-3 text-sm"
                >
                  {currentUser ? tr('Panelga o‘tish', 'Перейти в панель', 'Go to Dashboard') : tr('O‘rganishni boshlash', 'Начать обучение', 'Start Learning')}
                  <span aria-hidden="true">→</span>
                </Link>
                <Link href="/courses" className="ch-btn-secondary px-6 py-3 text-sm">
                  {t('explore')}
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-text-secondary">
                <span>✓ {tr('Bepul boshlash', 'Бесплатный старт', 'Free to start')}</span>
                <span>✓ {tr('Real kod tekshiruvi', 'Проверка кода', 'Live verification')}</span>
                <span>✓ UZ / RU / EN</span>
              </div>
            </motion.div>

            {/* Right: Clean IDE Preview */}
            <motion.div
              className="ch-surface overflow-hidden"
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <div className="flex items-center justify-between border-b border-border-subtle bg-bg-secondary px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-mono text-[11px] text-text-secondary">welcome.js</span>
                </div>
                <span className="ch-badge text-[10px] text-emerald-400 border-emerald-500/30">
                  ● Ready
                </span>
              </div>
              <pre className="overflow-x-auto bg-[#0d1220] p-5 font-mono text-xs leading-7 text-slate-200 sm:text-[13px]">
                <code>{`const learner = {
  name: "Developer",
  track: ["HTML", "CSS", "JavaScript", "Python"],
  dailyMinutes: 20,
};

function buildFuture(user) {
  return \`\${user.name} builds \${user.track.length} core tracks\`;
}

console.log(buildFuture(learner));`}</code>
              </pre>
              <div className="flex items-center justify-between border-t border-border-subtle bg-bg-secondary px-4 py-3 font-mono text-xs">
                <span className="text-emerald-400">❯ Developer builds 4 core tracks</span>
                <span className="text-accent-primary font-semibold">✓ Passed</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. REAL STATS */}
      <section className="border-b border-border-subtle bg-bg-secondary/50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatTile
              label={t('statsCourses')}
              value={<AnimatedNumber value={courses.length} /> as unknown as string}
              sub={tr('Faol yo‘nalishlar', 'Активных курсов', 'Active tracks from Supabase')}
            />
            <StatTile
              label={t('statsLessons')}
              value={<AnimatedNumber value={totalLessons} /> as unknown as string}
              sub={tr('Dars va testlar', 'Уроков и тестов', 'Interactive lessons & quizzes')}
            />
            <StatTile
              label={t('statsMembers')}
              value={memberCount === null ? '—' : (<AnimatedNumber value={memberCount} /> as unknown as string)}
              sub={tr('Ro‘yxatdan o‘tganlar', 'Участников платформы', 'Registered learners')}
            />
          </div>
        </div>
      </section>

      {/* 3. PROGRAMMING LANGUAGE TRACKS */}
      <section className="border-b border-border-subtle py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow={t('basics')}
              title={t('choose')}
              description={tr('Har bir kurs amaliy topshiriqlar va testlar bilan tuzilgan.', 'Каждый курс включает теорию, практику и тесты.', 'Structured tracks with hands-on exercises and tests.')}
            />
            <Link href="/courses" className="text-sm font-semibold text-accent-primary hover:underline">
              {t('viewAll')} →
            </Link>
          </div>

          {!initialized ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className="ch-surface h-48 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {courses.map(course => {
                const done = (course.levels || []).filter(l => completedIds.includes(`${course.id}:${l.id}`)).length;
                const total = course.levels?.length || 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <Link key={course.id} href={`/courses/${course.slug}`} className="ch-surface ch-surface-hover flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border-subtle bg-bg-secondary p-2">
                          <img
                            src={course.iconUrl || `/images/logos/${course.languageCode}.svg`}
                            alt={course.title}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <span className="ch-badge capitalize">{t(course.difficulty)}</span>
                      </div>
                      <h3 className="mt-4 text-base font-bold text-text-primary">
                        {formatText(course.translations?.[language]?.title || course.title)}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-text-secondary">
                        {formatText(course.translations?.[language]?.description || course.description)}
                      </p>
                    </div>
                    <div className="mt-5 space-y-2">
                      <div className="flex justify-between text-[11px] font-medium text-text-secondary">
                        <span>{total} {t('levels')}</span>
                        <span>{pct}%</span>
                      </div>
                      <ProgressBar value={pct} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. PLATFORM FEATURES */}
      <section className="border-b border-border-subtle bg-bg-secondary/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            align="center"
            eyebrow={t('why')}
            title={tr('Natija beradigan o‘quv platforma', 'Платформа, созданная для результата', 'Designed for real developer progress')}
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(item => (
              <div key={item.badge} className="ch-surface p-6">
                <span className="font-mono text-xs font-bold text-accent-primary">{item.badge}</span>
                <h3 className="mt-4 text-base font-bold text-text-primary">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-text-secondary">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS */}
      <section className="border-b border-border-subtle py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading align="center" eyebrow={t('howItWorks')} title={tr('4 ta oddiy qadam', '4 простых шага', 'How CodeHub works')} />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(step => (
              <div key={step.num} className="ch-surface p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent-primary/15 font-mono text-xs font-bold text-accent-primary">
                  {step.num}
                </span>
                <h3 className="mt-4 text-base font-bold text-text-primary">{step.title}</h3>
                <p className="mt-2 text-sm text-text-secondary">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ */}
      <section className="border-b border-border-subtle bg-bg-secondary/40 py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <SectionHeading align="center" eyebrow="FAQ" title={t('faqTitle')} />
          <div className="mt-8 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="ch-surface overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-text-primary"
                  >
                    <span>{item.q}</span>
                    <span className={`font-mono text-lg text-accent-primary transition-transform ${isOpen ? 'rotate-45' : ''}`}>+</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="border-t border-border-subtle px-5 py-4 text-sm leading-6 text-text-secondary">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. FINAL CTA */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="ch-surface flex flex-col items-center justify-between gap-6 p-8 text-center sm:flex-row sm:p-10 sm:text-left">
            <div>
              <h2 className="text-2xl font-bold text-text-primary sm:text-3xl">
                {tr('Bugun birinchi kodingizni yozing', 'Напишите свой первый код сегодня', 'Start building your developer portfolio today')}
              </h2>
              <p className="mt-2 text-sm text-text-secondary">
                {tr('Bepul ro‘yxatdan o‘ting va barcha darslarga ega bo‘ling.', 'Зарегистрируйтесь бесплатно и получите доступ ко всем курсам.', 'Create your free account and track real progress across every course.')}
              </p>
            </div>
            <Link href="/auth/register" className="ch-btn-primary shrink-0 px-6 py-3 text-sm">
              {tr('Ro‘yxatdan o‘tish', 'Начать бесплатно', 'Get Started')} →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
