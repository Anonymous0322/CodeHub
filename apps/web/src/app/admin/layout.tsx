'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import clsx from 'clsx';
import { useI18n, Language } from '@/components/providers';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import {
  IconAnalytics,
  IconBell,
  IconCategories,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconCourses,
  IconDashboard,
  IconExternal,
  IconFlag,
  IconImportExport,
  IconLessons,
  IconLogout,
  IconMenu,
  IconMessage,
  IconMoon,
  IconSettings,
  IconSparkles,
  IconSun,
  IconTests,
  IconTranslations,
  IconUsers,
} from '@/lib/admin/icons';

type AdminTheme = 'dark' | 'light';

interface NavGroup {
  title: string;
  items: {
    label: string;
    href: string;
    icon: (props: React.SVGProps<SVGSVGElement>) => ReactNode;
    badge?: string;
  }[];
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, initialized, logout } = useAuthStore();
  const { tr, language, setLanguage } = useI18n();
  const { initialize: initCourses } = useCourseStore();
  const courseSyncError = useCourseStore(state => state.syncError);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [adminTheme, setAdminTheme] = useState<AdminTheme>('dark');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedTheme = window.localStorage.getItem('codehub-admin-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') setAdminTheme(savedTheme);
    const savedCollapsed = window.localStorage.getItem('codehub-admin-sidebar-collapsed');
    if (savedCollapsed === 'true') setCollapsed(true);
  }, []);

  const toggleAdminTheme = () => {
    setAdminTheme(current => {
      const next: AdminTheme = current === 'dark' ? 'light' : 'dark';
      window.localStorage.setItem('codehub-admin-theme', next);
      return next;
    });
  };

  const toggleCollapsed = () => {
    setCollapsed(current => {
      const next = !current;
      window.localStorage.setItem('codehub-admin-sidebar-collapsed', String(next));
      return next;
    });
  };

  useEffect(() => {
    if (initialized && currentUser) void initCourses();
  }, [initialized, currentUser, initCourses]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleClose = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', handleClose);
    return () => document.removeEventListener('keydown', handleClose);
  }, [sidebarOpen]);

  if (!initialized) {
    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center text-slate-400">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">{tr('Tizim yuklanmoqda...', 'Система загружается...', 'Loading system...')}</span>
        </div>
      </div>
    );
  }

  // 1. Unauthenticated guard
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0a0f24] border border-white/10 rounded-2xl p-8 shadow-2xl backdrop-blur-xl text-center">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-300">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">{tr('Admin panelga kiriş', 'Вход в панель администратора', 'Admin panel access')}</h2>
          <p className="text-sm text-slate-400 mb-6">
            {tr('Admin panelni boşqariş uçun avval Administrator yoki Creator hisobiga kiring.', 'Чтобы управлять панелью, войдите с учётной записью администратора или создателя.', 'Sign in with an administrator or creator account to manage the admin panel.')}
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/auth/login"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple text-white text-xs font-bold shadow-lg shadow-neon-blue/20 text-center"
            >
              {tr('Kiriş', 'Войти', 'Sign in')}
            </Link>
            <Link
              href="/"
              className="w-full py-2.5 rounded-xl border border-white/10 hover:border-white/20 text-slate-300 text-xs font-medium text-center"
            >
              {tr('Boş sahifa', 'Главная', 'Home')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. Role authorization guard (403)
  if (currentUser.role === 'user') {
    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0a0f24] border border-red-500/20 rounded-2xl p-8 shadow-2xl backdrop-blur-xl text-center">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
          </div>
          <span className="inline-block px-3 py-1 rounded-full bg-red-500/10 text-red-400 text-xs font-mono font-semibold mb-3">
            {tr('403 — RUXSAT YÖQ', '403 — ДОСТУП ЗАПРЕЩЁН', '403 — ACCESS DENIED')}
          </span>
          <h2 className="text-2xl font-bold text-white mb-2">{tr('Kiriş çeklangan!', 'Доступ ограничен!', 'Access restricted!')}</h2>
          <p className="text-sm text-slate-400 mb-4">
            {tr('Hisobingiz:', 'Ваша учётная запись:', 'Your account:')} <strong className="text-white">{currentUser.name}</strong> ({currentUser.email}).
            {tr(' Sizda oddiy foydalanuvçi roli bölgani uçun admin paneliga kiriş taqiqlangan.', ' Доступ к панели запрещён, поскольку у вас роль пользователя.', ' Admin panel access is denied because your role is User.')}
          </p>
          <p className="text-xs text-slate-400 mb-6">
            {tr('Admin panel faqat', 'Панель доступна только ролям', 'The admin panel is available only to')} <strong className="text-purple-300">Creator</strong> {tr('va', 'и', 'and')} <strong className="text-blue-300">Admin</strong>.
          </p>
          <div className="flex gap-3">
            <Link
              href="/"
              className="flex-1 py-2.5 rounded-xl bg-neon-blue/20 hover:bg-neon-blue/30 text-neon-cyan text-xs font-bold border border-neon-cyan/30 text-center"
            >
              {tr('Boş sahifaga qaytiş', 'Вернуться на главную', 'Back to home')}
            </Link>
            <button
              onClick={() => void logout()}
              className="flex-1 py-2.5 rounded-xl border border-white/10 hover:border-white/20 text-slate-300 text-xs font-medium"
            >
              {tr('Çiqiş', 'Выйти', 'Sign out')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isCreator = currentUser.role === 'creator';

  const navGroups: NavGroup[] = [
    {
      title: tr('Asosiy', 'Основное', 'Overview'),
      items: [
        { label: tr('Dashboard', 'Дашборд', 'Dashboard'), href: '/admin', icon: IconDashboard },
        { label: tr('Analitika', 'Аналитика', 'Analytics'), href: '/admin/analytics', icon: IconAnalytics },
      ],
    },
    {
      title: tr('Kontent', 'Контент', 'Content'),
      items: [
        { label: tr('Kurslar', 'Курсы', 'Courses'), href: '/admin/courses', icon: IconCourses },
        { label: tr('Darslar', 'Уроки', 'Lessons'), href: '/admin/lessons', icon: IconLessons },
        { label: tr('Testlar', 'Тесты', 'Tests'), href: '/admin/tests', icon: IconTests },
        { label: tr('Kategoriyalar', 'Категории', 'Categories'), href: '/admin/categories', icon: IconCategories },
      ],
    },
    {
      title: tr('AI & Avtomatlashtirish', 'AI и инструменты', 'AI & Tools'),
      items: [
        { label: tr('AI Generator', 'AI Генератор', 'AI Generator'), href: '/admin/ai-generator', icon: IconSparkles, badge: 'AI' },
        { label: tr('Tarjimalar', 'Переводы', 'Translations'), href: '/admin/translations', icon: IconTranslations },
        { label: tr('JSON Import/Export', 'JSON Импорт/Экспорт', 'JSON Import/Export'), href: '/admin/import-export', icon: IconImportExport },
      ],
    },
    {
      title: tr('Boshqaruv', 'Управление', 'Management'),
      items: [
        { label: tr('Foydalanuvçilar', 'Пользователи', 'Users'), href: '/admin/users', icon: IconUsers },
        { label: tr('Bildirishnomalar', 'Уведомления', 'Notifications'), href: '/admin/notifications', icon: IconBell },
        { label: tr('Fikrlar', 'Отзывы', 'Feedback'), href: '/admin/feedback', icon: IconMessage },
        { label: tr('Shikoyatlar', 'Жалобы', 'Reports'), href: '/admin/reports', icon: IconFlag },
        { label: tr('Sozlamalar', 'Настройки', 'Settings'), href: '/admin/settings', icon: IconSettings },
      ],
    },
  ];

  const flatItems = navGroups.flatMap(g => g.items);
  const activeItem = flatItems.find(item => item.href === pathname) || flatItems[0];

  return (
    <div className={clsx('admin-shell min-h-screen flex bg-[#060913] text-slate-100', adminTheme === 'light' && 'admin-light')}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label={tr('Menyuni yopiş', 'Закрыть меню', 'Close menu')}
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        aria-label={tr('Admin menyusi', 'Меню администратора', 'Admin menu')}
        className={clsx(
          'admin-sidebar fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/10 bg-[#080d1f] transition-all duration-200 md:sticky md:top-0 md:h-screen md:shrink-0 md:translate-x-0',
          collapsed ? 'md:w-[76px] w-[min(18rem,calc(100vw-2.5rem))]' : 'w-[min(18rem,calc(100vw-2.5rem))] md:w-[260px]',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        )}
      >
        {/* Brand header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
          <Link href="/" className={clsx('flex items-center gap-2.5 min-w-0', collapsed && 'md:justify-center md:w-full')}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-neon-cyan/40 bg-gradient-to-br from-neon-blue/25 to-neon-purple/25 font-mono text-xs font-bold text-neon-cyan shadow-[0_0_18px_rgba(25,212,255,0.16)]">
              &lt;/&gt;
            </div>
            <div className={clsx('min-w-0', collapsed && 'md:hidden')}>
              <span className="font-[Space_Grotesk] text-base font-bold tracking-tight text-white block leading-none">
                CodeHub
              </span>
              <span className="text-[10px] text-neon-cyan font-mono leading-tight tracking-widest uppercase block mt-0.5">
                Admin Suite
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
            aria-label={tr('Yopiş', 'Закрыть', 'Close')}
          >
            <IconClose width={18} height={18} />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label={tr('Admin bölimlari', 'Разделы администратора', 'Admin sections')}
          className="flex-1 overflow-y-auto px-3 py-4 space-y-5 [scrollbar-width:thin]"
        >
          {navGroups.map(group => (
            <div key={group.title} className="space-y-1">
              <p
                className={clsx(
                  'px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500',
                  collapsed && 'md:sr-only',
                )}
              >
                {group.title}
              </p>
              {group.items.map(item => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={clsx(
                      'group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 border border-transparent',
                      collapsed && 'md:justify-center md:px-0',
                      active
                        ? 'admin-nav-active bg-gradient-to-r from-neon-blue/20 to-neon-cyan/10 text-white border-neon-cyan/30 shadow-[0_0_16px_rgba(25,212,255,0.1)]'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.05]',
                    )}
                  >
                    <Icon className={clsx('shrink-0', active ? 'text-neon-cyan' : 'text-slate-400 group-hover:text-white')} width={17} height={17} />
                    <span className={clsx('truncate flex-1', collapsed && 'md:hidden')}>{item.label}</span>
                    {item.badge && (
                      <span
                        className={clsx(
                          'rounded-md bg-violet-500/20 border border-violet-400/30 px-1.5 py-0.5 text-[9px] font-mono font-bold text-violet-300',
                          collapsed && 'md:hidden',
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="shrink-0 border-t border-white/10 p-3 space-y-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden md:flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 py-1.5 px-2 text-xs text-slate-400 hover:text-white hover:bg-white/[0.04] transition-colors"
            aria-label={collapsed ? tr('Menyuni kengaytirish', 'Развернуть меню', 'Expand sidebar') : tr('Menyuni yig‘ish', 'Свернуть меню', 'Collapse sidebar')}
          >
            {collapsed ? <IconChevronRight width={15} height={15} /> : <><IconChevronLeft width={15} height={15} /><span>{tr('Yig‘ish', 'Свернуть', 'Collapse')}</span></>}
          </button>

          <Link
            href="/"
            className={clsx(
              'flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg border border-white/10 hover:border-white/20 text-xs text-slate-300 hover:text-white transition-colors',
              collapsed && 'md:px-0',
            )}
            title={tr('Saytga qaytiş', 'На сайт', 'Back to site')}
          >
            <IconExternal width={14} height={14} />
            <span className={clsx(collapsed && 'md:hidden')}>{tr('Saytga qaytiş', 'На сайт', 'View site')}</span>
          </Link>

          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/auth/login');
            }}
            className={clsx(
              'flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-300 border border-red-500/20 transition-colors',
              collapsed && 'md:px-0',
            )}
            title={tr('Çiqiş', 'Выйти', 'Sign out')}
          >
            <IconLogout width={14} height={14} />
            <span className={clsx(collapsed && 'md:hidden')}>{tr('Çiqiş', 'Выйти', 'Sign out')}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="admin-topbar sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#080d1f]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label={tr('Admin menyusini oçiş', 'Открыть меню администратора', 'Open admin menu')}
              aria-expanded={sidebarOpen}
              aria-controls="admin-sidebar"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white"
            >
              <IconMenu width={18} height={18} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="hidden sm:inline font-mono">Admin</span>
                <span className="hidden sm:inline text-slate-600">/</span>
                <span className="truncate font-semibold text-white">{activeItem?.label}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Language Switcher */}
            <div
              className="hidden sm:flex items-center rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-[11px] font-mono"
              role="group"
              aria-label={tr('Til', 'Язык', 'Language')}
            >
              {(['uz', 'ru', 'en'] as Language[]).map(lang => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={clsx(
                    'rounded-md px-2 py-1 font-semibold uppercase transition-colors',
                    language === lang
                      ? 'bg-neon-blue/25 text-neon-cyan'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  {lang}
                </button>
              ))}
            </div>

            {/* Mobile Language select */}
            <select
              aria-label={tr('Til', 'Язык', 'Language')}
              value={language}
              onChange={e => setLanguage(e.target.value as Language)}
              className="sm:hidden rounded-lg border border-white/10 bg-[#0a0f24] px-2 py-1.5 text-[11px] font-mono uppercase text-white"
            >
              <option value="uz">UZ</option>
              <option value="ru">RU</option>
              <option value="en">EN</option>
            </select>

            {/* Dark/Light Theme Toggle */}
            <button
              type="button"
              onClick={toggleAdminTheme}
              title={adminTheme === 'dark' ? tr('Yoruğ rejim', 'Светлая тема', 'Switch to light mode') : tr('Qorong‘i rejim', 'Тёмная тема', 'Switch to dark mode')}
              aria-label={adminTheme === 'dark' ? tr('Yoruğ rejim', 'Светлая тема', 'Switch to light mode') : tr('Qorong‘i rejim', 'Тёмная тема', 'Switch to dark mode')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white hover:border-white/20 transition-colors"
            >
              {adminTheme === 'dark' ? <IconSun width={16} height={16} /> : <IconMoon width={16} height={16} />}
            </button>

            {/* Quick AI link */}
            <Link
              href="/admin/ai-generator"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 transition-colors"
            >
              <IconSparkles width={14} height={14} />
              <span>{tr('AI Generator', 'AI Генератор', 'AI Generator')}</span>
            </Link>

            {/* User badge */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-white/10">
              <div
                className={clsx(
                  'h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold uppercase text-white shadow-sm',
                  isCreator
                    ? 'bg-gradient-to-br from-amber-400 to-purple-600'
                    : 'bg-gradient-to-br from-blue-500 to-cyan-500',
                )}
              >
                {currentUser.name.slice(0, 2)}
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-xs font-semibold text-white max-w-[120px] truncate">{currentUser.name}</p>
                <span className={clsx('text-[9px] font-mono uppercase tracking-wider font-bold', isCreator ? 'text-purple-300' : 'text-blue-300')}>
                  {isCreator ? 'CREATOR' : 'ADMIN'}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="admin-main min-w-0 flex-1 overflow-x-hidden bg-[#060913] p-4 sm:p-6 lg:p-8">
          {courseSyncError && (
            <div role="alert" className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              {courseSyncError}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
