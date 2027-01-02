'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useLearningProgressStore } from '@/store/learningProgressStore';
import { StudyPlan, useStudyPlanStore } from '@/store/studyPlanStore';
import { useI18n } from '@/components/ui/providers';

function weekStartKey(date: Date) {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
}

export default function StudyPlanPage() {
  const { tr, language, formatText } = useI18n();
  const user = useAuthStore(state => state.currentUser);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);
  const completedIds = useLearningProgressStore(state => state.completedLessonIds);
  const activeDays = useLearningProgressStore(state => state.activeDays);
  const quizResults = useLearningProgressStore(state => state.quizResults);
  const quizUserId = useLearningProgressStore(state => state.userId);
  const loadQuizResults = useLearningProgressStore(state => state.loadQuizResults);
  const progressLoading = useLearningProgressStore(state => state.loading);
  const progressUserId = useLearningProgressStore(state => state.userId);
  const initializeProgress = useLearningProgressStore(state => state.initialize);
  const initializePlan = useStudyPlanStore(state => state.initialize);
  const loadPlan = useStudyPlanStore(state => state.load);
  const savePlan = useStudyPlanStore(state => state.save);
  const storedPlan = useStudyPlanStore(state => state.plan);
  const [weekStart] = useState(() => weekStartKey(new Date()));
  const [goal, setGoal] = useState(3);
  const [lessonIds, setLessonIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [quizError, setQuizError] = useState('');
  const flatLessons = useMemo(() => courses.flatMap(course => (course.levels || []).map(level => ({
    id: `${course.id}:${level.id}`,
    title: formatText(level.translations?.[language]?.title || level.title),
    courseTitle: formatText(course.translations?.[language]?.title || course.title),
    href: `/learn/${course.slug}/${level.slug || level.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
  }))), [courses, formatText, language]);
  const doneCount = user?.id === progressUserId
    ? lessonIds.filter(id => completedIds.includes(id)).length
    : 0;
  const completedLessonCount = courses.reduce(
    (count, course) => count + (course.levels || []).filter(level => completedIds.includes(`${course.id}:${level.id}`)).length,
    0,
  );
  const currentQuizResults = user && quizUserId === user.id ? Object.values(quizResults) : [];
  const xp = (user?.id === progressUserId ? completedLessonCount : 0) * 20
    + currentQuizResults.reduce((sum, result) => sum + result.score, 0) * 10;
  const level = Math.floor(xp / 500) + 1;
  const levelProgress = xp % 500;
  const streak = (() => {
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    if (!activeDays.includes(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`)) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (activeDays.includes(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`)) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  })();
  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${weekStart}T00:00:00`);
    date.setDate(date.getDate() + index);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return { key, date, active: activeDays.includes(key), future: date > new Date() };
  });

  useEffect(() => {
    initializeProgress(user?.id || null);
    initializePlan(user?.id || null);
  }, [initializePlan, initializeProgress, user?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!user) return () => { cancelled = true; };
    loadQuizResults(user.id)
      .then(() => { if (!cancelled) setQuizError(''); })
      .catch(queryError => {
        console.error('Reja sahifasi test natijalarini yuklab bo‘lmadi.', queryError);
        if (!cancelled) setQuizError(tr('Test natijalarini yuklab bo‘lmadi.', 'Не удалось загрузить результаты тестов.', 'Could not load quiz results.'));
      });
    return () => { cancelled = true; };
  }, [loadQuizResults, tr, user?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setLessonIds([]);
      return () => { cancelled = true; };
    }
    setLoading(true);
    setError('');
    loadPlan(user.id)
      .then(plan => {
        if (cancelled) return;
        if (plan?.weekStart === weekStart) {
          setGoal(plan.goal);
          setLessonIds(plan.lessonIds);
        } else {
          setGoal(3);
          setLessonIds([]);
        }
      })
      .catch(() => { if (!cancelled) setError(tr('Haftalik rejani yuklab bo‘lmadi. Internet va Supabase sozlamalarini tekshiring.', 'Не удалось загрузить план. Проверьте подключение к интернету и Supabase.', 'Could not load your plan. Check your internet connection and Supabase settings.')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loadPlan, tr, user, weekStart]);

  const toggleLesson = (id: string) => {
    setLessonIds(current => current.includes(id) ? current.filter(item => item !== id) : current.length >= 30 ? current : [...current, id]);
    setMessage('');
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const plan: Omit<StudyPlan, 'updatedAt'> = { weekStart, goal, lessonIds };
      await savePlan(user.id, plan);
      setMessage(tr('Haftalik rejangiz saqlandi.', 'Ваш план на неделю сохранён.', 'Your weekly plan has been saved.'));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Rejani saqlab bo‘lmadi. Qayta urinib ko‘ring.', 'Не удалось сохранить план. Попробуйте ещё раз.', 'Could not save your plan. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return <main className="mx-auto max-w-7xl px-3 py-6 sm:px-6">
    <header className="mb-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300">{tr('O‘quv odatini shakllantiring', 'Формируйте привычку учиться', 'Build a learning habit')}</p>
      <h1 className="mt-1 font-[Space_Grotesk] text-2xl font-semibold tracking-tight text-white sm:text-3xl">{tr('Haftalik o‘quv reja', 'План обучения на неделю', 'Weekly study plan')}</h1>
      <p className="mt-1 text-xs text-zinc-500">{tr('Hafta dushanbadan boshlanadi', 'Неделя начинается в понедельник', 'The week starts on Monday')} · {weekStart}</p>
    </header>
    <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="space-y-3 lg:sticky lg:top-20">
        <section className="rounded-xl border border-white/10 bg-zinc-900/60 p-5">
          {user ? <>
            <div className="flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-indigo-400/25 bg-indigo-500/20 font-[Space_Grotesk] text-3xl font-bold text-white">
                {user.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover" /> : user.name.trim().charAt(0).toUpperCase()}
              </div>
              <h2 className="mt-4 max-w-full truncate font-[Space_Grotesk] text-lg font-semibold text-white">{user.name}</h2>
              <p className="mt-1 max-w-full truncate text-xs text-zinc-500">{user.email}</p>
              <span className="mt-3 inline-flex items-center gap-2 rounded-full border border-orange-300/20 bg-orange-300/[0.06] px-2.5 py-1 text-[10px] font-medium text-orange-200">🔥 {streak} {tr('kunlik seriya', 'дней подряд', 'day streak')}</span>
            </div>
            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-zinc-200">{tr('Daraja', 'Уровень', 'Level')} {level}</span>
                <span className="text-zinc-500">{levelProgress} / 500 XP</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-400 transition-all duration-700" style={{ width: `${progressLoading ? 0 : levelProgress / 5}%` }} /></div>
              <p className="mt-2 text-[10px] text-zinc-500">{xp} XP</p>
            </div>
          </> : <>
            <p className="text-sm text-zinc-300">{tr('Shaxsiy haftalik reja tuzish uchun tizimga kiring.', 'Войдите, чтобы составить личный план на неделю.', 'Sign in to create your personal weekly plan.')}</p>
            <Link href="/auth/login?next=/study-plan" className="mt-4 inline-flex rounded-lg border border-indigo-400/25 bg-indigo-400/[0.08] px-4 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-400/[0.14]">{tr('Kirish', 'Войти', 'Sign in')}</Link>
          </>}
        </section>
      </aside>

      <div className="min-w-0 space-y-4">
        {quizError && <p role="alert" className="rounded-lg border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs text-amber-200">{quizError}</p>}
        <section className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">
          <article className="rounded-xl border border-white/10 bg-zinc-900/50 p-4">
            <p className="text-[10px] text-zinc-500">{tr('Haftalik maqsad', 'Цель на неделю', 'Weekly goal')}</p>
            <p className="mt-2 font-[Space_Grotesk] text-2xl font-semibold text-white">{goal}<span className="ml-1.5 text-xs font-normal text-zinc-500">{tr('dars', 'уроков', 'lessons')}</span></p>
          </article>
          <article className="rounded-xl border border-white/10 bg-zinc-900/50 p-4">
            <p className="text-[10px] text-zinc-500">{tr('Bajarildi', 'Выполнено', 'Completed')}</p>
            <p className="mt-2 font-[Space_Grotesk] text-2xl font-semibold text-white">{doneCount}<span className="ml-1 text-xs font-normal text-zinc-500">/ {goal}</span></p>
          </article>
          <article className="col-span-2 rounded-xl border border-white/10 bg-zinc-900/50 p-4 xl:col-span-1">
            <div className="flex items-center justify-between gap-3"><p className="text-[10px] text-zinc-500">{tr('Haftalik rivojlanish', 'Прогресс за неделю', 'Weekly progress')}</p><span className="text-xs font-medium text-indigo-200">{Math.min(100, Math.round(doneCount * 100 / goal))}%</span></div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-400 transition-all duration-700" style={{ width: `${Math.min(100, Math.round(doneCount * 100 / goal))}%` }} /></div>
          </article>
        </section>
        <section className="rounded-xl border border-white/10 bg-zinc-900/50 p-4">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="text-xs font-semibold text-white">{tr('Faollik xaritasi', 'Карта активности', 'Activity heatmap')}</h2><p className="mt-1 text-[10px] text-zinc-500">{tr('Ushbu haftadagi o‘quv kunlari', 'Учебные дни этой недели', 'Study days this week')}</p></div>
            <span className="text-[10px] text-zinc-400">{weeklyActivity.filter(day => day.active).length}/7</span>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-2">
            {weeklyActivity.map(day => <div key={day.key} className="flex flex-col items-center gap-2">
              <span className="text-[9px] text-zinc-500">{formatText(day.date.toLocaleDateString(language === 'uz' ? 'uz-UZ' : language === 'ru' ? 'ru-RU' : 'en-US', { weekday: 'short' }))}</span>
              <span title={day.key} className={`h-6 w-6 rounded-md border ${day.active ? 'border-indigo-300/30 bg-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.25)]' : day.future ? 'border-white/[0.05] bg-transparent' : 'border-white/[0.06] bg-white/[0.06]'}`} />
            </div>)}
          </div>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-400" style={{ width: `${weeklyActivity.filter(day => day.active).length / 7 * 100}%` }} /></div>
        </section>

        {!user ? null : <section className="rounded-xl border border-white/10 bg-zinc-900/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-sm font-semibold text-white">{tr('Bu hafta nimani o‘rganasiz?', 'Что вы будете изучать на этой неделе?', 'What will you learn this week?')}</h2><p className="mt-1 text-[11px] text-zinc-500">{tr('Maqsadni tanlang va haftalik rejangizga darslarni belgilang.', 'Выберите цель и отметьте уроки на неделю.', 'Choose a goal and select the lessons for the week.')}</p></div>
            <label className="text-[10px] text-zinc-400">{tr('Maqsad', 'Цель', 'Goal')}
              <select value={goal} onChange={event => { setGoal(Number(event.target.value)); setMessage(''); }} disabled={loading} className="ml-2 rounded-lg border border-white/10 bg-[#09090b] px-2.5 py-2 text-xs text-white">
                {[1, 2, 3, 5, 7, 10, 15, 20, 30].map(value => <option key={value} value={value}>{value} {tr('dars', 'уроков', 'lessons')}</option>)}
              </select>
            </label>
          </div>
          {loading ? <p className="mt-5 text-sm text-zinc-400">{tr('Reja yuklanmoqda...', 'Загрузка плана...', 'Loading plan...')}</p> : <div className="mt-4 max-h-[28rem] space-y-2 overflow-y-auto pr-1">
            {flatLessons.map(lesson => <label key={lesson.id} className="group flex items-start gap-3 rounded-lg border border-white/[0.08] bg-black/20 p-3 text-xs transition hover:border-indigo-500/30 hover:bg-white/[0.025]">
              <input type="checkbox" checked={lessonIds.includes(lesson.id)} onChange={() => toggleLesson(lesson.id)} disabled={user.id !== progressUserId || progressLoading || (completedIds.includes(lesson.id) && !lessonIds.includes(lesson.id))} className="mt-0.5 accent-indigo-400 disabled:opacity-40" />
              <span className="min-w-0 flex-1"><span className="block text-zinc-200">{lesson.title}</span><span className="mt-0.5 block text-[10px] text-zinc-500">{lesson.courseTitle}</span></span>
              {user.id === progressUserId && completedIds.includes(lesson.id) && <span className="text-[10px] text-emerald-300">{tr('Bajarildi', 'Выполнено', 'Completed')}</span>}
            </label>)}
            {flatLessons.length === 0 && <p className="rounded-lg border border-white/10 p-4 text-xs text-zinc-400">{tr('Hozircha tanlash uchun dars yo‘q.', 'Пока нет доступных уроков.', 'No lessons are available to choose yet.')}</p>}
          </div>}
          {error && <p role="alert" className="mt-4 text-xs text-amber-200">{error}</p>}
          {message && <p role="status" className="mt-4 text-xs text-emerald-300">{message}</p>}
          <button type="button" onClick={() => void handleSave()} disabled={saving || loading || lessonIds.length > 30} className="mt-4 rounded-lg border border-indigo-400/25 bg-indigo-400/[0.1] px-4 py-2.5 text-xs font-semibold text-indigo-100 transition hover:bg-indigo-400/[0.16] disabled:opacity-50">{saving ? tr('Saqlanmoqda…', 'Сохранение…', 'Saving…') : tr('Rejani saqlash', 'Сохранить план', 'Save plan')}</button>
        </section>}
        {storedPlan?.weekStart === weekStart && storedPlan.lessonIds.length > 0 && <section className="rounded-xl border border-white/10 bg-zinc-900/50 p-4">
          <h2 className="text-xs font-semibold text-white">{tr('Rejadagi darslar', 'Уроки по плану', 'Planned lessons')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">{flatLessons.filter(lesson => storedPlan.lessonIds.includes(lesson.id)).map(lesson => <Link key={lesson.id} href={lesson.href} className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-zinc-200 transition hover:border-indigo-500/40">{lesson.title} →</Link>)}</div>
        </section>}
      </div>
    </div>
  </main>;
}
