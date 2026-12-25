'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/components/providers';
import { useCourseStore, LevelItem } from '@/store/courseStore';
import { getSupabase } from '@/lib/supabase';
import { LessonContent } from '@/components/lesson/LessonContent';
import { IconSparkles } from '@/lib/admin/icons';

interface GeneratedDraft {
  title: string;
  description: string;
  theory: string;
  codeExamples: Array<{ title: string; code: string; explanation: string }>;
  practicalExercise: { instructions: string; tasks: string[] };
  starterCode: string;
  additionalTasks: string[];
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export default function AdminAiGeneratorPage() {
  const { tr, formatText } = useI18n();
  const { courses, addLevels } = useCourseStore();

  // Form state
  const [targetCourseId, setTargetCourseId] = useState('');
  const [programmingLanguage, setProgrammingLanguage] = useState('JavaScript');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [contentLanguage, setContentLanguage] = useState<'uz' | 'ru' | 'en'>('uz');
  const [complexity, setComplexity] = useState<'concise' | 'standard' | 'deep'>('standard');
  const [questionCount, setQuestionCount] = useState(6);

  // Workflow state
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [providerUsed, setProviderUsed] = useState<string | null>(null);
  const [draft, setDraft] = useState<GeneratedDraft | null>(null);
  const [approved, setApproved] = useState(false);
  const [activeTab, setActiveTab] = useState<'lesson' | 'examples' | 'exercise' | 'quiz'>('lesson');
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false);
  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const selectedCourse = courses.find(c => c.id === targetCourseId) || courses[0] || null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setNotice({ text: tr('Mavzuni kiriting.', 'Введите тему.', 'Please enter a topic.'), type: 'error' });
      return;
    }

    setGenerating(true);
    setApproved(false);
    setNotice(null);

    try {
      const { data: sessionData } = await getSupabase().auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error(tr('Qayta tizimga kiring.', 'Войдите снова.', 'Please sign in again.'));

      const response = await fetch('/api/admin/ai/generate-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          programmingLanguage,
          topic: topic.trim(),
          difficulty,
          contentLanguage,
          complexity,
          questionCount,
        }),
      });

      const result = await response.json() as {
        provider?: string;
        content?: GeneratedDraft;
        error?: string;
      };

      if (!response.ok || !result.content) {
        throw new Error(result.error || tr('AI kontent yarata olmadi.', 'Не удалось сгенерировать контент.', 'Failed to generate AI content.'));
      }

      setDraft(result.content);
      setProviderUsed(result.provider || null);
      setActiveTab('lesson');
      setNotice({
        text: tr(
          'Kontent yaratildi! Saqlashdan oldin ko‘rib chiqing va tahrirlang.',
          'Контент сгенерирован! Проверьте и отредактируйте перед сохранением.',
          'Content generated! Review and edit before approving and saving to Supabase.',
        ),
        type: 'success',
      });
    } catch (err) {
      setNotice({
        text: err instanceof Error ? err.message : 'Generation failed.',
        type: 'error',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveToCourse = async (publish: boolean) => {
    if (!draft || !selectedCourse) return;
    if (!approved) {
      setNotice({
        text: tr(
          'Avval AI kontentini ko‘rib chiqib, tasdiqlash belgisini yoqing.',
          'Сначала отметьте подтверждение после проверки контента.',
          'Please check the approval box after reviewing the generated content.',
        ),
        type: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      const examplesMd = draft.codeExamples.length
        ? '\n\n## Code Examples\n\n' +
          draft.codeExamples
            .map(ex => `### ${ex.title}\n\n\`\`\`${programmingLanguage.toLowerCase()}\n${ex.code}\n\`\`\`\n\n${ex.explanation}`)
            .join('\n\n')
        : '';

      const bonusMd = draft.additionalTasks.length
        ? '\n\n## Additional Learning Tasks\n\n' + draft.additionalTasks.map(t => `- ${t}`).join('\n')
        : '';

      const editorLang = (() => {
        const lower = programmingLanguage.toLowerCase();
        if (lower.includes('css')) return 'css' as const;
        if (lower.includes('js') || lower.includes('javascript')) return 'javascript' as const;
        return 'html' as const;
      })();

      const lessonItem: Omit<LevelItem, 'id'> = {
        kind: 'lesson',
        levelIndex: selectedCourse.levels.length,
        orderIndex: selectedCourse.levels.length,
        title: draft.title,
        description: draft.description,
        theory: `${draft.theory}${examplesMd}${bonusMd}`,
        editorLanguage: editorLang,
        starterCode: draft.starterCode,
        difficulty,
        isDraft: !publish,
        exercise: draft.practicalExercise.instructions
          ? {
              instructions: [
                draft.practicalExercise.instructions,
                ...draft.practicalExercise.tasks.map((t, i) => `${i + 1}. ${t}`),
              ].join('\n'),
              checks: [],
            }
          : null,
        translations: {
          [contentLanguage]: {
            title: draft.title,
            description: draft.description,
            theory: `${draft.theory}${examplesMd}${bonusMd}`,
          },
        },
      };

      const items: Omit<LevelItem, 'id'>[] = [lessonItem];

      if (draft.quiz.length > 0) {
        items.push({
          kind: 'test',
          levelIndex: selectedCourse.levels.length + 1,
          orderIndex: selectedCourse.levels.length + 1,
          title: `${draft.title} — Test`,
          description: draft.description,
          difficulty,
          isDraft: !publish,
          exercise: null,
          quiz: draft.quiz.map((q, idx) => ({
            id: `ai-q-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
          })),
        });
      }

      const res = await addLevels(selectedCourse.id, items);
      setNotice({
        text: res.success
          ? tr(
              publish ? 'Dars va test Supabase’ga chop etildi!' : 'Dars va test qoralama sifatida saqlandi!',
              publish ? 'Урок и тест опубликованы в Supabase!' : 'Урок и тест сохранены как черновики!',
              publish ? 'Lesson & test approved and published to Supabase!' : 'Lesson & test saved as drafts in Supabase!',
            )
          : res.message,
        type: res.success ? 'success' : 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
            <IconSparkles className="text-violet-400" width={26} height={26} />
            <span>{tr('AI Kontent Generator', 'AI Генератор контента', 'AI Content Generator')}</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {tr(
              'Jarayon: Yaratish → Ko‘rish → Tahrirlash → Tasdiqlash → Saqlash → Chop etish.',
              'Процесс: Генерация → Просмотр → Правка → Одобрение → Сохранение → Публикация.',
              'Workflow: Generate → Preview → Edit → Approve → Save to Supabase → Publish.',
            )}
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="rounded-xl border border-violet-400/30 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 w-fit"
        >
          {tr('API kalitlarni sozlash', 'Настроить API ключи', 'Configure AI keys')}
        </Link>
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

      {/* Input Form */}
      <form onSubmit={handleGenerate} className="admin-card rounded-2xl border border-white/10 bg-[#0a0f24]/80 p-5 space-y-4 text-xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Dasturlash tili', 'Язык программирования', 'Programming language')}</span>
            <select
              value={programmingLanguage}
              onChange={e => setProgrammingLanguage(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              <option value="HTML">HTML</option>
              <option value="CSS">CSS</option>
              <option value="JavaScript">JavaScript</option>
              <option value="TypeScript">TypeScript</option>
              <option value="Python">Python</option>
              <option value="React">React</option>
              <option value="SQL">SQL</option>
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300 sm:col-span-1 lg:col-span-2">
            <span className="font-semibold">{tr('Mavzu', 'Тема урока', 'Topic')} *</span>
            <input
              required
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="e.g. JavaScript Array Methods (map, filter, reduce)"
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Qiyinlik darajasi', 'Сложность', 'Difficulty')}</span>
            <select
              value={difficulty}
              onChange={e => setDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              <option value="beginner">{tr('Boşlanğiç', 'Начальный', 'Beginner')}</option>
              <option value="intermediate">{tr('Örta', 'Средний', 'Intermediate')}</option>
              <option value="advanced">{tr('Yuqori', 'Продвинутый', 'Advanced')}</option>
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Kontent tili', 'Язык контента', 'Content language')}</span>
            <select
              value={contentLanguage}
              onChange={e => setContentLanguage(e.target.value as 'uz' | 'ru' | 'en')}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              <option value="uz">Özbekça (UZ)</option>
              <option value="ru">Русский (RU)</option>
              <option value="en">English (EN)</option>
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Batafsillik', 'Детализация', 'Complexity')}</span>
            <select
              value={complexity}
              onChange={e => setComplexity(e.target.value as 'concise' | 'standard' | 'deep')}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              <option value="concise">{tr('Qisqa va aniq', 'Кратко', 'Concise')}</option>
              <option value="standard">{tr('Standart', 'Стандартный', 'Standard')}</option>
              <option value="deep">{tr('Chuqur tahlil', 'Подробный', 'Deep dive')}</option>
            </select>
          </label>

          <label className="space-y-1.5 text-slate-300">
            <span className="font-semibold">{tr('Test savollari soni', 'Кол-во вопросов', 'Quiz questions')} (5–10)</span>
            <input
              type="number"
              min={5}
              max={10}
              value={questionCount}
              onChange={e => setQuestionCount(Math.min(10, Math.max(5, Number(e.target.value) || 5)))}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            />
          </label>

          <label className="space-y-1.5 text-slate-300 sm:col-span-1 lg:col-span-2">
            <span className="font-semibold">{tr('Saqlash uchun kurs', 'Целевой курс', 'Destination course')}</span>
            <select
              value={selectedCourse?.id || ''}
              onChange={e => setTargetCourseId(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060914] px-3 py-2.5 text-white"
            >
              {courses.map(c => (
                <option key={c.id} value={c.id}>{formatText(c.title)}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <p className="text-[11px] text-slate-400">
            {tr(
              'AI tomonidan yaratilgan kontent avtomatik chop etilmaydi. API kalitlar serverda xavfsiz saqlanadi.',
              'Сгенерированный контент НЕ публикуется автоматически. API-ключи остаются на сервере.',
              'AI-generated content is never auto-published. API keys remain encrypted server-side.',
            )}
          </p>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-500/20 disabled:opacity-50"
          >
            <IconSparkles width={14} height={14} />
            <span>{generating ? tr('Yaratilmoqda...', 'Генерация...', 'Generating...') : tr('AI bilan yaratish', 'Сгенерировать', 'Generate draft')}</span>
          </button>
        </div>
      </form>

      {/* Review & Edit Stage */}
      {draft && (
        <div className="admin-card rounded-2xl border border-violet-400/30 bg-[#0a0f24]/90 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h2 className="text-base font-bold text-white">{tr('Ko‘rib chiqish va tahrirlash', 'Проверка и редактирование', 'Preview & Edit Generated Draft')}</h2>
              {providerUsed && (
                <p className="text-[11px] text-violet-300 font-mono uppercase">
                  Provider: {providerUsed} · {draft.quiz.length} quiz questions
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['lesson', 'examples', 'exercise', 'quiz'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setActiveTab(t)}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    activeTab === t ? 'bg-violet-500/25 text-violet-200 border border-violet-400/40' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t === 'lesson' ? tr('Nazariya', 'Теория', 'Theory') : t === 'examples' ? tr('Misollar', 'Примеры', 'Examples') : t === 'exercise' ? tr('Amaliyot', 'Практика', 'Exercise') : tr('Testlar', 'Тест', 'Quiz')}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'lesson' && (
            <div className="space-y-4 text-xs">
              <input
                value={draft.title}
                onChange={e => setDraft({ ...draft, title: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#060914] px-3.5 py-2.5 text-sm font-bold text-white"
              />
              <textarea
                rows={2}
                value={draft.description}
                onChange={e => setDraft({ ...draft, description: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#060914] px-3.5 py-2 text-white"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowMarkdownPreview(v => !v)}
                  className="text-xs text-neon-cyan hover:underline"
                >
                  {showMarkdownPreview ? tr('Tahrirlashga qaytish', 'Редактировать', 'Edit Markdown') : tr('Ko‘rinishini ochish', 'Предпросмотр', 'Preview Markdown')}
                </button>
              </div>
              {showMarkdownPreview ? (
                <div className="rounded-xl border border-white/10 bg-[#060914] p-4">
                  <LessonContent content={draft.theory} />
                </div>
              ) : (
                <textarea
                  rows={12}
                  value={draft.theory}
                  onChange={e => setDraft({ ...draft, theory: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 font-mono text-xs text-slate-200"
                />
              )}
            </div>
          )}

          {activeTab === 'examples' && (
            <div className="space-y-4 text-xs">
              {draft.codeExamples.map((ex, idx) => (
                <div key={idx} className="rounded-xl border border-white/10 bg-[#060914] p-4 space-y-2">
                  <input
                    value={ex.title}
                    onChange={e => {
                      const next = [...draft.codeExamples];
                      next[idx] = { ...ex, title: e.target.value };
                      setDraft({ ...draft, codeExamples: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] px-3 py-1.5 font-semibold text-white"
                  />
                  <textarea
                    rows={5}
                    value={ex.code}
                    onChange={e => {
                      const next = [...draft.codeExamples];
                      next[idx] = { ...ex, code: e.target.value };
                      setDraft({ ...draft, codeExamples: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] p-2.5 font-mono text-emerald-200"
                  />
                  <textarea
                    rows={2}
                    value={ex.explanation}
                    onChange={e => {
                      const next = [...draft.codeExamples];
                      next[idx] = { ...ex, explanation: e.target.value };
                      setDraft({ ...draft, codeExamples: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] p-2.5 text-slate-300"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'exercise' && (
            <div className="space-y-4 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-300">{tr('Amaliy vazifa yo‘riqnomasi', 'Инструкция к заданию', 'Practical exercise instructions')}</span>
                <textarea
                  rows={4}
                  value={draft.practicalExercise.instructions}
                  onChange={e => setDraft({ ...draft, practicalExercise: { ...draft.practicalExercise, instructions: e.target.value } })}
                  className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-300">{tr('Boshlang‘ich kod (Starter Code)', 'Начальный код', 'Starter code')}</span>
                <textarea
                  rows={6}
                  value={draft.starterCode}
                  onChange={e => setDraft({ ...draft, starterCode: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#060914] p-3 font-mono text-emerald-200"
                />
              </label>
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="space-y-3 text-xs">
              {draft.quiz.map((q, qIdx) => (
                <div key={qIdx} className="rounded-xl border border-white/10 bg-[#060914] p-4 space-y-2">
                  <input
                    value={q.question}
                    onChange={e => {
                      const next = [...draft.quiz];
                      next[qIdx] = { ...q, question: e.target.value };
                      setDraft({ ...draft, quiz: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] px-3 py-2 font-semibold text-white"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`ai-correct-${qIdx}`}
                          checked={q.correctIndex === optIdx}
                          onChange={() => {
                            const next = [...draft.quiz];
                            next[qIdx] = { ...q, correctIndex: optIdx };
                            setDraft({ ...draft, quiz: next });
                          }}
                        />
                        <input
                          value={opt}
                          onChange={e => {
                            const next = [...draft.quiz];
                            const opts = [...q.options];
                            opts[optIdx] = e.target.value;
                            next[qIdx] = { ...q, options: opts };
                            setDraft({ ...draft, quiz: next });
                          }}
                          className="flex-1 rounded-lg border border-white/10 bg-[#0a0f24] px-2.5 py-1.5 text-white"
                        />
                      </div>
                    ))}
                  </div>
                  <input
                    value={q.explanation}
                    onChange={e => {
                      const next = [...draft.quiz];
                      next[qIdx] = { ...q, explanation: e.target.value };
                      setDraft({ ...draft, quiz: next });
                    }}
                    className="w-full rounded-lg border border-white/10 bg-[#0a0f24] px-3 py-1.5 text-slate-300"
                    placeholder="Explanation..."
                  />
                </div>
              ))}
            </div>
          )}

          {/* Approval Bar */}
          <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={approved}
                onChange={e => setApproved(e.target.checked)}
              />
              <span>
                {tr(
                  'Men kontentni ko‘rib chiqdim va saqlashni tasdiqlayman.',
                  'Я проверил контент и подтверждаю сохранение.',
                  'I reviewed this generated content and approve saving it.',
                )}
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!approved || saving || !selectedCourse}
                onClick={() => void handleSaveToCourse(false)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
              >
                {tr('Qoralama saqlash', 'Сохранить черновик', 'Save as draft')}
              </button>
              <button
                type="button"
                disabled={!approved || saving || !selectedCourse}
                onClick={() => void handleSaveToCourse(true)}
                className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2 text-xs font-bold text-white shadow-md disabled:opacity-40"
              >
                {saving ? tr('Saqlanmoqda...', 'Сохранение...', 'Saving...') : tr('Tasdiqlash va chop etish', 'Опубликовать в Supabase', 'Approve & Publish')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
