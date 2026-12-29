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
    <main className="warm-dots-bg min-h-screen bg-[#141210]">
      <section className="mx-auto max-w-[1160px] px-4 pb-10 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <span className="inline-flex rounded-full border-2 border-amber-500/35 bg-amber-500/15 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
          {t('aboutStory')}
        </span>
        <h1 className="mt-5 max-w-4xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-6xl">
          {t('aboutTitle')}
        </h1>
        <p className="mt-5 max-w-2xl text-base font-semibold leading-7 text-[#c4b5a5] sm:text-lg">
          {t('aboutIntro')}
        </p>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {pillars.map(p => (
            <div key={p.label} className="card-playful p-5">
              <p className="font-display text-3xl font-bold text-amber-300">{p.value}</p>
              <p className="mt-1 text-xs font-bold text-[#c4b5a5]">{p.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1160px] gap-5 px-4 pb-12 sm:px-6 md:grid-cols-3 lg:px-8">
        {principles.map(p => (
          <article key={p.number} className="card-playful p-7 hover:-translate-y-1">
            <span className="inline-flex rounded-xl border-2 border-amber-500/35 bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold text-amber-300">
              {p.number}
            </span>
            <h2 className="mt-6 font-display text-xl font-bold text-white">{p.title}</h2>
            <p className="mt-2.5 text-sm font-semibold leading-6 text-[#c4b5a5]">{p.text}</p>
          </article>
        ))}
      </section>

      <section className="mx-auto max-w-[1160px] px-4 pb-20 sm:px-6 lg:px-8">
        <div className="card-playful bg-gradient-to-br from-[#28221d] to-[#1e1a16] p-8 text-center sm:p-12">
          <h2 className="font-display text-2xl font-bold text-white sm:text-4xl">
            {tr('Dasturlash safaringizni bugun boshlang', 'Начните свой путь в коде сегодня', 'Start your coding journey today')}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm font-semibold text-[#c4b5a5]">
            {tr('Ro‘yxatdan o‘ting va birinchi darsni brauzerda hoziroq bajaring.', 'Создайте аккаунт и пройдите первый урок прямо сейчас.', 'Create a free account and write your first working code in minutes.')}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/auth/register" className="btn-playful-amber px-6 py-3 text-xs sm:text-sm">
              {tr('Bepul boshlash', 'Начать бесплатно', 'Get started free')} →
            </Link>
            <Link href="/courses" className="btn-playful-outline px-6 py-3 text-xs sm:text-sm">
              {t('courses')}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
