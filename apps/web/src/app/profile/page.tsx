'use client';

import Link from 'next/link';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';
import { useI18n } from '@/components/ui/providers';
import { toModernUzbek } from '@/lib/utils';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function ProfilePage() {
  const { t, tr, language, formatText } = useI18n();
  const user = useAuthStore(state => state.currentUser);
  const updateAvatar = useAuthStore(state => state.updateAvatar);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarNotice, setAvatarNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const initialized = useAuthStore(state => state.initialized);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);
  const completedLessonIds = useLearningProgressStore(state => state.completedLessonIds);
  const activeDays = useLearningProgressStore(state => state.activeDays);
  const progressUserId = useLearningProgressStore(state => state.userId);
  const quizResults = useLearningProgressStore(state => state.quizResults);
  const loadQuizResults = useLearningProgressStore(state => state.loadQuizResults);
  const progressLoading = useLearningProgressStore(state => state.loading);
  const [quizError, setQuizError] = useState('');
  const completedDays = useMemo(() => new Set(activeDays), [activeDays]);
  const dateLocale = language === 'uz' ? 'uz-UZ' : language === 'ru' ? 'ru-RU' : 'en-US';
  const formatLocalizedDate = (date: Date, options?: Intl.DateTimeFormatOptions) => {
    const formatted = date.toLocaleDateString(dateLocale, options);
    return language === 'uz' ? toModernUzbek(formatted) : formatted;
  };
  const totalLessons = courses.reduce((count, course) => count + (course.levels?.length || 0), 0);
  const completedCount = courses.reduce((count, course) => count + (course.levels || []).filter(level => completedLessonIds.includes(`${course.id}:${level.id}`)).length, 0);
  const inProgressCourses = courses.filter(course => {
    const count = (course.levels || []).filter(level => completedLessonIds.includes(`${course.id}:${level.id}`)).length;
    return count > 0 && count < (course.levels?.length || 0);
  }).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentWeekStart = new Date(today);
  currentWeekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const weeklyActivity = Array.from({ length: 12 }, (_, weekIndex) => {
    const monday = new Date(currentWeekStart);
    monday.setDate(currentWeekStart.getDate() - (11 - weekIndex) * 7);
    const days = Array.from({ length: 7 }, (_, dayIndex) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + dayIndex);
      const key = dateKey(date);
      return { key, date, active: completedDays.has(key), future: date > today };
    });
    return {
      key: dateKey(monday),
      monday,
      activeCount: days.filter(day => day.active).length,
      days,
    };
  });
  const activeDaysThisWeek = weeklyActivity[weeklyActivity.length - 1].activeCount;
  const currentWeekDays = weeklyActivity[weeklyActivity.length - 1].days;
  const streak = (() => {
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    if (!completedDays.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (completedDays.has(dateKey(cursor))) { count += 1; cursor.setDate(cursor.getDate() - 1); }
    return count;
  })();
  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
      setAvatarNotice({ text: tr('JPEG, PNG, WebP yoki AVIF rasm tanlang.', 'Выберите изображение JPEG, PNG, WebP или AVIF.', 'Choose a JPEG, PNG, WebP, or AVIF image.'), type: 'error' });
      return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setAvatarNotice({ text: tr('Rasm hajmi 5 MB dan oshmasligi kerak.', 'Размер изображения не должен превышать 5 МБ.', 'Image size must not exceed 5 MB.'), type: 'error' });
      return;
    }

    setAvatarUploading(true);
    setAvatarNotice(null);
    try {
      const result = await updateAvatar(file);
      setAvatarNotice({ text: result.success ? tr('Avatar muvaffaqiyatli yangilandi.', 'Аватар успешно обновлён.', 'Avatar updated successfully.') : result.message, type: result.success ? 'success' : 'error' });
    } catch (error) {
      console.error('Avatarni yangilashda xatolik.', error);
      setAvatarNotice({
        text: error instanceof Error ? error.message : tr('Avatarni yangilab bo‘lmadi.', 'Не удалось обновить аватар.', 'Could not update the avatar.'),
        type: 'error',
      });
    } finally {
      setAvatarUploading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (!user) return () => { cancelled = true; };
    loadQuizResults(user.id)
      .then(() => { if (!cancelled) setQuizError(''); })
      .catch(error => {
        console.error('Profil test natijalarini yuklab bo‘lmadi.', error);
        if (!cancelled) setQuizError(tr('Test natijalarini yuklab bo‘lmadi.', 'Не удалось загрузить результаты тестов.', 'Could not load quiz results.'));
      });
    return () => { cancelled = true; };
  }, [loadQuizResults, tr, user?.id]);

  if (!initialized && !user) return <main className="mx-auto max-w-5xl px-5 py-16 text-slate-600 dark:text-slate-400">{t('loadingProfile')}</main>;
  if (!user) return <main className="mx-auto max-w-4xl px-5 py-16"><div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none"><h1 className="text-2xl font-semibold text-slate-900 dark:text-zinc-100">{t('signInToViewProfile')}</h1><p className="mt-2 text-slate-600 dark:text-slate-400">{t('signInToViewProfile')}</p><Link href="/auth/login" className="mt-5 inline-flex rounded-lg bg-gradient-to-r from-[#3b82f6] to-[#8b5cf6] px-5 py-2.5 text-sm font-semibold text-white">{t('login')}</Link></div></main>;

  const since = new Date(user.createdAt);
  const dateLabel = Number.isNaN(since.getTime()) ? user.createdAt : formatLocalizedDate(since, { year: 'numeric', month: 'long', day: 'numeric' });
  const role = user.role === 'creator' ? t('creatorRole') : user.role === 'admin' ? t('adminPanel') : t('learnerRole');
  const currentQuizResults = progressUserId === user.id ? quizResults : {};
  const xp = completedCount * 20 + Object.values(currentQuizResults).reduce((sum, result) => sum + result.score, 0) * 10;
  const level = Math.floor(xp / 500) + 1;
  const levelProgress = xp % 500;
  const stats = [
    { label: tr('Yakunlangan darslar', 'Завершённые уроки', 'Completed lessons'), value: completedCount, note: `/${totalLessons} ${tr('dars', 'уроков', 'lessons')}`, progress: totalLessons ? Math.min(100, completedCount * 100 / totalLessons) : 0 },
    { label: tr('Faol yo‘nalishlar', 'Активные направления', 'Courses in progress'), value: inProgressCourses, note: tr('kurs', 'курс', 'courses'), progress: courses.length ? Math.min(100, inProgressCourses * 100 / courses.length) : 0 },
    { label: tr('Ketma-ket faol kunlar', 'Дней подряд', 'Current streak'), value: streak, note: tr('kun', 'дней', 'days'), progress: Math.min(100, streak * 100 / 7) },
    { label: tr('Jami kirilgan kunlar', 'Всего активных дней', 'Total active days'), value: activeDays.length, note: tr('kun', 'дней', 'days'), progress: Math.min(100, activeDays.length * 100 / 30) },
  ];

  return <main className="mx-auto max-w-7xl px-3 py-6 sm:px-6">
    <header className="mb-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300">{t('profileHeading')}</p>
      <h1 className="mt-1 font-[Space_Grotesk] text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-3xl">{tr('Shaxsiy boshqaruv paneli', 'Личная панель', 'Your learning dashboard')}</h1>
    </header>
    <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="space-y-3 lg:sticky lg:top-20">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60 dark:shadow-none">
          <div className="flex flex-col items-center text-center">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              aria-label={tr('Avatar rasmi', 'Изображение аватара', 'Avatar image')}
              onChange={event => void handleAvatarChange(event)}
            />
            <button
              type="button"
              disabled={avatarUploading}
              onClick={() => avatarInputRef.current?.click()}
              aria-label={tr('Avatarni almashtirish', 'Изменить аватар', 'Change avatar')}
              title={tr('Rasm tanlash', 'Выбрать изображение', 'Choose an image')}
              className="group relative h-20 w-20 overflow-hidden rounded-2xl border border-indigo-400/25 bg-indigo-500/20 font-[Space_Grotesk] text-3xl font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#09090b] disabled:cursor-wait"
            >
              {user.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" /> : <span>{user.name.trim().charAt(0).toUpperCase()}</span>}
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/65 text-[10px] font-semibold leading-none text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
                {avatarUploading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <>{tr('Rasm qo‘shish', 'Добавить фото', 'Add photo')}</>}
              </span>
            </button>
            <h2 className="mt-4 max-w-full truncate font-[Space_Grotesk] text-lg font-semibold text-slate-900 dark:text-zinc-100">{user.name}</h2>
            <p className="mt-1 max-w-full truncate text-xs text-slate-600 dark:text-zinc-400">{user.email}</p>
            <span className="mt-3 rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-[10px] capitalize text-slate-700 dark:border-white/10 dark:bg-black/20 dark:text-zinc-300">{role}</span>
            {avatarNotice && <p role="status" className={`mt-3 text-xs ${avatarNotice.type === 'success' ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>{avatarNotice.text}</p>}
          </div>
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-white/[0.07]">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-orange-300 bg-orange-50 px-2.5 py-1 text-[10px] font-medium text-orange-800 dark:border-orange-300/20 dark:bg-orange-300/[0.06] dark:text-orange-200">🔥 {streak} {tr('kunlik seriya', 'дней подряд', 'day streak')}</span>
              <span className="text-[10px] text-slate-600 dark:text-zinc-400">{xp} XP</span>
            </div>
            <div className="mt-4 flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-800 dark:text-zinc-200">{tr('Daraja', 'Уровень', 'Level')} {level}</span>
              <span className="text-slate-600 dark:text-zinc-400">{levelProgress} / 500 XP</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.07]">
              <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-400 transition-all duration-700" style={{ width: `${progressLoading ? 0 : levelProgress / 5}%` }} />
            </div>
          </div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100">{t('accountDetails')}</h3>
          <dl className="mt-3 space-y-3">
            <div><dt className="text-[10px] text-slate-600 dark:text-zinc-400">{t('joinedDate')}</dt><dd className="mt-0.5 text-xs text-slate-700 dark:text-zinc-300">{dateLabel}</dd></div>
            <div><dt className="text-[10px] text-slate-600 dark:text-zinc-400">{t('accountStatus')}</dt><dd className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-300">{t('activeStatus')}</dd></div>
          </dl>
          <div className="mt-4 border-t border-slate-200 pt-3 dark:border-white/[0.07]">
            <p className="text-[11px] font-medium text-rose-800 dark:text-rose-200">{tr('Hisobingizni o‘chirmoqchimisiz?', 'Хотите удалить аккаунт?', 'Want to delete your account?')}</p>
            <p className="mt-1 text-[10px] leading-4 text-slate-600 dark:text-zinc-400">{tr('So‘rovni yuborish va 30 kun ichida bekor qilish imkoniyati Sozlamalar’da mavjud.', 'Запрос на удаление и возможность отменить его в течение 30 дней доступны в настройках.', 'Request deletion or cancel it within 30 days in Settings.')}</p>
            <Link href="/settings#account-deletion" className="mt-3 inline-flex rounded-lg border border-rose-400 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition hover:border-rose-500 hover:bg-rose-100 dark:border-rose-300/20 dark:bg-rose-400/[0.06] dark:text-rose-200 dark:hover:border-rose-300/40 dark:hover:bg-rose-400/10">{tr('Hisobni o‘chirish', 'Удалить аккаунт', 'Delete account')}</Link>
          </div>
        </section>
      </aside>

      <div className="min-w-0 space-y-4">
        {quizError && <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-200">{quizError}</p>}
        <section>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">{tr('O‘quv ko‘rsatkichlari', 'Учебные показатели', 'Learning metrics')}</h2>
            <span className="text-[10px] text-slate-600 dark:text-zinc-400">{progressLoading ? tr('Yuklanmoqda…', 'Загрузка…', 'Loading…') : tr('Jonli yangilanish', 'Обновлено', 'Up to date')}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
            {stats.map(stat => <article key={stat.label} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-indigo-300 dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none dark:hover:border-indigo-500/30">
              <p className="min-h-8 text-[10px] leading-4 text-slate-600 dark:text-zinc-400">{stat.label}</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                <span className="font-[Space_Grotesk] text-2xl font-semibold text-slate-900 dark:text-zinc-100">{progressLoading ? '—' : <AnimatedNumber value={stat.value} locale={dateLocale} />}</span>
                <span className="text-[9px] text-slate-600 dark:text-zinc-400">{stat.note}</span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-400 transition-all duration-700" style={{ width: `${progressLoading ? 0 : stat.progress}%` }} /></div>
            </article>)}
          </div>
        </section>

        <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(220px,0.8fr)]">
          <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">{tr('Faollik xaritasi', 'Карта активности', 'Activity heatmap')}</h2>
                <p className="mt-1 text-[10px] text-slate-600 dark:text-zinc-400">{tr('Oxirgi 12 haftadagi o‘quv kunlari', 'Учебные дни за последние 12 недель', 'Study days over the last 12 weeks')}</p>
              </div>
              <span className="text-[10px] text-slate-600 dark:text-zinc-400">{activeDays.length} {tr('faol kun', 'активных дней', 'active days')}</span>
            </div>
            <div className="mt-5 overflow-x-auto pb-1">
              <div className="grid w-max grid-flow-col grid-rows-7 gap-1.5" aria-label={tr('Oxirgi 12 haftadagi faollik', 'Активность за последние 12 недель', 'Activity during the last 12 weeks')}>
                {weeklyActivity.flatMap(week => week.days.map(day => (
                  <span
                    key={day.key}
                    title={`${formatLocalizedDate(day.date, { month: 'short', day: 'numeric' })}${day.active ? ` · ${tr('faol', 'активность', 'active')}` : ''}`}
                    className={`h-3 w-3 rounded-[3px] ${day.future ? 'border border-slate-200 bg-transparent dark:border-white/[0.04]' : day.active ? 'bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.25)]' : 'bg-slate-200 dark:bg-white/[0.08]'}`}
                  />
                )))}
              </div>
              <div className="mt-2 flex w-max gap-1.5">
                {weeklyActivity.map(week => <span key={`week-${week.key}`} className="w-3 text-center text-[8px] text-slate-600 dark:text-zinc-400">{formatLocalizedDate(week.monday, { day: 'numeric' })}</span>)}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[9px] text-slate-600 dark:text-zinc-400">
              <span>{tr('Kam', 'Меньше', 'Less')}</span>
              <span className="h-2.5 w-2.5 rounded-[2px] bg-slate-200 dark:bg-white/[0.08]" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-indigo-400/50" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-indigo-400" />
              <span>{tr('Ko‘p', 'Больше', 'More')}</span>
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">{tr('Haftalik belgilanganlar', 'План на неделю', 'Weekly checklist')}</h2><p className="mt-1 text-[10px] text-slate-600 dark:text-zinc-400">{tr('Faol kunlar', 'Дни активности', 'Days with activity')}</p></div>
              <span className="rounded-md border border-indigo-300 bg-indigo-50 px-2 py-1 text-[10px] text-indigo-800 dark:border-indigo-400/20 dark:bg-indigo-400/[0.06] dark:text-indigo-200">{activeDaysThisWeek}/7</span>
            </div>
            <ul className="mt-4 space-y-2">
              {currentWeekDays.map(day => <li key={day.key} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 last:pb-0 dark:border-white/[0.05]">
                <span className="text-xs text-slate-700 dark:text-zinc-300">{formatLocalizedDate(day.date, { weekday: 'short', day: 'numeric' })}</span>
                <span className={`flex h-4 w-4 items-center justify-center rounded-full border text-[9px] ${day.active ? 'border-emerald-500/40 bg-emerald-100 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300' : 'border-slate-300 text-slate-600 dark:border-white/10 dark:text-zinc-400'}`}>{day.active ? '✓' : ''}</span>
              </li>)}
            </ul>
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-400" style={{ width: `${activeDaysThisWeek / 7 * 100}%` }} /></div>
          </section>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-white/10 dark:bg-zinc-900/50 dark:shadow-none">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div><h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">{tr('O‘rganayotgan kurslar', 'Изучаемые курсы', 'Courses in progress')}</h2><p className="mt-1 text-[10px] text-slate-600 dark:text-zinc-400">{tr('Davom etayotgan yo‘nalishlaringiz', 'Ваш текущий прогресс', 'Your current course progress')}</p></div>
            <Link href="/courses" className="text-[11px] font-medium text-indigo-700 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200">{tr('Kurslarni ko‘rish', 'Смотреть курсы', 'Browse courses')} →</Link>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {courses.filter(course => completedLessonIds.some(id => id.startsWith(`${course.id}:`))).map(course => {
              const count = (course.levels || []).filter(level => completedLessonIds.includes(`${course.id}:${level.id}`)).length;
              const percent = course.levels?.length ? Math.round(count * 100 / course.levels.length) : 0;
              return <Link key={course.id} href={`/courses/${course.slug}`} className="block rounded-lg border border-slate-200 bg-slate-50 p-3 shadow-sm transition hover:border-indigo-300 dark:border-white/[0.08] dark:bg-black/20 dark:shadow-none dark:hover:border-indigo-500/40">
                <div className="flex justify-between gap-3"><span className="text-xs font-medium text-slate-900 dark:text-zinc-100">{formatText(course.translations?.[language]?.title || course.title)}</span><span className="text-[10px] text-slate-600 dark:text-zinc-400">{percent}%</span></div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-400 transition-all duration-700" style={{ width: `${percent}%` }} /></div>
                <p className="mt-2 text-[10px] text-slate-600 dark:text-zinc-400">{count} / {course.levels?.length || 0} {tr('dars', 'уроков', 'lessons')}</p>
              </Link>;
            })}
            {!courses.some(course => completedLessonIds.some(id => id.startsWith(`${course.id}:`))) && <div className="rounded-lg border border-dashed border-slate-300 p-4 text-xs text-slate-600 dark:border-white/15 dark:text-zinc-400">{tr('Hali yakunlangan dars yo‘q. Kursni tanlab birinchi videoni boshlang.', 'Пока нет завершённых уроков. Выберите курс и начните с первого видео.', 'No lessons completed yet. Choose a course and start with the first video.')}</div>}
          </div>
        </section>
      </div>
    </div>
  </main>;
}
