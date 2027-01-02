'use client';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useI18n } from '@/components/ui/providers';

export function BeginnerFaqCta() {
  const { tr } = useI18n();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: tr('Oldindan dasturlash tajribam bo‘lishi shartmi?', 'Нужен ли опыт программирования?', 'Do I need any prior coding experience?'),
      a: tr(
        'Mutlaqo yo‘q. Har bir kurs noldan boshlanadi va barcha tushunchalar oddiy, tushunarli tilda amaliy misollar bilan tushuntiriladi.',
        'Совсем нет. Каждый курс начинается с нуля и объясняет все понятия простым языком на практических примерах.',
        'Not at all. Every track starts from absolute zero and explains concepts step by step with hands-on exercises.',
      ),
    },
    {
      q: tr('Kompyuterimga qandaydir dastur o‘rnatish kerakmi?', 'Нужно ли устанавливать программы на компьютер?', 'Do I need to install any software?'),
      a: tr(
        'Yo‘q! CodeHub ichidagi Mini VS Code muharriri orqali HTML, CSS va JavaScript kodlarini to‘g‘ridan-to‘g‘ri brauzerda yozib sinaysiz.',
        'Нет! Встроенный редактор Mini VS Code позволяет писать и проверять код прямо в браузере.',
        'No setup required. Write, run, and verify HTML, CSS, and JavaScript right inside the built-in browser editor.',
      ),
    },
    {
      q: tr('Kuniga qancha vaqt ajratish kifoya?', 'Сколько времени нужно уделять в день?', 'How much time should I spend per day?'),
      a: tr(
        'Kuniga 15–20 daqiqa muntazam mashq qilish yetarli. Qisqa darslar va kunlik streak tizimi o‘rganishni odatga aylantiradi.',
        'Достаточно 15–20 минут регулярной практики в день. Короткие уроки и система серий помогут не бросить.',
        'Even 15–20 minutes a day builds real momentum. Bite-sized lessons and daily streaks keep you consistent.',
      ),
    },
    {
      q: tr('O‘rganish bepulmi?', 'Обучение бесплатное?', 'Is CodeHub free to start?'),
      a: tr(
        'Ha, ro‘yxatdan o‘tib darslarni, testlarni va amaliy mashqlarni hoziroq boshlashingiz mumkin.',
        'Да, вы можете зарегистрироваться и начать уроки, тесты и практику прямо сейчас.',
        'Yes — create a free account and start interactive lessons, quizzes, and projects immediately.',
      ),
    },
  ];

  return (
    <>
      <section className="gsap-reveal border-b border-white/[0.08] bg-[#060914] py-12 sm:py-16">
        <div className="mx-auto max-w-[900px] px-4 sm:px-6">
          <div className="mb-8 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neon-cyan">FAQ</p>
            <h2 className="mt-1 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
              {tr('Ko‘p beriladigan savollar', 'Частые вопросы', 'Frequently asked questions')}
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b1022]/85 transition-colors hover:border-white/20"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white"
                  >
                    <span>{item.q}</span>
                    <span className={`shrink-0 font-mono text-lg text-neon-cyan transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`}>
                      +
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24 }}
                        className="overflow-hidden"
                      >
                        <p className="border-t border-white/[0.06] px-5 py-4 text-xs leading-6 text-slate-300 sm:text-sm">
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

      <section className="gsap-reveal relative overflow-hidden bg-[#070b17] py-14 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(115,70,255,0.22),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-[960px] px-4 sm:px-6">
          <div className="rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-[#141938] via-[#0d1228] to-[#1a1338] px-6 py-12 text-center shadow-[0_28px_80px_rgba(0,0,0,0.5)] sm:px-12">
            <span className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-emerald-300">
              {tr('Bugunoq boshlang', 'Начните сегодня', 'Start Free Today')}
            </span>
            <h2 className="mx-auto mt-4 max-w-xl font-[Space_Grotesk] text-2xl font-bold text-white sm:text-4xl">
              {tr(
                'Birinchi qator kodingizni hoziroq yozing',
                'Напишите свою первую строку кода прямо сейчас',
                'Write your first line of real code today',
              )}
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-xs leading-6 text-slate-300 sm:text-sm">
              {tr(
                'Darslar, testlar, amaliy mashqlar va real loyihalar — hammasi bitta platformada.',
                'Уроки, тесты, практика и реальные проекты — всё на одной платформе.',
                'Interactive lessons, quizzes, browser IDE, and real projects — all in one structured path.',
              )}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/auth/register"
                className="rounded-full bg-gradient-to-r from-[#7346ff] to-[#a83dff] px-6 py-3 text-xs font-bold text-white shadow-[0_10px_30px_rgba(132,65,255,0.4)] transition-transform hover:-translate-y-0.5 sm:text-sm"
              >
                {tr('Bepul boshlash', 'Начать бесплатно', 'Create free account')} →
              </Link>
              <Link
                href="/courses"
                className="rounded-full border border-white/20 bg-white/[0.05] px-6 py-3 text-xs font-semibold text-white hover:border-white/40 sm:text-sm"
              >
                {tr('Kurslarni ko‘rish', 'Смотреть курсы', 'Explore courses')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
