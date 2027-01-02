'use client';

import { useMemo, useState } from 'react';
import { useI18n } from '@/components/ui/providers';
import { useCourseStore, LevelItem, QuizQuestion } from '@/store/courseStore';
import { downloadJsonFile } from '@/lib/admin/jsonSchema';
import { IconPlus, IconSearch, IconTests } from '@/lib/admin/icons';

function emptyQuestion(): QuizQuestion {
  return {
    id: crypto.randomUUID(),
    question: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
  };
}

export default function AdminTestsPage() {
  const { tr, language, formatText } = useI18n();
  const { courses, addLevel, updateLevel, deleteLevel } = useCourseStore();

  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<{ courseId: string; test: LevelItem } | null>(null);
  const [previewing, setPreviewing] = useState<{ courseTitle: string; test: LevelItem } | null>(null);

  // Form state
  const [targetCourseId, setTargetCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [questions, setQuestions] = useState<QuizQuestion[]>([emptyQuestion()]);
  const [saving, setSaving] = useState(false);

  const allTests = useMemo(() => {
    return courses.flatMap(course =>
      (course.levels || [])
        .filter(level => level.kind === 'test')
        .map(test => ({ course, test })),
    );
  }, [courses]);

  const filteredTests = useMemo(() => {
    return allTests.filter(({ course, test }) => {
      if (courseFilter !== 'all' && course.id !== courseFilter) return false;
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return (
        test.title.toLowerCase().includes(q) ||
        course.title.toLowerCase().includes(q)
      );
    });
  }, [allTests, courseFilter, searchTerm]);

  const openCreateModal = () => {
    setEditing(null);
    setTargetCourseId(courses[0]?.id || '');
    setTitle('');
    setDescription('');
    setDifficulty('beginner');
    setQuestions([emptyQuestion(), emptyQuestion(), emptyQuestion(), emptyQuestion(), emptyQuestion()]);
    setModalOpen(true);
  };

  const openEditModal = (courseId: string, test: LevelItem) => {
    setEditing({ courseId, test });
    setTargetCourseId(courseId);
    setTitle(test.title);
    setDescription(test.description || '');
    setDifficulty(test.difficulty || 'beginner');
    setQuestions(
      (test.quiz || []).length > 0
        ? (test.quiz || []).map(q => ({ ...q, id: q.id || crypto.randomUUID(), options: [...q.options] }))
        : [emptyQuestion()],
    );
    setModalOpen(true);
  };

  const updateQuestion = (id: string, updates: Partial<QuizQuestion>) => {
    setQuestions(prev => prev.map(q => (q.id === id ? { ...q, ...updates } : q)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetCourseId) {
      setNotice({ text: tr('Kursni tanlang.', 'Выберите курс.', 'Select a course.'), type: 'error' });
      return;
    }
    if (!title.trim()) {
      setNotice({ text: tr('Test sarlavhasini kiriting.', 'Введите название теста.', 'Enter a test title.'), type: 'error' });
      return;
    }
    const invalid = questions.some(
      q =>
        !q.question.trim() ||
        q.options.length !== 4 ||
        q.options.some(opt => !opt.trim()) ||
        !Number.isInteger(q.correctIndex) ||
        q.correctIndex < 0 ||
        q.correctIndex > 3,
    );
    if (questions.length === 0 || invalid) {
      setNotice({
        text: tr(
          'Har bir savol matni, 4 ta javob varianti va to‘g‘ri javob to‘ldirilishi shart.',
          'Заполните текст каждого вопроса, все 4 варианта ответа и выберите правильный.',
          'Every question must have text, 4 non-empty options, and a valid correct answer.',
        ),
        type: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      const course = courses.find(c => c.id === targetCourseId);
      if (!course) throw new Error('Course not found.');

      const payload: Partial<LevelItem> = {
        kind: 'test',
        title: title.trim(),
        description: description.trim(),
        difficulty,
        quiz: questions.map(q => ({
          id: q.id,
          question: q.question.trim(),
          options: q.options.map(o => o.trim()),
          correctIndex: q.correctIndex,
          ...(q.explanation?.trim() ? { explanation: q.explanation.trim() } : {}),
        })),
        exercise: null,
      };

      const res = editing
        ? await updateLevel(editing.courseId, editing.test.id, payload)
        : await addLevel(targetCourseId, {
            ...payload,
            title: title.trim(),
            description: description.trim(),
            levelIndex: course.levels.length,
            orderIndex: course.levels.length,
          } as Omit<LevelItem, 'id'>);

      setNotice({
        text: res.success
          ? tr('Test Supabase bazasiga saqlandi.', 'Тест сохранён в Supabase.', 'Test saved to Supabase.')
          : res.message,
        type: res.success ? 'success' : 'error',
      });
      if (res.success) setModalOpen(false);
    } finally {
      setSaving(false);
      setTimeout(() => setNotice(null), 3500);
    }
  };

  const handleDelete = async (courseId: string, testId: string, testTitle: string) => {
    if (!confirm(tr(`"${testTitle}" testini o‘chirmoqchimisiz?`, `Удалить тест «${testTitle}»?`, `Delete test "${testTitle}"?`))) return;
    const res = await deleteLevel(courseId, testId);
    setNotice({ text: res.message, type: res.success ? 'success' : 'error' });
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
            <IconTests className="text-amber-400" width={26} height={26} />
            <span>{tr('Testlar boshqaruvi', 'Управление тестами', 'Test Management')}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {tr('Har bir kurs uchun ko‘p variantli testlar yarating, tahrirlang va tekshiring.', 'Создавайте, редактируйте и проверяйте тесты с выбором ответа для каждого курса.', 'Create, edit, preview, and validate multiple-choice tests across all courses.')}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={courses.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-neon-blue/20 disabled:opacity-40 w-fit"
        >
          <IconPlus width={15} height={15} />
          <span>{tr('Yangi test yaratish', 'Создать тест', 'Create test')}</span>
        </button>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${
            notice.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <IconSearch className="absolute left-3 top-2.5 text-slate-500" width={15} height={15} />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={tr('Test yoki kurs bo‘yicha qidirish...', 'Поиск по тесту или курсу...', 'Search tests or courses...')}
            className="w-full rounded-xl border border-white/10 bg-[#0a0f24] py-2.5 pl-9 pr-4 text-xs text-white placeholder-slate-500 focus:border-neon-cyan/50 focus:outline-none"
          />
        </div>
        <select
          value={courseFilter}
          onChange={e => setCourseFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0a0f24] px-3 py-2.5 text-xs text-white focus:border-neon-cyan focus:outline-none"
        >
          <option value="all">{tr('Barcha kurslar', 'Все курсы', 'All courses')} ({allTests.length})</option>
          {courses.map(c => (
            <option key={c.id} value={c.id}>
              {formatText(c.translations?.[language]?.title || c.title)} ({c.levels.filter(l => l.kind === 'test').length})
            </option>
          ))}
        </select>
      </div>

      {/* Tests List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredTests.map(({ course, test }) => (
          <div
            key={`${course.id}-${test.id}`}
            className="admin-card flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 hover:border-white/20 transition"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="rounded-lg bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-mono font-bold text-amber-300">
                  {test.quiz?.length || 0} {tr('savol', 'вопр.', 'questions')}
                </span>
                <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-mono uppercase text-slate-400">
                  {test.difficulty || course.difficulty}
                </span>
              </div>
              <h3 className="text-sm font-bold text-white">{formatText(test.title)}</h3>
              <p className="mt-1 text-[11px] text-neon-cyan">
                {formatText(course.translations?.[language]?.title || course.title)}
              </p>
              {test.description && (
                <p className="mt-2 line-clamp-2 text-xs text-slate-400">{formatText(test.description)}</p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => setPreviewing({ courseTitle: course.title, test })}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10"
              >
                {tr('Ko‘rish', 'Обзор', 'Preview')}
              </button>
              <button
                type="button"
                onClick={() => downloadJsonFile(`test-${test.slug || test.id}.json`, test)}
                className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-2.5 py-1.5 text-xs text-cyan-300 hover:bg-cyan-500/20"
              >
                JSON
              </button>
              <button
                type="button"
                onClick={() => openEditModal(course.id, test)}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10"
              >
                {tr('Tahrirlash', 'Изменить', 'Edit')}
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(course.id, test.id, test.title)}
                className="ml-auto rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
              >
                {tr('O‘chirish', 'Удалить', 'Delete')}
              </button>
            </div>
          </div>
        ))}
        {filteredTests.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-white/10 p-10 text-center text-xs text-slate-400">
            {tr('Testlar topilmadi. Birinchi testni yarating!', 'Тесты не найдены. Создайте первый тест!', 'No tests found. Create your first test!')}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <div className="my-4 w-full max-w-3xl rounded-2xl border border-white/15 bg-[#0d132b] p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
              <h2 className="text-base font-bold text-white">
                {editing ? tr('Testni tahrirlash', 'Редактировать тест', 'Edit test') : tr('Yangi test yaratish', 'Создать тест', 'Create test')}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-slate-300">
                  <span className="font-medium">{tr('Kurs', 'Курс', 'Course')} *</span>
                  <select
                    value={targetCourseId}
                    onChange={e => setTargetCourseId(e.target.value)}
                    disabled={Boolean(editing)}
                    className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white disabled:opacity-60"
                  >
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>{formatText(c.title)}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-slate-300">
                  <span className="font-medium">{tr('Qiyinlik darajasi', 'Сложность', 'Difficulty')}</span>
                  <select
                    value={difficulty}
                    onChange={e => setDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                    className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white"
                  >
                    <option value="beginner">{tr('Boshlang‘ich', 'Начальный', 'Beginner')}</option>
                    <option value="intermediate">{tr('O‘rta', 'Средний', 'Intermediate')}</option>
                    <option value="advanced">{tr('Yuqori', 'Продвинутый', 'Advanced')}</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-slate-300">
                <span className="font-medium">{tr('Test sarlavhasi', 'Название теста', 'Test title')} *</span>
                <input
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Masalan: JavaScript Arrays — Test"
                  className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none"
                />
              </label>

              <label className="block space-y-1 text-slate-300">
                <span className="font-medium">{tr('Tavsif', 'Описание', 'Description')}</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2 text-white focus:border-neon-cyan focus:outline-none"
                />
              </label>

              <div className="space-y-3 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-white">{tr('Savollar', 'Вопросы', 'Questions')} ({questions.length}/15)</h3>
                    <p className="text-[10px] text-slate-400">
                      {tr('Tavsiya: 5–10 ta savol. Har birida 4 ta variant.', 'Рекомендуется: 5–10 вопросов по 4 варианта ответа.', 'Recommended: 5–10 questions with 4 answer options each.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={questions.length >= 15}
                    onClick={() => setQuestions(prev => [...prev, emptyQuestion()])}
                    className="rounded-lg border border-neon-cyan/30 bg-neon-cyan/10 px-3 py-1.5 text-xs font-semibold text-neon-cyan disabled:opacity-40"
                  >
                    + {tr('Savol qo‘shish', 'Добавить вопрос', 'Add question')}
                  </button>
                </div>

                {questions.length < 5 && (
                  <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                    {tr('Hozircha 5 tadan kam savol bor.', 'Сейчас меньше 5 вопросов.', 'Currently fewer than 5 questions (5–10 recommended).')}
                  </p>
                )}

                <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
                  {questions.map((q, qIdx) => (
                    <fieldset key={q.id} className="space-y-2.5 rounded-xl border border-white/10 bg-black/15 p-3.5">
                      <div className="flex items-center justify-between">
                        <legend className="font-semibold text-neon-cyan">#{qIdx + 1}</legend>
                        <button
                          type="button"
                          onClick={() => setQuestions(prev => prev.filter(item => item.id !== q.id))}
                          disabled={questions.length <= 1}
                          className="text-[10px] text-rose-300 disabled:opacity-30"
                        >
                          {tr('O‘chirish', 'Удалить', 'Remove')}
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={q.question}
                        onChange={e => updateQuestion(q.id, { question: e.target.value })}
                        placeholder={tr('Savol matni...', 'Текст вопроса...', 'Question text...')}
                        className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-2 text-white"
                      />
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${q.id}`}
                              checked={q.correctIndex === optIdx}
                              onChange={() => updateQuestion(q.id, { correctIndex: optIdx })}
                              title={tr('To‘g‘ri javob', 'Правильный ответ', 'Correct answer')}
                            />
                            <input
                              required
                              value={opt}
                              onChange={e => {
                                const options = [...q.options];
                                options[optIdx] = e.target.value;
                                updateQuestion(q.id, { options });
                              }}
                              placeholder={`${tr('Variant', 'Вариант', 'Option')} ${optIdx + 1}`}
                              className="flex-1 rounded-lg border border-white/10 bg-[#060914] px-2.5 py-1.5 text-white"
                            />
                          </div>
                        ))}
                      </div>
                      <input
                        value={q.explanation || ''}
                        onChange={e => updateQuestion(q.id, { explanation: e.target.value })}
                        placeholder={tr('To‘g‘ri javob izohi (ixtiyoriy)', 'Пояснение к правильному ответу (необязательно)', 'Explanation for the correct answer (optional)')}
                        className="w-full rounded-lg border border-white/10 bg-[#060914] px-3 py-1.5 text-white"
                      />
                    </fieldset>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-slate-300">
                  {tr('Bekor qilish', 'Отмена', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple px-5 py-2 font-bold text-white disabled:opacity-50"
                >
                  {saving ? tr('Saqlanmoqda...', 'Сохранение...', 'Saving...') : tr('Saqlash', 'Сохранить', 'Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0d132b] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="text-base font-bold text-white">{previewing.test.title}</h2>
                <p className="text-xs text-neon-cyan">{previewing.courseTitle}</p>
              </div>
              <button type="button" onClick={() => setPreviewing(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-3">
              {(previewing.test.quiz || []).map((q, idx) => (
                <div key={q.id} className="rounded-xl border border-white/10 bg-[#0a0f24] p-4 space-y-2 text-xs">
                  <p className="font-semibold text-white">{idx + 1}. {q.question}</p>
                  <ul className="space-y-1">
                    {q.options.map((opt, optIdx) => (
                      <li
                        key={optIdx}
                        className={`rounded-lg px-3 py-1.5 ${
                          optIdx === q.correctIndex
                            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold'
                            : 'bg-white/[0.03] text-slate-300'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}. {opt}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && <p className="pt-1 text-[11px] text-slate-400">💡 {q.explanation}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
