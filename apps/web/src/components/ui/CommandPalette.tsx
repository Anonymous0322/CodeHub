'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/components/ui/providers';
import { useAuthStore } from '@/store/authStore';

const OPEN_PALETTE_EVENT = 'codehub:open-command-palette';

export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { t, tr } = useI18n();
  const currentUser = useAuthStore(state => state.currentUser);

  const items = useMemo(() => [
    { href: '/courses', label: t('courses') },
    { href: '/challenge', label: tr('Kunlik mashq', 'Задание дня', 'Challenge') },
    { href: '/achievements', label: tr('Yutuqlar', 'Награды', 'Achievements') },
    { href: '/forum', label: tr('Forum', 'Форум', 'Forum') },
    { href: '/profile', label: t('profile') },
    { href: '/study-plan', label: tr('Haftalik reja', 'План на неделю', 'Study plan') },
    ...((currentUser?.role === 'admin' || currentUser?.role === 'creator')
      ? [{ href: '/admin', label: t('adminPanel') }]
      : []),
  ], [currentUser?.role, t, tr]);

  const filteredItems = items.filter(item => item.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      } else if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    const handleOpen = () => setOpen(true);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_PALETTE_EVENT, handleOpen);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_PALETTE_EVENT, handleOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    inputRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  const navigateToFirstResult = () => {
    const firstItem = filteredItems[0];
    if (!firstItem) return;
    router.push(firstItem.href);
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-4 pt-[min(20vh,10rem)] backdrop-blur-sm"
      onMouseDown={event => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={tr('Tezkor qidiruv', 'Быстрый поиск', 'Quick navigation')}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#09090B]/90 shadow-2xl backdrop-blur-xl"
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4">
          <svg className="h-5 w-5 shrink-0 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            ref={inputRef}
            autoComplete="off"
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter') navigateToFirstResult();
            }}
            placeholder={tr('Qayerga o‘tmoqchisiz?', 'Куда перейти?', 'Jump to…')}
            aria-label={tr('Sahifalarni qidirish', 'Поиск страниц', 'Search pages')}
            className="h-14 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
          />
          <kbd className="rounded-md border border-white/10 px-1.5 py-1 font-mono text-[10px] text-zinc-500">ESC</kbd>
        </div>
        <div className="max-h-[min(60vh,24rem)] overflow-y-auto p-2">
          {filteredItems.length ? filteredItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-zinc-200 transition-colors hover:bg-indigo-500/15 hover:text-white focus-visible:bg-indigo-500/15 focus-visible:outline-none"
            >
              <span>{item.label}</span>
              <span className="text-xs text-zinc-500">↵</span>
            </Link>
          )) : (
            <p className="px-3 py-8 text-center text-sm text-zinc-500">
              {tr('Hech narsa topilmadi', 'Ничего не найдено', 'No matching pages')}
            </p>
          )}
        </div>
        <div className="border-t border-white/10 px-4 py-2 text-[10px] text-zinc-500">
          {tr('Sahifaga o‘tish uchun Enter tugmasini bosing', 'Нажмите Enter, чтобы перейти', 'Press Enter to open the first result')}
        </div>
      </section>
    </div>
  );
}
