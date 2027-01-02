'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@/components/ui/providers';
import { useCourseStore, LessonTranslation } from '@/store/courseStore';
import { getSupabase } from '@/lib/supabase';
import { IconSparkles, IconTranslations } from '@/lib/admin/icons';

type Locale = 'uz' | 'ru' | 'en';

export default function AdminTranslationsPage() {
  const { tr, formatText } = useI18n();
  const { courses, updateCourse, updateLevel } = useCourseStore();

  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<'course' | string>('course');
  const [sourceLang, setSourceLang] = useState<Locale>('uz');
  const [targetLang, setTargetLang] = useState<Locale>('en');

  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftTheory, setDraftTheory] = useState('');
  const [draftQuiz, setDraftQuiz] = useState<NonNullable<LessonTranslation['quiz']>>({});
  const [draftCheckLabels, setDraftCheckLabels] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState(false);
  const [autoTranslating, setAutoTranslating] = useState(false);
  const [translationStatus, setTranslationStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const selectedCourse = useMemo(
    () => courses.find(c => c.id === selectedCourseId) || courses[0] || null,
    [courses, selectedCourseId],
  );

  const selectedLevel = useMemo(() => {
    if (!selectedCourse || selectedItemId === 'course') return null;
    return selectedCourse.levels.find(l => l.id === selectedItemId) || null;
  }, [selectedCourse, selectedItemId]);

  const sourceValues = useMemo(() => {
    if (!selectedCourse) return { title: '', description: '', theory: '' };
    if (selectedItemId === 'course' || !selectedLevel) {
      return {
        title: selectedCourse.translations?.[sourceLang]?.title || selectedCourse.title || '',
        description: selectedCourse.translations?.[sourceLang]?.description || selectedCourse.description || '',
        theory: '',
      };
    }
    return {
      title: selectedLevel.translations?.[sourceLang]?.title || selectedLevel.title || '',
      description: selectedLevel.translations?.[sourceLang]?.description || selectedLevel.description || '',
      theory: selectedLevel.translations?.[sourceLang]?.theory || selectedLevel.theory || '',
    };
  }, [selectedCourse, selectedItemId, selectedLevel, sourceLang]);

  const loadTargetFields = (courseId: string, itemId: string, locale: Locale) => {
    const course = courses.find(c => c.id === courseId);
    if (!course) return;
    if (itemId === 'course') {
      setDraftTitle(course.translations?.[locale]?.title || '');
      setDraftDescription(course.translations?.[locale]?.description || '');
      setDraftTheory('');
      setDraftQuiz({});
      setDraftCheckLabels({});
      return;
    }
    const level = course.levels.find(l => l.id === itemId);
    setDraftTitle(level?.translations?.[locale]?.title || '');
    setDraftDescription(level?.translations?.[locale]?.description || '');
    setDraftTheory(level?.translations?.[locale]?.theory || '');
    setDraftQuiz(level?.translations?.[locale]?.quiz || {});
    setDraftCheckLabels(Object.fromEntries((level?.exercise?.checks || []).map(check => [
      check.id,
      level?.translations?.[locale]?.exercise?.checks?.[check.id]?.label || '',
    ])));
  };

  const handleSelectCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setSelectedItemId('course');
    loadTargetFields(courseId, 'course', targetLang);
  };

  const handleSelectItem = (itemId: string) => {
    setSelectedItemId(itemId);
    if (selectedCourse) loadTargetFields(selectedCourse.id, itemId, targetLang);
  };

  const handleSelectTargetLang = (locale: Locale) => {
    setTargetLang(locale);
    if (selectedCourse) loadTargetFields(selectedCourse.id, selectedItemId, locale);
  };

  const missingStats = useMemo(() => {
    let total = 0;
    let missingRu = 0;
    let missingEn = 0;
    let missingUz = 0;
    for (const c of courses) {
      total += 1;
      if (!c.translations?.uz?.title) missingUz += 1;
      if (!c.translations?.ru?.title) missingRu += 1;
      if (!c.translations?.en?.title) missingEn += 1;
      for (const l of c.levels) {
        total += 1;
        if (!l.translations?.uz?.title) missingUz += 1;
        if (!l.translations?.ru?.title) missingRu += 1;
        if (!l.translations?.en?.title) missingEn += 1;
      }
    }
    return { total, missingUz, missingRu, missingEn };
  }, [courses]);

  const handleAiTranslate = async () => {
    if (sourceLang === targetLang) {
      setNotice({ text: tr('Manba va maqsad tillari har xil bo‘lishi kerak.', 'Выберите разные языки.', 'Source and target languages must differ.'), type: 'error' });
      return;
    }
    setTranslating(true);
    setNotice(null);
    try {
      const { data: sessionData } = await getSupabase().auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error(tr('Qayta tizimga kiring.', 'Войдите снова.', 'Please sign in again.'));

      const sourceTranslation = selectedLevel?.translations?.[sourceLang];
      const fields: Record<string, unknown> = {
        title: sourceValues.title,
        description: sourceValues.description,
      };
      if (selectedItemId !== 'course' && sourceValues.theory) {
        fields.theory = sourceValues.theory;
      }
      if (selectedLevel?.kind === 'test' && selectedLevel.quiz?.length) {
        fields.quiz = Object.fromEntries(selectedLevel.quiz.map(question => {
          const translatedQuestion = sourceTranslation?.quiz?.[question.id];
          return [question.id, {
            question: translatedQuestion?.question || translatedQuestion?.prompt || question.question,
            options: question.options.map((option, index) => translatedQuestion?.options?.[index] || option),
            explanation: translatedQuestion?.explanation || question.explanation || '',
          }];
        }));
      }
      if (selectedLevel?.exercise?.checks.length) {
        fields.exercise = {
          checks: Object.fromEntries(selectedLevel.exercise.checks.map(check => [
            check.id,
            {
              label: selectedLevel.translations?.[sourceLang]?.exercise?.checks?.[check.id]?.label || check.label,
            },
          ])),
        };
      }

      const response = await fetch('/api/admin/ai/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
          fields,
        }),
      });
      const result = await response.json() as {
        translated?: LessonTranslation;
        error?: string;
      };
      if (!response.ok || !result.translated) {
        throw new Error(result.error || tr('AI tarjima qila olmadi.', 'Ошибка AI перевода.', 'AI translation failed.'));
      }
      if (result.translated.title) setDraftTitle(result.translated.title);
      if (result.translated.description) setDraftDescription(result.translated.description);
      if (result.translated.theory) setDraftTheory(result.translated.theory);
      if (result.translated.quiz) setDraftQuiz(result.translated.quiz);
      if (selectedCourse && selectedLevel && result.translated.exercise?.checks) {
        const translatedChecks = result.translated.exercise.checks;
        const targetTranslation = selectedLevel.translations?.[targetLang] || {};
        const checks = Object.fromEntries(selectedLevel.exercise?.checks.map(check => [
          check.id,
          {
            ...targetTranslation.exercise?.checks?.[check.id],
            ...translatedChecks[check.id],
          },
        ]) || []);
        const nextTranslations = {
          ...(selectedLevel.translations || {}),
          [targetLang]: {
            ...targetTranslation,
            exercise: {
              ...targetTranslation.exercise,
              checks: {
                ...targetTranslation.exercise?.checks,
                ...checks,
              },
            },
          },
        };
        const saved = await updateLevel(selectedCourse.id, selectedLevel.id, { translations: nextTranslations });
        if (!saved.success) throw new Error(saved.message);
        setDraftCheckLabels(Object.fromEntries(Object.entries(translatedChecks).map(([id, check]) => [id, check.label || ''])));
      }
      setNotice({
        text: result.translated.exercise?.checks
          ? tr(
              'AI tarjima tayyor! Tekshiruv talablari saqlandi. Qolgan maydonlarni tekshirib, saqlang.',
              'Перевод готов! Требования проверок сохранены. Проверьте и сохраните остальные поля.',
              'AI translation ready! Check labels were saved. Review and save the remaining fields.',
            )
          : tr('AI tarjima tayyor! Saqlashdan oldin tekshirib chiqing.', 'Перевод готов! Проверьте перед сохранением.', 'AI translation generated! Review before saving.'),
        type: 'success',
      });
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'Translation failed.', type: 'error' });
    } finally {
      setTranslating(false);
    }
  };

  const handleTranslateSavedLesson = async () => {
    if (!selectedCourse || !selectedLevel || selectedItemId === 'course') return;
    setAutoTranslating(true);
    setTranslationStatus('');
    setNotice(null);
    const savedLocales: Locale[] = [];
    try {
      const { data: sessionData } = await getSupabase().auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error(tr('Qayta tizimga kiring.', 'Войдите снова.', 'Please sign in again.'));

      const sourceTranslation = selectedLevel.translations?.[sourceLang];
      const fields: Record<string, unknown> = {
        title: sourceTranslation?.title || selectedLevel.title,
        description: sourceTranslation?.description || selectedLevel.description,
      };
      if (selectedLevel.theory || sourceTranslation?.theory) {
        fields.theory = sourceTranslation?.theory || selectedLevel.theory;
      }
      if (selectedLevel.starterCode !== undefined) {
        fields.starterCode = sourceTranslation?.starterCode || selectedLevel.starterCode;
      }
      if (selectedLevel.exercise) {
        fields.exercise = {
          instructions: sourceTranslation?.exercise?.instructions || selectedLevel.exercise.instructions,
          checks: Object.fromEntries(selectedLevel.exercise.checks.map(check => [
            check.id,
            {
              label: sourceTranslation?.exercise?.checks?.[check.id]?.label || check.label,
            },
          ])),
        };
      }
      if (selectedLevel.quiz?.length) {
        fields.quiz = Object.fromEntries(selectedLevel.quiz.map(question => {
          const translatedQuestion = sourceTranslation?.quiz?.[question.id];
          return [question.id, {
            question: translatedQuestion?.question || translatedQuestion?.prompt || question.question,
            options: question.options.map((option, index) => translatedQuestion?.options?.[index] || option),
            explanation: translatedQuestion?.explanation || question.explanation || '',
          }];
        }));
      }

      let nextTranslations = { ...(selectedLevel.translations || {}) };
      const targets = (['uz', 'ru', 'en'] as const).filter(locale => locale !== sourceLang);
      for (const locale of targets) {
        setTranslationStatus(`${sourceLang.toUpperCase()} -> ${locale.toUpperCase()} tarjima qilinmoqda...`);
        const response = await fetch('/api/admin/ai/translate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            sourceLanguage: sourceLang,
            targetLanguage: locale,
            provider: 'groq',
            allowFallback: true,
            fields,
          }),
        });
        const result = await response.json() as { translated?: LessonTranslation; error?: string };
        if (!response.ok || !result.translated) {
          throw new Error(result.error || `${locale.toUpperCase()} translation failed.`);
        }

        const existing = nextTranslations[locale] || {};
        nextTranslations = {
          ...nextTranslations,
          [locale]: {
            ...existing,
            ...result.translated,
            ...(result.translated.exercise ? {
              exercise: {
                ...existing.exercise,
                ...result.translated.exercise,
                ...(result.translated.exercise.checks ? {
                  checks: {
                    ...existing.exercise?.checks,
                    ...Object.fromEntries(Object.entries(result.translated.exercise.checks).map(([id, check]) => [
                      id,
                      { ...existing.exercise?.checks?.[id], ...check },
                    ])),
                  },
                } : {}),
              },
            } : {}),
            ...(result.translated.quiz ? {
              quiz: { ...existing.quiz, ...result.translated.quiz },
            } : {}),
          },
        };
        const saved = await updateLevel(selectedCourse.id, selectedLevel.id, { translations: nextTranslations });
        if (!saved.success) throw new Error(saved.message);
        savedLocales.push(locale);
      }

      setDraftCheckLabels(Object.fromEntries((selectedLevel.exercise?.checks || []).map(check => [
        check.id,
        nextTranslations[targetLang]?.exercise?.checks?.[check.id]?.label || check.label,
      ])));
      setNotice({
        text: tr(
          `Tarjima saqlandi: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}.`,
          `Переводы сохранены: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}.`,
          `Translations saved: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}.`,
        ),
        type: 'success',
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Translation failed.';
      const partial = savedLocales.length
        ? tr(
            `Saqlangan tillar: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}. Qolgan tarjimada xato: `,
            `Уже сохранены языки: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}. Ошибка следующего перевода: `,
            `Already saved: ${savedLocales.map(locale => locale.toUpperCase()).join(', ')}. Remaining translation failed: `,
          )
        : '';
      setNotice({ text: `${partial}${detail}`, type: 'error' });
    } finally {
      setAutoTranslating(false);
      setTranslationStatus('');
    }
  };

  const handleSaveTranslation = async () => {
    if (!selectedCourse) return;
    setSaving(true);
    setNotice(null);
    try {
      if (selectedItemId === 'course') {
        const nextTranslations = {
          ...(selectedCourse.translations || {}),
          [targetLang]: {
            ...(selectedCourse.translations?.[targetLang] || {}),
            title: draftTitle.trim(),
            description: draftDescription.trim(),
          },
        };
        const res = await updateCourse(selectedCourse.id, { translations: nextTranslations });
        setNotice({ text: res.success ? tr('Kurs tarjimasi saqlandi.', 'Перевод курса сохранён.', 'Course translation saved.') : res.message, type: res.success ? 'success' : 'error' });
      } else if (selectedLevel) {
        const nextTranslations = {
          ...(selectedLevel.translations || {}),
          [targetLang]: {
            ...(selectedLevel.translations?.[targetLang] || {}),
            title: draftTitle.trim(),
            description: draftDescription.trim(),
            ...(selectedLevel.kind !== 'test' ? { theory: draftTheory } : {}),
            ...(selectedLevel.kind === 'test' ? {
              quiz: {
                ...selectedLevel.translations?.[targetLang]?.quiz,
                ...draftQuiz,
              },
            } : {}),
            ...(selectedLevel.exercise?.checks.length ? {
              exercise: {
                ...selectedLevel.translations?.[targetLang]?.exercise,
                checks: {
                  ...selectedLevel.translations?.[targetLang]?.exercise?.checks,
                  ...Object.fromEntries(selectedLevel.exercise.checks.map(check => [
                    check.id,
                    {
                      ...selectedLevel.translations?.[targetLang]?.exercise?.checks?.[check.id],
                      label: draftCheckLabels[check.id] ?? check.label,
                    },
                  ])),
                },
              },
            } : {}),
          },
        };
        const res = await updateLevel(selectedCourse.id, selectedLevel.id, { translations: nextTranslations });
        setNotice({ text: res.success ? tr('Dars tarjimasi saqlandi.', 'Перевод урока сохранён.', 'Lesson translation saved.') : res.message, type: res.success ? 'success' : 'error' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="border-b border-white/10 pb-5">
        <h1 className="flex items-center gap-2.5 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
          <IconTranslations className="text-neon-cyan" width={26} height={26} />
          <span>{tr('Tarjimalar boshqaruvi', 'Управление переводами', 'Translation Management')}</span>
        </h1>
        <p className="mt-1 text-xs text-slate-400 sm:text-sm">
          {tr(
            'Kurs, dars va testlarni o‘zbek, rus va ingliz tillarida solishtiring, tahrirlang va AI yordamida tarjima qiling.',
            'Сравнивайте, редактируйте и переводите курсы, уроки и тесты на узбекский, русский и английский.',
            'Compare, edit, identify missing fields, and AI-translate content across Uzbek, Russian, and English.',
          )}
        </p>
      </div>

      {/* Missing Translation Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="admin-card rounded-xl border border-white/10 bg-[#0a0f24]/80 p-4 text-xs">
          <p className="text-slate-400">O‘zbekcha (UZ) — {tr('yetishmayapti', 'не хватает', 'missing')}</p>
          <p className="mt-1 text-2xl font-bold text-white">{missingStats.missingUz} <span className="text-xs font-normal text-slate-500">/ {missingStats.total}</span></p>
        </div>
        <div className="admin-card rounded-xl border border-white/10 bg-[#0a0f24]/80 p-4 text-xs">
          <p className="text-slate-400">Русский (RU) — {tr('yetishmayapti', 'не хватает', 'missing')}</p>
          <p className="mt-1 text-2xl font-bold text-white">{missingStats.missingRu} <span className="text-xs font-normal text-slate-500">/ {missingStats.total}</span></p>
        </div>
        <div className="admin-card rounded-xl border border-white/10 bg-[#0a0f24]/80 p-4 text-xs">
          <p className="text-slate-400">English (EN) — {tr('yetishmayapti', 'не хватает', 'missing')}</p>
          <p className="mt-1 text-2xl font-bold text-white">{missingStats.missingEn} <span className="text-xs font-normal text-slate-500">/ {missingStats.total}</span></p>
        </div>
      </div>

      {notice && (
        <div className={`rounded-xl border px-4 py-3 text-xs font-medium ${notice.type === 'success' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
          {notice.text}
        </div>
      )}

      {/* Selectors */}
      <div className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 grid grid-cols-1 gap-4 md:grid-cols-4 text-xs">
        <label className="space-y-1.5 text-slate-300">
          <span className="font-semibold">{tr('Kurs', 'Курс', 'Course')}</span>
          <select
            value={selectedCourse?.id || ''}
            onChange={e => handleSelectCourse(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white"
          >
            {courses.map(c => (
              <option key={c.id} value={c.id}>{formatText(c.title)}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-slate-300">
          <span className="font-semibold">{tr('Kontent', 'Элемент', 'Item')}</span>
          <select
            value={selectedItemId}
            onChange={e => handleSelectItem(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white"
          >
            <option value="course">{tr('Kurs ma’lumotlari', 'Метаданные курса', 'Course title & description')}</option>
            {(selectedCourse?.levels || []).map(l => (
              <option key={l.id} value={l.id}>
                [{l.kind === 'test' ? 'TEST' : 'LESSON'}] {l.title}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-slate-300">
          <span className="font-semibold">{tr('Asl til', 'Исходный язык', 'Source')}</span>
          <select
            value={sourceLang}
            onChange={e => setSourceLang(e.target.value as Locale)}
            className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white uppercase"
          >
            <option value="uz">UZ</option>
            <option value="ru">RU</option>
            <option value="en">EN</option>
          </select>
        </label>

        <label className="space-y-1.5 text-slate-300">
          <span className="font-semibold">{tr('Tarjima tili', 'Целевой язык', 'Target')}</span>
          <select
            value={targetLang}
            onChange={e => handleSelectTargetLang(e.target.value as Locale)}
            className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white uppercase"
          >
            <option value="uz">UZ</option>
            <option value="ru">RU</option>
            <option value="en">EN</option>
          </select>
        </label>
      </div>

      {/* Side-by-side comparison */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 text-xs">
        {/* Source */}
        <div className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 space-y-4">
          <h2 className="text-sm font-bold text-white uppercase">{tr('ASL MATN', 'ИСХОДНЫЙ ТЕКСТ', 'SOURCE TEXT')} ({sourceLang.toUpperCase()})</h2>
          <div className="space-y-1">
            <span className="text-slate-400">{tr('Sarlavha', 'Заголовок', 'Title')}</span>
            <div className="rounded-xl border border-white/10 bg-[#060914] p-3 text-slate-200">{sourceValues.title || '—'}</div>
          </div>
          <div className="space-y-1">
            <span className="text-slate-400">{tr('Tavsif', 'Описание', 'Description')}</span>
            <div className="rounded-xl border border-white/10 bg-[#060914] p-3 text-slate-200 whitespace-pre-wrap min-h-[72px]">{sourceValues.description || '—'}</div>
          </div>
          {selectedItemId !== 'course' && selectedLevel?.kind !== 'test' && (
            <div className="space-y-1">
              <span className="text-slate-400">{tr('Nazariya (Markdown)', 'Теория (Markdown)', 'Theory (Markdown)')}</span>
              <div className="rounded-xl border border-white/10 bg-[#060914] p-3 font-mono text-[11px] text-slate-300 whitespace-pre-wrap max-h-80 overflow-y-auto">
                {sourceValues.theory || '—'}
              </div>
            </div>
          )}
          {selectedLevel?.exercise?.checks.map((check, index) => (
            <div key={check.id} className="space-y-1">
              <span className="text-slate-400">{tr('Tekshiruv talabi', 'Требование проверки', 'Check label')} {index + 1}</span>
              <div className="rounded-xl border border-white/10 bg-[#060914] p-3 text-slate-200">
                {selectedLevel.translations?.[sourceLang]?.exercise?.checks?.[check.id]?.label || check.label}
              </div>
              <div className="px-1 font-mono text-[10px] text-slate-500">
                {tr('Turi', 'Тип', 'Type')}: {check.type}
                {' · '}{tr('Selektor', 'Селектор', 'Selector')}: {check.selector}
                {check.property ? <> · {tr('CSS xususiyati', 'CSS-свойство', 'CSS property')}: {check.property}</> : null}
                {check.expected ? <> · {tr('Kutilgan qiymat', 'Ожидаемое значение', 'Expected value')}: &quot;{check.expected}&quot;</> : null}
              </div>
            </div>
          ))}
        </div>

        {/* Target */}
        <div className="admin-card rounded-2xl border border-neon-cyan/25 bg-[#0a0f24]/80 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white uppercase">{tr('Tarjima', 'Перевод', 'Translation')} ({targetLang.toUpperCase()})</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={translating || autoTranslating || selectedItemId === 'course'}
                onClick={() => void handleTranslateSavedLesson()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50"
              >
                <IconSparkles width={13} height={13} />
                <span>{autoTranslating ? (translationStatus || tr('Tarjima qilinmoqda...', 'Перевод...', 'Translating...')) : tr('Tanlangan darsni qolgan tillarga tarjima qilish', 'Перевести урок на остальные языки', 'Translate lesson to other languages')}</span>
              </button>
              <button
                type="button"
                disabled={translating || autoTranslating}
                onClick={() => void handleAiTranslate()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 disabled:opacity-50"
              >
                <IconSparkles width={13} height={13} />
                <span>{translating ? tr('Tarjima qilinmoqda...', 'Перевод...', 'Translating...') : tr('AI bilan tarjima qilish', 'Перевести с AI', 'Translate with AI')}</span>
              </button>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-400">{tr('Sarlavha', 'Заголовок', 'Title')}</span>
            <input
              value={draftTitle}
              onChange={e => setDraftTitle(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white focus:border-neon-cyan focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-slate-400">{tr('Tavsif', 'Описание', 'Description')}</span>
            <textarea
              rows={3}
              value={draftDescription}
              onChange={e => setDraftDescription(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white focus:border-neon-cyan focus:outline-none"
            />
          </label>
          {selectedItemId !== 'course' && selectedLevel?.kind !== 'test' && (
            <label className="block space-y-1">
              <span className="text-slate-400">{tr('Nazariya (Markdown)', 'Теория (Markdown)', 'Theory (Markdown)')}</span>
              <textarea
                rows={10}
                value={draftTheory}
                onChange={e => setDraftTheory(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 font-mono text-[11px] text-slate-200 focus:border-neon-cyan focus:outline-none"
              />
            </label>
          )}
          {selectedLevel?.exercise?.checks.map((check, index) => (
            <label key={check.id} className="block space-y-1">
              <span className="text-slate-400">{tr('Tekshiruv talabi', 'Требование проверки', 'Check label')} {index + 1}</span>
              <span className="block px-1 font-mono text-[10px] text-slate-500">
                {check.type} · {check.selector}
                {check.property ? ` · ${check.property}` : ''}
                {check.expected ? ` · "${check.expected}"` : ''}
              </span>
              <input
                value={draftCheckLabels[check.id] ?? ''}
                onChange={event => setDraftCheckLabels(current => ({ ...current, [check.id]: event.target.value }))}
                className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white focus:border-neon-cyan focus:outline-none"
              />
            </label>
          ))}
          {selectedItemId !== 'course' && selectedLevel?.kind === 'test' && selectedLevel.quiz?.map((question, questionIndex) => (
            <fieldset key={question.id} className="space-y-3 rounded-xl border border-white/10 p-4">
              <legend className="px-2 text-slate-400">{tr('Savol', 'Вопрос', 'Question')} {questionIndex + 1}</legend>
              <label className="block space-y-1">
                <span className="text-slate-400">{tr('Savol matni', 'Текст вопроса', 'Question text')}</span>
                <textarea
                  rows={2}
                  value={draftQuiz[question.id]?.question || ''}
                  onChange={event => setDraftQuiz(current => ({
                    ...current,
                    [question.id]: { ...current[question.id], question: event.target.value },
                  }))}
                  className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white focus:border-neon-cyan focus:outline-none"
                />
              </label>
              {question.options.map((_, optionIndex) => (
                <label key={optionIndex} className="block space-y-1">
                  <span className="text-slate-400">{tr('Javob varianti', 'Вариант ответа', 'Answer option')} {optionIndex + 1}</span>
                  <textarea
                    rows={2}
                    value={draftQuiz[question.id]?.options?.[optionIndex] || ''}
                    onChange={event => setDraftQuiz(current => {
                      const options = [...(current[question.id]?.options || question.options.map(() => ''))];
                      options[optionIndex] = event.target.value;
                      return {
                        ...current,
                        [question.id]: { ...current[question.id], options },
                      };
                    })}
                    className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white focus:border-neon-cyan focus:outline-none"
                  />
                </label>
              ))}
              <label className="block space-y-1">
                <span className="text-slate-400">{tr('Izoh', 'Пояснение', 'Explanation')}</span>
                <textarea
                  rows={3}
                  value={draftQuiz[question.id]?.explanation || ''}
                  onChange={event => setDraftQuiz(current => ({
                    ...current,
                    [question.id]: { ...current[question.id], explanation: event.target.value },
                  }))}
                  className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white focus:border-neon-cyan focus:outline-none"
                />
              </label>
            </fieldset>
          ))}

          <div className="flex justify-end pt-2 border-t border-white/10">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveTranslation()}
              className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-5 py-2.5 text-xs font-bold text-white shadow-md disabled:opacity-50"
            >
              {saving ? tr('Saqlanmoqda...', 'Сохранение...', 'Saving...') : tr('Tarjimani saqlash', 'Сохранить перевод', 'Save translation')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
