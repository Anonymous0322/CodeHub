'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import clsx from 'clsx';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Moon, Settings, Sun } from 'lucide-react';
import { useI18n } from '@/components/ui/providers';
import { useAuthStore } from '@/store/authStore';
import { NotificationCenter } from '@/components/layout/NotificationCenter';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { useSeasonSettings } from '@/components/effects/SeasonProvider';


function SettingsPopover() {
  const { theme, toggleTheme, tr } = useI18n();
  const { effectsEnabled, setEffectsEnabled } = useSeasonSettings();
  const [open, setOpen] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const handleDismiss = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === 'Escape') setOpen(false);
        return;
      }
      if (event.target instanceof Node && !popoverRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleDismiss);
    document.addEventListener('keydown', handleDismiss);
    return () => {
      document.removeEventListener('pointerdown', handleDismiss);
      document.removeEventListener('keydown', handleDismiss);
    };
  }, [open]);

  const chooseTheme = (nextTheme: 'dark' | 'light') => {
    if (theme !== nextTheme) toggleTheme();
  };

  const changeEffects = (enabled: boolean) => {
    setSaveError(false);
    try {
      setEffectsEnabled(enabled);
    } catch {
      setSaveError(true);
    }
  };

  return (
    <div ref={popoverRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(current => !current)}
        title={tr('Sozlamalar', 'Настройки', 'Settings')}
        aria-label={tr('Sozlamalar', 'Настройки', 'Settings')}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-700 transition-colors duration-200 hover:border-indigo-400/40 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 dark:border-white/10 dark:bg-white/[0.045] dark:text-zinc-200 dark:hover:bg-white/5 dark:hover:text-white"
      >
        <Settings className="h-4 w-4" aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={tr('Sozlamalar', 'Настройки', 'Settings')}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: 'easeOut' }}
            className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-[#09090B]/95"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-600 dark:text-zinc-400">{tr('Tema', 'Тема', 'Theme')}</p>
              <div
                role="group"
                aria-label={tr('Tema', 'Тема', 'Theme')}
                className="relative flex w-fit items-center gap-1 rounded-full bg-slate-200/80 p-1 dark:bg-white/10"
              >
                <button
                  type="button"
                  title="Light"
                  aria-label="Light"
                  aria-pressed={theme === 'light'}
                  onClick={() => chooseTheme('light')}
                  className="relative flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  {theme === 'light' && (
                    <motion.span
                      layoutId="theme-toggle-pill"
                      transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-zinc-800"
                    />
                  )}
                  <motion.span
                    animate={{ rotate: theme === 'light' ? 45 : 0, scale: theme === 'light' ? 1.1 : 1 }}
                    transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }}
                    className={clsx('relative z-10', theme === 'light' ? 'text-amber-500' : 'text-slate-500 dark:text-zinc-400')}
                  >
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  </motion.span>
                </button>
                <button
                  type="button"
                  title="Dark"
                  aria-label="Dark"
                  aria-pressed={theme === 'dark'}
                  onClick={() => chooseTheme('dark')}
                  className="relative flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  {theme === 'dark' && (
                    <motion.span
                      layoutId="theme-toggle-pill"
                      transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-zinc-800"
                    />
                  )}
                  <motion.span
                    animate={{ rotate: theme === 'dark' ? -20 : 0, scale: theme === 'dark' ? 1.1 : 1 }}
                    transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }}
                    className={clsx('relative z-10', theme === 'dark' ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-500 dark:text-zinc-400')}
                  >
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  </motion.span>
                </button>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-white/10">
              <span className="text-xs font-semibold leading-4 text-slate-700 dark:text-zinc-300">{tr('Fasl animatsiyalari', 'Сезонные эффекты', 'Seasonal Effects')}</span>
              <button
                type="button"
                role="switch"
                aria-checked={effectsEnabled}
                aria-label={tr('Fasl animatsiyalari', 'Сезонные эффекты', 'Seasonal Effects')}
                onClick={() => changeEffects(!effectsEnabled)}
                className={clsx(
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#09090B]',
                  effectsEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-zinc-700'
                )}
              >
                <span className={clsx('h-4 w-4 rounded-full bg-white shadow-sm transition-transform', effectsEnabled ? 'translate-x-6' : 'translate-x-1')} />
              </button>
            </div>
            {saveError && <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-300">{tr('Sozlama saqlanmadi.', 'Не удалось сохранить настройку.', 'Could not save this setting.')}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ===== NAVIGATION =====
export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t, tr } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const currentUser = useAuthStore(state => state.currentUser);
  const logout = useAuthStore(state => state.logout);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen && !profileOpen) return;
    const handleDismiss = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === 'Escape') {
          setMobileOpen(false);
          setProfileOpen(false);
        }
        return;
      }
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (mobileOpen && navRef.current && !navRef.current.contains(target)) setMobileOpen(false);
      if (profileOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('pointerdown', handleDismiss);
    document.addEventListener('keydown', handleDismiss);
    return () => {
      document.removeEventListener('pointerdown', handleDismiss);
      document.removeEventListener('keydown', handleDismiss);
    };
  }, [mobileOpen, profileOpen]);

  const isActive = (p: string) => pathname === p;

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
      router.replace('/auth/login');
    } catch (error) {
      const message = error instanceof Error ? error.message : tr('Hisobdan chiqib bo‘lmadi.', 'Не удалось выйти из аккаунта.', 'Could not sign out.');
      console.error('Hisobdan chiqish amalga oshmadi.', error);
      setLogoutError(message);
    }
  };

  return (
    <nav ref={navRef} className="sticky top-0 z-50 border border-slate-200 bg-white/90 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#09090B]/90">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">

          {/* Logo */}
          <Link href="/" className="group flex items-center gap-2.5" aria-label="CodeHub">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-indigo-500 to-blue-500 font-mono text-[11px] font-bold text-white shadow-[0_8px_24px_rgba(99,102,241,0.32),inset_0_1px_0_rgba(255,255,255,0.18)] transition-transform duration-200 group-hover:scale-105">
              &lt;/&gt;
            </div>
            <span className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">CodeHub</span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden items-center gap-0.5 xl:flex">
            {['/', '/courses', '/roadmap', '/projects', '/challenge', '/achievements', '/forum', '/about'].map(path => (
              <Link
                key={path}
                href={path}
                aria-current={isActive(path) ? 'page' : undefined}
                className={clsx(
                  'rounded-full px-2.5 py-2 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
                  isActive(path)
                    ? 'border border-indigo-500/30 bg-gradient-to-r from-indigo-500/20 to-blue-500/20 text-slate-900 dark:text-white'
                    : 'border border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white'
                )}
              >
                {path === '/' ? t('home') : path === '/courses' ? t('courses') : path === '/roadmap' ? t('roadmap') : path === '/projects' ? tr('Loyihalar', 'Проекты', 'Projects') : path === '/challenge' ? tr('Kunlik maşq', 'Задание дня', 'Daily') : path === '/achievements' ? tr('Yutuqlar', 'Награды', 'Badges') : path === '/forum' ? tr('Forum', 'Форум', 'Forum') : t('about')}
              </Link>
            ))}
          </div>

          {/* Desktop right */}
          <div className="hidden items-center gap-2 xl:flex">
            <LanguageSwitcher />
            <NotificationCenter />
            <SettingsPopover />
            <span className="h-4 w-px bg-slate-200 dark:bg-white/10"/>
            {currentUser ? (
              <div ref={profileMenuRef} className="relative">
                <button type="button" onClick={() => setProfileOpen(open => !open)} aria-controls="desktop-profile-menu" aria-expanded={profileOpen} aria-label={profileOpen ? tr('Profil menyusini yopiş', 'Закрыть меню профиля', 'Close profile menu') : tr('Profil menyusini oçiş', 'Открыть меню профиля', 'Open profile menu')} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-1.5 pr-3 text-left transition-colors hover:border-indigo-400/40 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.05] dark:hover:bg-white/5">
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#3b82f6] to-[#8b5cf6] text-xs font-bold text-white">
                    {currentUser.avatar ? <img src={currentUser.avatar} alt="" className="h-full w-full object-cover" /> : currentUser.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-28 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{currentUser.name}</span>
                  <svg className={clsx('h-3 w-3 text-slate-500 dark:text-slate-400 transition-transform', profileOpen && 'rotate-180')} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      id="desktop-profile-menu"
                      initial={shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: 'easeOut' }}
                      className="absolute right-0 top-full z-50 mt-2 w-52 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#09090B]/90"
                    >
                      <div className="border-b border-slate-200 px-3 py-2 dark:border-white/10"><p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{currentUser.name}</p><p className="truncate text-xs text-slate-600 dark:text-zinc-400">{currentUser.email}</p></div>
                      <Link href="/profile" onClick={() => setProfileOpen(false)} className="mt-1 block rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-white/5">{t('profile')}</Link>
                      <Link href="/study-plan" onClick={() => setProfileOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-white/5">{tr('Haftalik reja', 'План на неделю', 'Weekly plan')}</Link>
                      <Link href="/portfolio" onClick={() => setProfileOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-white/5">{tr('Mening portfolioim', 'Моё портфолио', 'My portfolio')}</Link>
                      {(currentUser.role === 'admin' || currentUser.role === 'creator') && <Link href="/admin" onClick={() => setProfileOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-white/5">{t('adminPanel')}</Link>}
                      {logoutError && <p role="alert" className="px-3 py-2 text-xs text-rose-300">{logoutError}</p>}
                      <button onClick={() => void handleLogout()} className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-300 transition-colors hover:bg-red-500/10">{t('signOut')}</button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : <>
              <Link href="/auth/login" className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:text-zinc-300 dark:hover:border-white/20 dark:hover:bg-white/[0.05] dark:hover:text-white">{t('login')}</Link>
              <Link href="/auth/register" className="rounded-lg border border-indigo-400/20 bg-gradient-to-r from-indigo-600 to-blue-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_24px_rgba(99,102,241,0.38),0_8px_20px_rgba(37,99,235,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:from-indigo-500 hover:to-blue-400 hover:shadow-[0_0_32px_rgba(99,102,241,0.48),0_10px_24px_rgba(37,99,235,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b]">
                {tr('Boshlash', 'Начать', 'Get started')}
              </Link>
            </>}
          </div>

          {/* Mobile: lang + burger */}
          <div className="flex items-center gap-2 xl:hidden">
            <LanguageSwitcher />
            <NotificationCenter />
            <SettingsPopover />
            <button
              type="button"
              aria-controls="mobile-navigation-menu"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? tr('Menyuni yopiş', 'Закрыть меню', 'Close menu') : tr('Menyuni oçiş', 'Открыть меню', 'Open menu')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 transition hover:border-indigo-400/40 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
              onClick={() => setMobileOpen(v => !v)}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                  : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/>}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-navigation-menu"
            initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            className="max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain border-t border-slate-200 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] xl:hidden dark:border-white/10"
          >
            <div className="grid gap-1 mb-4">
              {[[ '/', t('home')], ['/courses', t('courses')], ['/roadmap', t('roadmap')], ['/projects', tr('Loyihalar', 'Проекты', 'Projects')], ['/challenge', tr('Kunlik maşq', 'Ежедневное задание', 'Daily challenge')], ['/achievements', tr('Yutuqlar', 'Достижения', 'Achievements')], ['/forum', tr('Forum', 'Форум', 'Forum')], ['/about', t('about')]].map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={clsx(
                    'rounded-full px-4 py-3 text-sm font-medium transition-all duration-200 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 motion-reduce:transform-none motion-reduce:transition-none dark:hover:bg-white/5',
                    isActive(href) ? 'border border-indigo-500/30 bg-gradient-to-r from-indigo-500/20 to-blue-500/20 text-slate-900 dark:text-white' : 'border border-transparent text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                  )}
                >
                  {label}
                </Link>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-4 px-1 dark:border-white/10">
              {currentUser ? <div className="grid gap-2">
                <Link href="/profile" onClick={() => setMobileOpen(false)} className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900 dark:border-white/10 dark:text-white">{currentUser.name} · {t('profile')}</Link>
                <Link href="/study-plan" onClick={() => setMobileOpen(false)} className="rounded-lg px-4 py-2 text-sm text-slate-700 dark:text-slate-300">{tr('Haftalik reja', 'План на неделю', 'Weekly plan')}</Link>
                <Link href="/portfolio" onClick={() => setMobileOpen(false)} className="rounded-lg px-4 py-2 text-sm text-slate-700 dark:text-slate-300">{tr('Mening portfolioim', 'Моё портфолио', 'My portfolio')}</Link>
                {(currentUser.role === 'admin' || currentUser.role === 'creator') && <Link href="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg px-4 py-2 text-sm text-slate-700 dark:text-slate-300">{t('adminPanel')}</Link>}
                {logoutError && <p role="alert" className="px-4 py-2 text-xs text-rose-300">{logoutError}</p>}
                <button onClick={() => void handleLogout()} className="rounded-lg px-4 py-2 text-left text-sm text-red-300">{t('signOut')}</button>
              </div> : <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
                <Link href="/auth/login" onClick={() => setMobileOpen(false)} className="flex items-center justify-center rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:text-slate-900 transition-colors dark:border-white/10 dark:text-slate-300 dark:hover:border-white/30 dark:hover:text-white">{t('login')}</Link>
                <Link href="/auth/register" onClick={() => setMobileOpen(false)} className="flex items-center justify-center rounded-lg border border-indigo-400/20 bg-gradient-to-r from-indigo-600 to-blue-500 py-2.5 text-xs font-semibold text-white shadow-[0_0_24px_rgba(99,102,241,0.38)]">{tr('Boshlash', 'Начать', 'Get started')}</Link>
              </div>}
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </nav>
  );
}
