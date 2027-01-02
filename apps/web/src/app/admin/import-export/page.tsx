'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@/components/ui/providers';
import { useCourseStore } from '@/store/courseStore';
import {
  buildCourseExport,
  downloadJsonFile,
  ImportValidationResult,
  SAMPLE_IMPORT_JSON,
  validateImportJson,
} from '@/lib/admin/jsonSchema';
import { IconImportExport } from '@/lib/admin/icons';

export default function AdminImportExportPage() {
  const { tr, language, formatText } = useI18n();
  const { courses, addLevels } = useCourseStore();

  const [tab, setTab] = useState<'import' | 'export'>('import');
  const [targetCourseId, setTargetCourseId] = useState<string>('');
  const [rawJson, setRawJson] = useState('');
  const [validation, setValidation] = useState<ImportValidationResult | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState<{
    importedCount: number;
    skippedCount: number;
    courseTitle: string;
    errors: string[];
  } | null>(null);

  const selectedCourse = useMemo(
    () => courses.find(c => c.id === targetCourseId) || courses[0] || null,
    [courses, targetCourseId],
  );

  const handleValidate = (text: string) => {
    setRawJson(text);
    setSummary(null);
    if (!text.trim()) {
      setValidation(null);
      return;
    }
    setValidation(validateImportJson(text));
  };

  const handleFileUpload = async (file: File) => {
    const text = await file.text();
    handleValidate(text);
  };

  const handleImport = async () => {
    if (!validation || !validation.valid || !selectedCourse) return;
    setImporting(true);
    setProgress(15);
    setSummary(null);

    try {
      const existingTitles = new Set(selectedCourse.levels.map(l => l.title.trim().toLowerCase()));
      const existingSlugs = new Set(
        selectedCourse.levels.map(l => l.slug?.trim().toLowerCase()).filter(Boolean),
      );

      const toImport = [];
      let skippedCount = 0;

      for (const item of validation.levels) {
        const dupTitle = existingTitles.has(item.title.trim().toLowerCase());
        const dupSlug = item.slug ? existingSlugs.has(item.slug.trim().toLowerCase()) : false;
        if (skipDuplicates && (dupTitle || dupSlug)) {
          skippedCount += 1;
          continue;
        }
        toImport.push(item);
      }

      setProgress(45);

      if (toImport.length === 0) {
        setProgress(100);
        setSummary({
          importedCount: 0,
          skippedCount,
          courseTitle: selectedCourse.title,
          errors: [],
        });
        return;
      }

      const res = await addLevels(selectedCourse.id, toImport);
      setProgress(100);

      setSummary({
        importedCount: res.success ? toImport.length : 0,
        skippedCount,
        courseTitle: selectedCourse.title,
        errors: res.success ? [] : [res.message],
      });
    } catch (err) {
      setSummary({
        importedCount: 0,
        skippedCount: 0,
        courseTitle: selectedCourse.title,
        errors: [err instanceof Error ? err.message : 'Unexpected import error.'],
      });
    } finally {
      setImporting(false);
    }
  };

  const handleExportAll = () => {
    downloadJsonFile(`codehub-all-courses-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      schemaVersion: 1,
      totalCourses: courses.length,
      courses: courses.map(buildCourseExport),
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
            <IconImportExport className="text-neon-cyan" width={26} height={26} />
            <span>{tr('JSON Import / Export', 'JSON Импорт / Экспорт', 'JSON Import / Export')}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {tr(
              'Ko‘plab dars va testlarni JSON fayl orqali bir vaqtda yuklang yoki zaxira sifatida eksport qiling.',
              'Массово загружайте уроки и тесты из JSON или экспортируйте курсы для резервного копирования.',
              'Bulk import validated lessons and tests via JSON using courseStore.addLevels(), or export full backups.',
            )}
          </p>
        </div>

        <div className="flex rounded-xl border border-white/10 bg-[#0a0f24] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('import')}
            className={`rounded-lg px-4 py-2 transition ${tab === 'import' ? 'bg-neon-blue/25 text-neon-cyan' : 'text-slate-400 hover:text-white'}`}
          >
            {tr('Import', 'Импорт', 'Import')}
          </button>
          <button
            type="button"
            onClick={() => setTab('export')}
            className={`rounded-lg px-4 py-2 transition ${tab === 'export' ? 'bg-neon-blue/25 text-neon-cyan' : 'text-slate-400 hover:text-white'}`}
          >
            {tr('Export', 'Экспорт', 'Export')}
          </button>
        </div>
      </div>

      {tab === 'import' ? (
        <div className="space-y-5">
          {/* Step 1: Course & Upload */}
          <div className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="space-y-1.5 text-xs">
                <span className="font-semibold text-slate-200">{tr('Qaysi kursga import qilinsin?', 'Целевой курс', 'Destination course')}</span>
                <select
                  value={selectedCourse?.id || ''}
                  onChange={e => setTargetCourseId(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white focus:border-neon-cyan focus:outline-none"
                >
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {formatText(c.translations?.[language]?.title || c.title)} ({c.levels.length} items)
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col justify-end gap-2">
                <div className="flex flex-wrap gap-2">
                  <label className="cursor-pointer rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-4 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95">
                    {tr('JSON fayl tanlash', 'Выбрать JSON файл', 'Upload JSON file')}
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="sr-only"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) void handleFileUpload(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleValidate(JSON.stringify(SAMPLE_IMPORT_JSON, null, 2))}
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    {tr('Namuna yuklash', 'Загрузить пример', 'Load sample')}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadJsonFile('codehub-sample-import.json', SAMPLE_IMPORT_JSON)}
                    className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    {tr('Namunani yuklab olish', 'Скачать шаблон', 'Download template')}
                  </button>
                </div>
              </div>
            </div>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-slate-200">{tr('Yoki JSON matnini joylashtiring', 'Или вставьте JSON', 'Or paste JSON directly')}</span>
              <textarea
                rows={10}
                spellCheck={false}
                value={rawJson}
                onChange={e => handleValidate(e.target.value)}
                placeholder='[ { "kind": "lesson", "title": "...", "theory": "..." } ]'
                className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 font-mono text-xs text-emerald-200 placeholder:text-slate-600 focus:border-neon-cyan focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={skipDuplicates}
                onChange={e => setSkipDuplicates(e.target.checked)}
              />
              {tr(
                'Takroriy dars va testlarni o‘tkazib yuborish (sarlavha yoki slug bo‘yicha)',
                'Пропускать дубликаты (по названию или slug)',
                'Skip duplicates already present in the destination course (by title or slug)',
              )}
            </label>
          </div>

          {/* Validation Output */}
          {validation && (
            <div className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold font-mono ${
                      validation.valid
                        ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
                    }`}
                  >
                    {validation.valid ? tr('VALID', 'ВАЛИДНО', 'VALID') : tr('XATOLIK', 'ОШИБКА', 'INVALID')}
                  </span>
                  <span className="text-xs text-slate-400">
                    {tr('Format:', 'Формат:', 'Format:')} <code className="text-neon-cyan">{validation.format}</code> ·{' '}
                    {validation.levels.length} {tr('ta element', 'эл.', 'items')}
                  </span>
                </div>

                {validation.valid && (
                  <button
                    type="button"
                    disabled={importing || !selectedCourse}
                    onClick={() => void handleImport()}
                    className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                  >
                    {importing
                      ? tr('Import qilinmoqda...', 'Импорт...', 'Importing...')
                      : tr(`Import qilish (${validation.levels.length})`, `Импортировать (${validation.levels.length})`, `Import ${validation.levels.length} items`)}
                  </button>
                )}
              </div>

              {validation.errors.length > 0 && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200 space-y-1">
                  <p className="font-bold">{tr('Validatsiya xatolari:', 'Ошибки валидации:', 'Validation errors:')}</p>
                  <ul className="list-disc pl-5 space-y-0.5 font-mono text-[11px]">
                    {validation.errors.map((err, idx) => <li key={idx}>{err}</li>)}
                  </ul>
                </div>
              )}

              {validation.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-1">
                  <p className="font-bold">{tr('Ogohlantirishlar:', 'Предупреждения:', 'Warnings:')}</p>
                  <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                    {validation.warnings.map((warn, idx) => <li key={idx}>{warn}</li>)}
                  </ul>
                </div>
              )}

              {validation.levels.length > 0 && (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  <p className="text-xs font-semibold text-slate-300">{tr('Import oldidan ko‘rinish:', 'Предпросмотр:', 'Import preview:')}</p>
                  {validation.levels.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{idx + 1}. {item.title}</p>
                        <p className="truncate text-[11px] text-slate-400">{item.description || '—'}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.quiz && item.quiz.length > 0 && (
                          <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300">
                            {item.quiz.length} Q
                          </span>
                        )}
                        <span className="rounded-full bg-neon-cyan/10 px-2.5 py-0.5 text-[10px] font-mono uppercase text-neon-cyan">
                          {item.kind || 'lesson'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {importing && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-neon-cyan transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              )}

              {summary && (
                <div
                  className={`rounded-xl border p-4 text-xs space-y-1 ${
                    summary.errors.length > 0
                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  }`}
                >
                  <p className="font-bold">{tr('Import natijasi:', 'Итог импорта:', 'Import summary:')}</p>
                  <p>
                    {tr('Kurs:', 'Курс:', 'Course:')} <strong>{summary.courseTitle}</strong> ·{' '}
                    {tr('Qo‘shildi:', 'Добавлено:', 'Imported:')} <strong>{summary.importedCount}</strong> ·{' '}
                    {tr('O‘tkazib yuborildi:', 'Пропущено:', 'Skipped duplicates:')} <strong>{summary.skippedCount}</strong>
                  </p>
                  {summary.errors.map((err, i) => <p key={i} className="text-rose-300">{err}</p>)}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="admin-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5">
            <div>
              <h2 className="text-sm font-bold text-white">{tr('Barcha kurslarni eksport qilish', 'Экспорт всех курсов', 'Export all courses')}</h2>
              <p className="text-xs text-slate-400">
                {courses.length} {tr('ta kurs, barcha dars va testlar bilan bitta JSON faylda.', 'курсов со всеми уроками и тестами в одном JSON файле.', 'courses with all lessons, tests, and translations in one JSON bundle.')}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportAll}
              disabled={courses.length === 0}
              className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-5 py-2.5 text-xs font-bold text-white disabled:opacity-40"
            >
              {tr('Barchasini yuklab olish (JSON)', 'Скачать всё (JSON)', 'Download full backup')}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {courses.map(course => (
              <div key={course.id} className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">{formatText(course.translations?.[language]?.title || course.title)}</h3>
                    <p className="text-[11px] text-slate-400">
                      {course.levels.filter(l => l.kind !== 'test').length} {tr('dars', 'уроков', 'lessons')} ·{' '}
                      {course.levels.filter(l => l.kind === 'test').length} {tr('test', 'тестов', 'tests')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadJsonFile(`course-${course.slug}.json`, buildCourseExport(course))}
                    className="rounded-lg border border-neon-cyan/30 bg-neon-cyan/10 px-3 py-1.5 text-xs font-semibold text-neon-cyan hover:bg-neon-cyan/20"
                  >
                    {tr('Kurs JSON', 'JSON курса', 'Export course')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      downloadJsonFile(
                        `course-${course.slug}-tests.json`,
                        course.levels.filter(l => l.kind === 'test'),
                      )
                    }
                    className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10"
                  >
                    {tr('Faqat testlar', 'Только тесты', 'Tests only')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadJsonFile(
                        `course-${course.slug}-lessons.json`,
                        course.levels.filter(l => l.kind !== 'test'),
                      )
                    }
                    className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10"
                  >
                    {tr('Faqat darslar', 'Только уроки', 'Lessons only')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
