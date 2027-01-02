'use client';

import Link from 'next/link';
import { useI18n } from '@/components/ui/providers';

export default function AboutPage() {
  const { t, tr } = useI18n();

  const principles = [
    { number: '01', title: t('principleZeroTitle'), text: t('principleZeroText') },
    { number: '02', title: t('principleBuildTitle'), text: t('principleBuildText') },
    { number: '03', title: t('principlePurposeTitle'), text: t('principlePurposeText') },
  ];

  return (
    <main className="min-h-screen bg-bg-primary text-text-primary">
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-16 sm:px-6 lg:px-8">
        <span className="ch-badge text-accent-secondary">{t('aboutStory')}</span>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold tracking-tight text-text-primary sm:text-5xl">
          {t('aboutTitle')}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-text-secondary">
          {t('aboutIntro')}
        </p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-4 pb-14 sm:px-6 md:grid-cols-3 lg:px-8">
        {principles.map(p => (
          <article key={p.number} className="ch-surface ch-surface-hover p-6">
            <span className="font-mono text-xs font-bold text-accent-primary">{p.number}</span>
            <h2 className="mt-6 text-lg font-bold text-text-primary">{p.title}</h2>
            <p className="mt-2 text-sm leading-6 text-text-secondary">{p.text}</p>
          </article>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="ch-surface p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold text-text-primary sm:text-3xl">
            {tr('Dasturlash safaringizni bugun boshlang', 'Начните свой путь в коде сегодня', 'Start your coding journey today')}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-text-secondary">
            {tr('Ro‘yxatdan o‘ting va birinchi darsni brauzerda hoziroq bajaring.', 'Создайте аккаунт и пройдите первый урок прямо сейчас.', 'Create a free account and write your first working code in minutes.')}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/auth/register" className="ch-btn-primary px-6 py-3 text-sm">
              {tr('Bepul boshlash', 'Начать бесплатно', 'Get Started')} →
            </Link>
            <Link href="/courses" className="ch-btn-secondary px-6 py-3 text-sm">
              {t('courses')}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
