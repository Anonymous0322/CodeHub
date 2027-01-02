'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import clsx from 'clsx';
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Flag,
  Languages,
  LayoutDashboard,
  Layers3,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useI18n, Language } from '@/components/ui/providers';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { isSeasonMode, SEASON_MODE_EVENT, SEASON_MODE_STORAGE_KEY } from '@/components/effects/seasonSettings';
import type { SeasonMode } from '@/components/effects/SeasonEffect';

interface NavGroup {
  title: string;
  items: {
    label: string;
    href: string;
    icon: LucideIcon;
    badge?: string;
  }[];
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, initialized, logout } = useAuthStore();
  const { tr, language, setLanguage, theme, toggleTheme } = useI18n();
  const { initialize: initCourses } = useCourseStore();
  const courseSyncError = useCourseStore(state => state.syncError);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [season, setSeason] = useState<SeasonMode>('winter');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedCollapsed = window.localStorage.getItem('codehub-admin-sidebar-collapsed');
    if (savedCollapsed === 'true') setCollapsed(true);
  }, []);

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

  useEffect(() => {
    try {
      const savedSeason = window.localStorage.getItem(SEASON_MODE_STORAGE_KEY);
      if (isSeasonMode(savedSeason)) setSeason(savedSeason);
    } catch {
      // The default season remains available when browser storage is unavailable.
    }

    const handleSeasonChange = (event: Event) => {
      const mode = (event as CustomEvent<unknown>).detail;
      if (isSeasonMode(mode)) setSeason(mode);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SEASON_MODE_STORAGE_KEY && isSeasonMode(event.newValue)) {
        setSeason(event.newValue);
      }
    };
    window.addEventListener(SEASON_MODE_EVENT, handleSeasonChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SEASON_MODE_EVENT, handleSeasonChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
      }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('keydown', handleSearchShortcut);
    return () => document.removeEventListener('keydown', handleSearchShortcut);
  }, []);

  useEffect(() => {
    setSearchOpen(false);
    setSearchQuery('');
    setSidebarOpen(false);
  }, [pathname]);

  if (!initialized) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center text-slate-600 dark:text-slate-400">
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
      <div className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/70">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-300">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-zinc-100 mb-2">{tr('Admin panelga kirish', 'Вход в панель администратора', 'Admin panel access')}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            {tr('Admin panelni boshqarish uchun avval Administrator yoki Creator hisobiga kiring.', 'Чтобы управлять панелью, войдите с учётной записью администратора или создателя.', 'Sign in with an administrator or creator account to manage the admin panel.')}
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/auth/login"
              className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-blue-500 py-3 text-center text-xs font-bold text-white shadow-lg shadow-indigo-500/20"
            >
              {tr('Kirish', 'Войти', 'Sign in')}
            </Link>
            <Link
              href="/"
              className="w-full py-2.5 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 dark:border-white/10 dark:hover:border-white/20 dark:text-slate-300 text-xs font-medium text-center"
            >
              {tr('Bosh sahifa', 'Главная', 'Home')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. Role authorization guard (403)
  if (currentUser.role === 'user') {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-red-500/20 bg-white p-8 text-center shadow-2xl backdrop-blur-xl dark:bg-zinc-900/70">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
          </div>
          <span className="inline-block px-3 py-1 rounded-full bg-red-500/10 text-red-400 text-xs font-mono font-semibold mb-3">
            {tr('403 — RUXSAT YO‘Q', '403 — ДОСТУП ЗАПРЕЩЁН', '403 — ACCESS DENIED')}
          </span>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-zinc-100 mb-2">{tr('Kirish cheklangan!', 'Доступ ограничен!', 'Access restricted!')}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            {tr('Hisobingiz:', 'Ваша учётная запись:', 'Your account:')} <strong className="text-slate-900 dark:text-white">{currentUser.name}</strong> ({currentUser.email}).
            {tr(' Sizda oddiy foydalanuvchi roli bo‘lgani uchun admin paneliga kirish taqiqlangan.', ' Доступ к панели запрещён, поскольку у вас роль пользователя.', ' Admin panel access is denied because your role is User.')}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-6">
            {tr('Admin panel faqat', 'Панель доступна только ролям', 'The admin panel is available only to')} <strong className="text-purple-300">Creator</strong> {tr('va', 'и', 'and')} <strong className="text-blue-300">Admin</strong>.
          </p>
          <div className="flex gap-3">
            <Link
              href="/"
              className="flex-1 py-2.5 rounded-xl bg-neon-blue/20 hover:bg-neon-blue/30 text-neon-cyan text-xs font-bold border border-neon-cyan/30 text-center"
            >
              {tr('Bosh sahifaga qaytish', 'Вернуться на главную', 'Back to home')}
            </Link>
            <button
              onClick={() => void logout()}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 dark:border-white/10 dark:hover:border-white/20 dark:text-slate-300 text-xs font-medium"
            >
              {tr('Chiqish', 'Выйти', 'Sign out')}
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
        { label: tr('Dashboard', 'Дашборд', 'Dashboard'), href: '/admin', icon: LayoutDashboard },
        { label: tr('Analitika', 'Аналитика', 'Analytics'), href: '/admin/analytics', icon: ChartNoAxesCombined },
      ],
    },
    {
      title: tr('Kontent', 'Контент', 'Content'),
      items: [
        { label: tr('Kurslar', 'Курсы', 'Courses'), href: '/admin/courses', icon: BookOpen },
        { label: tr('Darslar', 'Уроки', 'Lessons'), href: '/admin/lessons', icon: FileText },
        { label: tr('Testlar', 'Тесты', 'Tests'), href: '/admin/tests', icon: ClipboardCheck },
        { label: tr('Yo‘nalishlar', 'Направления', 'Learning tracks'), href: '/admin/categories', icon: Layers3 },
      ],
    },
    {
      title: tr('AI & Avtomatlashtirish', 'AI и инструменты', 'AI & Tools'),
      items: [
        { label: tr('AI Generator', 'AI Генератор', 'AI Generator'), href: '/admin/ai-generator', icon: Sparkles, badge: 'AI' },
        { label: tr('Tarjimalar', 'Переводы', 'Translations'), href: '/admin/translations', icon: Languages },
        { label: tr('JSON Import/Export', 'JSON Импорт/Экспорт', 'JSON Import/Export'), href: '/admin/import-export', icon: ArrowLeftRight },
      ],
    },
    {
      title: tr('Boshqaruv', 'Управление', 'Management'),
      items: [
        { label: tr('Foydalanuvchilar', 'Пользователи', 'Users'), href: '/admin/users', icon: Users },
        { label: tr('Bildirishnomalar', 'Уведомления', 'Notifications'), href: '/admin/notifications', icon: Bell },
        { label: tr('Fikrlar', 'Отзывы', 'Feedback'), href: '/admin/feedback', icon: MessageSquare },
        { label: tr('Shikoyatlar', 'Жалобы', 'Reports'), href: '/admin/reports', icon: Flag },
        { label: tr('Sozlamalar', 'Настройки', 'Settings'), href: '/admin/settings', icon: Settings },
      ],
    },
  ];

  const flatItems = navGroups.flatMap(g => g.items);
  const activeItem = flatItems.find(item => (
    pathname === item.href || (item.href !== '/admin' && pathname.startsWith(`${item.href}/`))
  )) || flatItems[0];
  const pathSegments = pathname.split('/').filter(Boolean).slice(1);
  const breadcrumbs = pathSegments.map((segment, index) => {
    const href = `/admin/${pathSegments.slice(0, index + 1).join('/')}`;
    const item = flatItems.find(navItem => navItem.href === href);
    const label = item?.label ?? segment.replace(/-/g, ' ').replace(/\b\w/g, character => character.toUpperCase());
    return { href, label };
  });
  const searchResults = searchQuery.trim()
    ? flatItems.filter(item => item.label.toLocaleLowerCase().includes(searchQuery.trim().toLocaleLowerCase()))
    : flatItems.slice(0, 5);
  const seasonLabels: Record<SeasonMode, string> = {
    winter: tr('Qish', 'Зима', 'Winter'),
    spring: tr('Bahor', 'Весна', 'Spring'),
    summer: tr('Yoz', 'Лето', 'Summer'),
    autumn: tr('Kuz', 'Осень', 'Autumn'),
    off: tr('O‘chiq', 'Выключено', 'Off'),
  };

  return (
    <div className="admin-shell flex min-h-screen bg-bg-primary text-slate-900 dark:text-zinc-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label={tr('Menyuni yopish', 'Закрыть меню', 'Close menu')}
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        aria-label={tr('Admin menyusi', 'Меню администратора', 'Admin menu')}
        className={clsx(
          'admin-sidebar fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white transition-all duration-200 md:h-screen md:translate-x-0 dark:border-white/10 dark:bg-[#09090B]',
          collapsed ? 'md:w-[76px] w-[min(18rem,calc(100vw-2.5rem))]' : 'w-[min(18rem,calc(100vw-2.5rem))] md:w-64',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        )}
      >
        {/* Brand header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-white/10">
          <Link href="/" className={clsx('flex items-center gap-2.5 min-w-0', collapsed && 'md:justify-center md:w-full')}>
            <img src="/favicon-96x96.png" alt="" className="h-9 w-9 shrink-0 rounded-xl object-contain" />
            <div className={clsx('min-w-0', collapsed && 'md:hidden')}>
              <span className="font-[Space_Grotesk] text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100 block leading-none">
                CodeHub
              </span>
              <span className="text-[10px] text-indigo-300 font-mono leading-tight tracking-widest uppercase block mt-0.5">
                Admin Suite
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            aria-label={tr('Yopish', 'Закрыть', 'Close')}
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label={tr('Admin bo‘limlari', 'Разделы администратора', 'Admin sections')}
          className="flex-1 overflow-y-auto px-3 py-4 space-y-5 [scrollbar-width:thin]"
        >
          {navGroups.map(group => (
            <div key={group.title} className="space-y-1">
              <p
                className={clsx(
                  'px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-zinc-400',
                  collapsed && 'md:sr-only',
                )}
              >
                {group.title}
              </p>
              {group.items.map(item => {
                const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(`${item.href}/`));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={clsx(
                      'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-150 border border-transparent',
                      collapsed && 'md:justify-center md:px-0',
                      active
                        ? 'admin-nav-active bg-indigo-500/10 text-white border-indigo-400/20 shadow-[inset_0_0_24px_rgba(99,102,241,0.08)]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.05]',
                    )}
                  >
                    {active && <span className="absolute -left-px top-2 bottom-2 w-0.5 rounded-full bg-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.9)]" />}
                    <Icon className={clsx('shrink-0', active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 group-hover:text-slate-700 dark:text-zinc-500 dark:group-hover:text-zinc-200')} size={17} strokeWidth={1.8} />
                    <span className={clsx('truncate flex-1', collapsed && 'md:hidden')}>{item.label}</span>
                    {item.badge && (
                      <span
                        className={clsx(
                          'rounded-md bg-indigo-500/15 border border-indigo-400/20 px-1.5 py-0.5 text-[9px] font-mono font-bold text-indigo-300',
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
        <div className="shrink-0 border-t border-slate-200 p-3 space-y-2 dark:border-white/10">
          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden md:flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 px-2 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors dark:border-white/10 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.04]"
            aria-label={collapsed ? tr('Menyuni kengaytirish', 'Развернуть меню', 'Expand sidebar') : tr('Menyuni yig‘ish', 'Свернуть меню', 'Collapse sidebar')}
          >
            {collapsed ? <ChevronRight size={15} /> : <><ChevronLeft size={15} /><span>{tr('Yig‘ish', 'Свернуть', 'Collapse')}</span></>}
          </button>

          <Link
            href="/"
            className={clsx(
              'flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg border border-slate-200 hover:border-slate-300 text-xs text-slate-700 hover:text-slate-900 transition-colors dark:border-white/10 dark:hover:border-white/20 dark:text-zinc-300 dark:hover:text-white',
              collapsed && 'md:px-0',
            )}
            title={tr('Saytga qaytish', 'На сайт', 'Back to site')}
          >
            <ExternalLink size={14} />
            <span className={clsx(collapsed && 'md:hidden')}>{tr('Saytga qaytish', 'На сайт', 'View site')}</span>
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
            title={tr('Chiqish', 'Выйти', 'Sign out')}
          >
            <LogOut size={14} />
            <span className={clsx(collapsed && 'md:hidden')}>{tr('Chiqish', 'Выйти', 'Sign out')}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className={clsx('flex min-w-0 flex-1 flex-col', collapsed ? 'md:ml-[76px]' : 'md:ml-64')}>
        {/* Workspace Topbar */}
        <header className="admin-topbar sticky top-0 z-30 flex h-14 shrink-0 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl sm:px-6 dark:border-white/10 dark:bg-[#09090B]/90">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label={tr('Admin menyusini ochish', 'Открыть меню администратора', 'Open admin menu')}
              aria-expanded={sidebarOpen}
              aria-controls="admin-sidebar"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 bg-slate-100 p-2 text-slate-700 hover:text-slate-900 md:hidden dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
            >
              <Menu size={18} />
            </button>
            <nav aria-label={tr('Sahifa yo‘li', 'Навигация', 'Breadcrumbs')} className="flex min-w-0 items-center gap-2 text-xs">
              <span className="hidden text-slate-500 dark:text-zinc-400 sm:inline">Workspace</span>
              {breadcrumbs.length ? breadcrumbs.map((crumb, index) => (
                <span key={crumb.href} className="flex min-w-0 items-center gap-2">
                  <span className="text-slate-400 dark:text-zinc-700">/</span>
                  {index === breadcrumbs.length - 1 ? (
                    <span className="truncate font-medium text-slate-900 dark:text-zinc-100">{crumb.label}</span>
                  ) : (
                    <Link href={crumb.href} className="truncate text-slate-500 transition hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200">
                      {crumb.label}
                    </Link>
                  )}
                </span>
              )) : (
                <>
                  <span className="hidden text-slate-400 dark:text-zinc-700 sm:inline">/</span>
                  <span className="truncate font-medium text-slate-900 dark:text-zinc-100">{activeItem?.label}</span>
                </>
              )}
            </nav>
          </div>

          <div className="relative mx-auto w-full min-w-0 max-w-[440px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-zinc-500" size={16} />
            <input
              ref={searchInputRef}
              type="search"
              role="combobox"
              aria-label={tr('Admin bo‘limlarini qidirish', 'Поиск по панели', 'Search admin sections')}
              aria-expanded={searchOpen}
              aria-controls="admin-search-results"
              aria-autocomplete="list"
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={event => {
                if (event.key === 'Enter' && searchResults[0]) {
                  event.preventDefault();
                  setSearchOpen(false);
                  setSearchQuery('');
                  router.push(searchResults[0].href);
                }
              }}
              placeholder={tr('Bo‘limlarni qidirish...', 'Поиск по панели...', 'Search anything...')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-16 text-xs text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-500/10 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
              Ctrl+K
            </kbd>
            {searchOpen && (
              <div
                id="admin-search-results"
                role="listbox"
                className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl shadow-black/10 dark:border-white/10 dark:bg-[#111113] dark:shadow-black/50"
              >
                <p className="px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  {searchQuery ? tr('Natijalar', 'Результаты', 'Results') : tr('Tezkor bo‘limlar', 'Быстрый доступ', 'Quick access')}
                </p>
                {searchResults.length ? searchResults.map(item => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="option"
                      aria-selected={item.href === pathname}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-slate-700 transition hover:bg-indigo-50 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-indigo-500/10 dark:hover:text-white"
                    >
                      <Icon size={15} className="text-slate-500 dark:text-zinc-500" />
                      <span className="flex-1">{item.label}</span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">{item.href}</span>
                    </Link>
                  );
                }) : (
                  <p className="px-2.5 py-3 text-xs text-slate-600 dark:text-zinc-400">
                    {tr('Hech narsa tapilmadi', 'Ничего не найдено', 'No sections found')}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/admin/settings"
              title={tr('Mavsum sozlamalari', 'Сезонные настройки', 'Season settings')}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600 transition hover:border-indigo-400/30 hover:text-slate-900 sm:flex dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              <Sparkles size={14} className="text-indigo-300" />
              <span>{seasonLabels[season]}</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? tr('Qorong‘i mavzuga o‘tish', 'Включить тёмную тему', 'Switch to dark theme') : tr('Yorug‘ mavzuga o‘tish', 'Включить светлую тему', 'Switch to light theme')}
              title={theme === 'light' ? tr('Qorong‘i mavzu', 'Тёмная тема', 'Dark theme') : tr('Yorug‘ mavzu', 'Светлая тема', 'Light theme')}
              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:border-indigo-400/30 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-white"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <div
              className="hidden items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[10px] font-mono sm:flex dark:border-white/10 dark:bg-white/[0.03]"
              role="group"
              aria-label={tr('Til', 'Язык', 'Language')}
            >
              {(['uz', 'ru', 'en'] as Language[]).map(lang => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={clsx(
                    'rounded-md px-1.5 py-1 font-semibold uppercase transition-colors',
                    language === lang ? 'bg-indigo-100 text-indigo-900 dark:bg-white/10 dark:text-white' : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200',
                  )}
                >
                  {lang}
                </button>
              ))}
            </div>

            <select
              aria-label={tr('Til', 'Язык', 'Language')}
              value={language}
              onChange={event => setLanguage(event.target.value as Language)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-[10px] font-mono uppercase text-slate-900 sm:hidden dark:border-white/10 dark:bg-[#111113] dark:text-white"
            >
              <option value="uz">UZ</option>
              <option value="ru">RU</option>
              <option value="en">EN</option>
            </select>

            <div className="flex items-center gap-2 border-l border-slate-200 pl-2 dark:border-white/10">
              <div
                className={clsx(
                  'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold uppercase text-white',
                  isCreator ? 'bg-gradient-to-br from-indigo-500 to-blue-500' : 'bg-gradient-to-br from-blue-500 to-cyan-500',
                )}
              >
                {currentUser.avatar && failedAvatarUrl !== currentUser.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                    onError={() => setFailedAvatarUrl(currentUser.avatar ?? null)}
                  />
                ) : currentUser.name.slice(0, 2)}
              </div>
              <div className="hidden leading-tight lg:block">
                <p className="max-w-[120px] truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">{currentUser.name}</p>
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  {isCreator ? 'CREATOR' : 'ADMIN'}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="admin-main min-w-0 flex-1 overflow-x-hidden bg-bg-primary p-4 sm:p-6 lg:p-8">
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
