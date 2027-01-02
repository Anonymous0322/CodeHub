'use client';

import Link from 'next/link';
import { useI18n } from '@/components/ui/providers';

export function Footer() {
  const { t, tr } = useI18n();

  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
        <p>© {new Date().getFullYear()} CodeHub. {t('allRightsReserved')}</p>
        <div className="flex items-center gap-4">
          <Link href="/privacy" className="transition-colors hover:text-zinc-300">
            {tr('Maxfiylik siyosati', 'Политика конфиденциальности', 'Privacy')}
          </Link>
          <Link href="/terms" className="transition-colors hover:text-zinc-300">
            {tr('Foydalanish shartlari', 'Условия использования', 'Terms')}
          </Link>
        </div>
      </div>
    </footer>
  );
}
