'use client';

import { useI18n } from '@/components/ui/providers';

export function BentoGuaranteeSection() {
  const { tr } = useI18n();

  const cards = [
    {
      span: 'lg:col-span-2',
      accent: 'from-blue-500/15 to-cyan-500/5 border-cyan-400/20',
      badge: tr('Zero Setup', 'Без установки', 'Zero Setup'),
      title: tr('Brauzer ichidagi Mini VS Code', 'Мини VS Code прямо в браузере', 'Mini VS Code right in your browser'),
      desc: tr(
        'Hech qanday dastur o‘rnatish shart emas. Qator raqamlari, aqlli podskazkalar va jonli natija bilan birinchi daqiqadan kod yozing.',
        'Ничего не нужно устанавливать. Пишите код с номерами строк, подсказками и живым результатом с первой минуты.',
        'Skip complicated installations. Write real code with line numbers, smart autocomplete, and live preview from minute one.',
      ),
      icon: '⌨',
    },
    {
      span: '',
      accent: 'from-emerald-500/15 to-teal-500/5 border-emerald-400/20',
      badge: tr('Kafolatlangan tekshiruv', 'Проверка заданий', 'Verified Practice'),
      title: tr('Xatosiz keyingi darsga o‘tish', 'Движение только после успеха', 'Real pass/fail checking'),
      desc: tr(
        'Har bir mashq tekshiriladi — xato qilsangiz aniq sababi ko‘rsatiladi.',
        'Каждое задание проверяется автоматически с понятной обратной связью.',
        'Instant feedback shows exactly what passed and what to fix before moving forward.',
      ),
      icon: '✓',
    },
    {
      span: '',
      accent: 'from-violet-500/15 to-purple-500/5 border-violet-400/20',
      badge: tr('Gamifikatsiya', 'Геймификация', 'Gamified Learning'),
      title: tr('XP, kunlik streak va yutuqlar', 'XP, серии и достижения', 'XP, streaks & badges'),
      desc: tr(
        'Har kuni 10 daqiqa o‘qib intizomni saqlang va yutuqlar to‘plang.',
        'Занимайтесь по 10 минут в день, держите серию и открывайте награды.',
        'Stay motivated every day with bite-sized goals, streaks, and milestone badges.',
      ),
      icon: '★',
    },
    {
      span: '',
      accent: 'from-amber-500/15 to-orange-500/5 border-amber-400/20',
      badge: tr('3 ta til', '3 языка', 'Trilingual'),
      title: tr('UZ / RU / EN qo‘llab-quvvatlash', 'Узбекский, русский и английский', 'Learn in your language'),
      desc: tr(
        'Interfeys va darslarni o‘zingizga qulay tilda bir tugmada almashtiring.',
        'Переключайте язык платформы и уроков в один клик.',
        'Switch between Uzbek, Russian, and English effortlessly anytime.',
      ),
      icon: '◎',
    },
    {
      span: '',
      accent: 'from-pink-500/15 to-rose-500/5 border-pink-400/20',
      badge: tr('Hamjamiyat', 'Сообщество', 'Community'),
      title: tr('Savol-javob va Forum', 'Форум и взаимопомощь', 'Active learner forum'),
      desc: tr(
        'Qiyin joyda qolib ketmaysiz — boshqa o‘quvchilar bilan fikr almashing.',
        'Задавайте вопросы и учитесь вместе с другими разработчиками.',
        'Never get stuck alone — ask questions, share solutions, and grow together.',
      ),
      icon: '💬',
    },
  ];

  return (
    <section className="gsap-reveal relative border-b border-white/[0.08] bg-[#060914] py-12 sm:py-16">
      <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-2 text-center sm:mb-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-neon-cyan">
            {tr('Nega CodeHub natija beradi?', 'Почему CodeHub работает', 'Built for real progress')}
          </p>
          <h2 className="font-[Space_Grotesk] text-2xl font-bold text-white sm:text-4xl">
            {tr('Video ko‘rish emas — real kod yozish', 'Не пассивные видео — а настоящая практика', 'Stop watching tutorials. Write real code.')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(card => (
            <div
              key={card.title}
              className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(0,0,0,0.4)] sm:p-6 ${card.accent} ${card.span}`}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-base text-white">
                  {card.icon}
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                  {card.badge}
                </span>
              </div>
              <h3 className="font-[Space_Grotesk] text-base font-bold text-white sm:text-lg">{card.title}</h3>
              <p className="mt-2 text-xs leading-6 text-slate-300/90 sm:text-sm">{card.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
