'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers';

export default function AboutPage() {
  const { t, tr } = useI18n();

  const principles = [
    { number: '01', title: t('principleZeroTitle'), text: t('principleZeroText'), accent: 'text-cyan-400 border-cyan-400/25 bg-cyan-500/10' },
    { number: '02', title: t('principleBuildTitle'), text: t('principleBuildText'), accent: 'text-violet-400 border-violet-400/25 bg-violet-500/10' },
    { number: '03', title: t('principlePurposeTitle'), text: t('principlePurposeText'), accent: 'text-emerald-400 border-emerald-400/25 bg-emerald-500/10' },
  ];

  const pillars = [
    { value: '0%', label: tr('Zerikarli nazariya', 'Скучной воды', 'Fluff') },
    { value: '100%', label: tr('Brauzerda amaliyot', 'Практика в браузере', 'Hands-on browser IDE') },
    { value: '3', label: tr('Til (UZ / RU / EN)', 'Языка (UZ / RU / EN)', 'Supported languages') },
    { value: '24/7', label: tr('Ochiq platforma', 'Открытая платформа', 'Always accessible') },
  ];

  return (
    <main className="relative overflow-hidden bg-[#050711]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(91,140,255,0.22),transparent_70%)]"
      />
      <div className="premium-grid pointer-events-none absolute inset-0 opacity-35" />

      <section className="relative mx-auto max-w-[1160px] px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <span className="inline-flex rounded-full border border-neon-cyan/25 bg-neon-cyan/10 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-neon-cyan">
          {t('aboutStory')}
        </span>
        <h1 className="mt-5 max-w-4xl font-[Space_Grotesk] text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
          {t('aboutTitle')}
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
          {t('aboutIntro')}
        </p>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {pillars.map(p => (
            <div key={p.label} className="rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5 backdrop-blur-md">
              <p className="font-[Space_Grotesk] text-3xl font-bold text-white">{p.value}</p>
              <p className="mt-1 text-xs text-slate-400">{p.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative mx-auto grid max-w-[1160px] gap-5 px-4 pb-14 sm:px-6 md:grid-cols-3 lg:px-8">
        {principles.map(p => (
          <article
            key={p.number}
            className="rounded-3xl border border-white/10 bg-[#0b1022]/85 p-7 transition-all duration-300 hover:-translate-y-1 hover:border-neon-cyan/35"
          >
            <span className={`inline-flex rounded-xl border px-3 py-1 font-mono text-xs font-bold ${p.accent}`}>
              {p.number}
            </span>
            <h2 className="mt-8 font-[Space_Grotesk] text-xl font-bold text-white">{p.title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-400">{p.text}</p>
          </article>
        ))}
      </section>

      <section className="relative mx-auto max-w-[1160px] px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-indigo-400/25 bg-gradient-to-br from-[#121836] to-[#1a1236] p-8 text-center sm:p-12">
          <h2 className="font-[Space_Grotesk] text-2xl font-bold text-white sm:text-4xl">
            {tr('Dasturlash safaringizni bugun boshlang', 'Начните свой путь в коде сегодня', 'Start your coding journey today')}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
            {tr('Ro‘yxatdan o‘ting va birinchi darsni brauzerda hoziroq bajaring.', 'Создайте аккаунт и пройдите первый урок прямо сейчас.', 'Create a free account and write your first working code in minutes.')}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/auth/register" className="rounded-full bg-gradient-to-r from-[#5b8cff] to-[#a83dff] px-6 py-3 text-xs font-bold text-white shadow-lg sm:text-sm">
              {tr('Bepul boshlash', 'Начать бесплатно', 'Get started free')} →
            </Link>
            <Link href="/courses" className="rounded-full border border-white/20 bg-white/[0.05] px-6 py-3 text-xs font-semibold text-white hover:border-white/40 sm:text-sm">
              {t('courses')}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
