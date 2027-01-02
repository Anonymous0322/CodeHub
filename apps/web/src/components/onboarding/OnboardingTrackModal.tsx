'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { courseMatchesCategory, useCourseStore } from '@/store/courseStore';

export function OnboardingTrackModal() {
  const currentUser = useAuthStore((state) => state.currentUser);
  const authInitialized = useAuthStore((state) => state.initialized);
  const courses = useCourseStore((state) => state.courses);
  const categories = useCourseStore((state) => state.categories);
  const coursesInitialized = useCourseStore((state) => state.initialized);
  const selectedCategoryId = useCourseStore((state) => state.selectedCategoryId);
  const setSelectedCategoryId = useCourseStore((state) => state.setSelectedCategoryId);
  const syncSelectedCategoryPreference = useCourseStore((state) => state.syncSelectedCategoryPreference);
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [preferenceReady, setPreferenceReady] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [choice, setChoice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const closeModal = useCallback(() => {
    setOpen(false);
    setDismissed(true);
  }, []);

  const activeCategories = useMemo(
    () => categories.filter((category) => category.isActive).sort((a, b) => a.orderIndex - b.orderIndex),
    [categories],
  );
  const selectedCategory = activeCategories.find((category) => category.id === choice) || null;
  const previewCourses = useMemo(
    () => courses
      .filter((course) => course.isActive && choice && courseMatchesCategory(course, choice))
      .sort((a, b) => a.orderIndex - b.orderIndex),
    [choice, courses],
  );

  useEffect(() => {
    if (!coursesInitialized || !authInitialized) return;
    setPreferenceReady(false);
    setDismissed(false);
    if (!currentUser) {
      setPreferenceReady(true);
      return;
    }
    let cancelled = false;
    void syncSelectedCategoryPreference(currentUser.id).finally(() => {
      if (!cancelled) setPreferenceReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [authInitialized, coursesInitialized, currentUser?.id, syncSelectedCategoryPreference]);

  useEffect(() => {
    if (!preferenceReady || selectedCategoryId || dismissed) return;
    setChoice(null);
    setStep(1);
    setOpen(true);
  }, [dismissed, preferenceReady, selectedCategoryId]);

  useEffect(() => {
    const openPicker = () => {
      setChoice(selectedCategoryId);
      setStep(1);
      setSaveError('');
      setOpen(true);
    };
    window.addEventListener('codehub:open-track-modal', openPicker);
    return () => window.removeEventListener('codehub:open-track-modal', openPicker);
  }, [selectedCategoryId]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [closeModal, open]);

  const saveTrack = async () => {
    if (!choice || saving) return;
    setSaving(true);
    setSaveError('');
    const result = await setSelectedCategoryId(choice);
    setSaving(false);
    if (!result.success) {
      setSaveError(result.message);
      return;
    }
    setOpen(false);
    setDismissed(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="onboarding-track-title"
            initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="my-auto w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-zinc-950 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-300">
                  {step === 1 ? '1 / 2 · Learning track' : '2 / 2 · Track preview'}
                </p>
                <h2 id="onboarding-track-title" className="mt-2 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                  {step === 1 ? 'Qaysi yo‘nalishda o‘rganmoqchisiz?' : `${selectedCategory?.name || 'Yo‘nalish'} yo‘li`}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-zinc-400">
                  {step === 1
                    ? 'O‘zingizga mos yo‘nalishni tanlang — yo‘l xaritasi shu kurslar bo‘yicha tuziladi.'
                    : 'Bu yo‘nalishda mavjud kurslar va dasturlash tillari:'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close onboarding"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-lg text-slate-500 transition-colors hover:bg-slate-100 dark:border-white/10 dark:text-zinc-400 dark:hover:bg-white/10"
              >
                ×
              </button>
            </div>

            {step === 1 ? (
              <div className="mt-6 grid max-h-[50vh] gap-3 overflow-y-auto sm:grid-cols-2">
                {activeCategories.map((category) => {
                  const count = courses.filter((course) => course.isActive && courseMatchesCategory(course, category.id)).length;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => {
                        setChoice(category.id);
                        setStep(2);
                        setSaveError('');
                      }}
                      className={`rounded-2xl border p-4 text-left transition-colors ${
                        choice === category.id
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-400/10'
                          : 'border-slate-200 bg-slate-50 hover:border-indigo-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-indigo-400/50'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-sm dark:bg-white/10">
                          {category.icon}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold text-slate-900 dark:text-zinc-100">{category.name}</span>
                          <span className="mt-1 block text-xs text-slate-500 dark:text-zinc-400">
                            {count} {count === 1 ? 'course' : 'courses'}
                          </span>
                        </span>
                      </span>
                      {category.description && (
                        <span className="mt-3 block line-clamp-2 text-xs leading-5 text-slate-600 dark:text-zinc-400">
                          {category.description}
                        </span>
                      )}
                    </button>
                  );
                })}
                {activeCategories.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600 dark:border-white/15 dark:text-zinc-400 sm:col-span-2">
                    Hozircha faol yo‘nalishlar yo‘q. Keyinroq yana urinib ko‘ring.
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                {previewCourses.length ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {previewCourses.map((course) => (
                      <li key={course.id} className="flex min-w-0 items-center gap-3 rounded-xl bg-white px-3 py-2.5 dark:bg-white/[0.04]">
                        {course.iconUrl ? (
                          <img src={course.iconUrl} alt="" className="h-8 w-8 shrink-0 object-contain" />
                        ) : (
                          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
                            {course.languageCode.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">{course.title}</span>
                          <span className="block truncate text-xs text-slate-500 dark:text-zinc-400">{course.languageCode}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-600 dark:text-zinc-400">
                    Bu yo‘nalishga kurslar qo‘shilganda, ular yo‘l xaritasida avtomatik ko‘rinadi.
                  </p>
                )}
              </div>
            )}

            {saveError && <p role="alert" className="mt-4 text-sm text-rose-600 dark:text-rose-300">{saveError}</p>}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              {step === 2 ? (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-white/5"
                >
                  ← Orqaga
                </button>
              ) : (
                <span className="text-xs text-slate-500 dark:text-zinc-500">Istalgan vaqtda o‘zgartirishingiz mumkin.</span>
              )}
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => void saveTrack()}
                  disabled={!choice || saving}
                  className="ch-btn-primary ml-auto px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Saqlanmoqda…' : 'Davom etish →'}
                </button>
              )}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
