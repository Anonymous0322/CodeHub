'use client';

import Link from 'next/link';
import { useI18n } from '@/components/ui/providers';

const SOCIAL_LINKS = {
  telegram: 'https://t.me/uzcodehub_tech',
  instagram: 'https://instagram.com/uzcodehub.tech',
  github: 'https://github.com/Anonymous0322',
};

const linkClassName = 'text-sm text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white';

export function Footer() {
  const { tr } = useI18n();

  return (
    <footer className="border-t border-slate-200 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-[#09090B]/90">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="CodeHub">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white dark:bg-white dark:text-slate-950">
                {'</>'}
              </span>
              <span className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">CodeHub</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-600 dark:text-slate-400">
              {tr(
                'Dasturlashni noldan o‘rganing va bilimlaringizni amaliy loyihalarda mustahkamlang.',
                'Изучайте программирование с нуля и закрепляйте знания на практических проектах.',
                'Learn to code from scratch and turn what you learn into practical projects.',
              )}
            </p>
          </div>

          <nav aria-label={tr('Platforma', 'Платформа', 'Platform')}>
            <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
              {tr('Platforma', 'Платформа', 'Platform')}
            </h2>
            <ul className="mt-4 space-y-3">
              <li><Link className={linkClassName} href="/">{tr('Bosh sahifa', 'Главная', 'Home')}</Link></li>
              <li><Link className={linkClassName} href="/courses">{tr('Kurslar', 'Курсы', 'Courses')}</Link></li>
              <li><Link className={linkClassName} href="/roadmap">{tr('Yo‘l xaritasi', 'Путь обучения', 'Roadmap')}</Link></li>
              <li><Link className={linkClassName} href="/projects">{tr('Loyihalar', 'Проекты', 'Projects')}</Link></li>
            </ul>
          </nav>

          <nav aria-label={tr('Hamjamiyat va yordam', 'Сообщество и помощь', 'Community & Support')}>
            <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
              {tr('Hamjamiyat & Yordam', 'Сообщество и помощь', 'Community & Support')}
            </h2>
            <ul className="mt-4 space-y-3">
              <li><Link className={linkClassName} href="/challenge">{tr('Kunlik mashq', 'Ежедневная практика', 'Daily Challenge')}</Link></li>
              <li><Link className={linkClassName} href="/achievements">{tr('Yutuqlar', 'Достижения', 'Achievements')}</Link></li>
              <li><Link className={linkClassName} href="/forum">{tr('Forum', 'Форум', 'Forum')}</Link></li>
              <li><Link className={linkClassName} href="/about">{tr('Biz haqimizda', 'О нас', 'About')}</Link></li>
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
              {tr('Ijtimoiy tarmoqlar', 'Социальные сети', 'Socials')}
            </h2>
            <div className="mt-4 flex gap-3">
              <a
                href={SOCIAL_LINKS.telegram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 text-slate-600 transition-all duration-300 hover:-translate-y-1 hover:scale-110 hover:border-[#229ED9]/50 hover:bg-[#229ED9]/15 hover:text-[#229ED9] hover:shadow-[0_0_15px_rgba(34,158,217,0.35)] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                  <path d="M23.91 3.79 20.3 20.84c-.27 1.2-.98 1.5-1.98.94l-5.47-4.03-2.64 2.54c-.29.29-.53.53-1.09.53l.39-5.57L19.65 6.7c.42-.37-.09-.58-.65-.21L6.1 14.6.68 12.9c-1.18-.37-1.2-1.18.25-1.75L22.14 2.9c.98-.36 1.84.24 1.77.89Z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 text-slate-600 transition-all duration-300 hover:-translate-y-1 hover:scale-110 hover:border-pink-500/50 hover:bg-pink-500/15 hover:text-pink-500 hover:shadow-[0_0_15px_rgba(236,72,153,0.35)] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 text-slate-600 transition-all duration-300 hover:-translate-y-1 hover:scale-110 hover:border-slate-400 hover:bg-slate-900/10 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-white/40 dark:hover:bg-white/15 dark:hover:text-white"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                  <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.61 1.21 3.24.93.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.06 1.15a10.6 10.6 0 0 1 5.57 0c2.12-1.45 3.06-1.15 3.06-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.62 5.23-5.11 5.51.4.35.76 1.03.76 2.08v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2027 CodeHub. Barcha huquqlar himoyalangan.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="transition-colors hover:text-slate-950 dark:hover:text-white">
              {tr('Maxfiylik siyosati', 'Политика конфиденциальности', 'Privacy policy')}
            </Link>
            <Link href="/terms" className="transition-colors hover:text-slate-950 dark:hover:text-white">
              {tr('Foydalanish shartlari', 'Условия использования', 'Terms of use')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
