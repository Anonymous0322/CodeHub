'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { LessonPlayground } from '@/components/lesson/LessonPlayground';
import { useAuthStore } from '@/store/authStore';
import { DailyChallengeResult, useDailyChallengeStore } from '@/store/dailyChallengeStore';
import { LessonExercise } from '@/store/courseStore';
import { useI18n } from '@/components/ui/providers';

interface Challenge {
  id: string;
  title: string;
  description: string;
  instructions: string;
  starterCode: string;
  checks: LessonExercise['checks'];
}

const challenges: Challenge[] = [
  {
    id: 'hello-heading',
    title: 'Salom sarlavhasi',
    description: 'HTML sarlavhasini o‘zgartirib, sahifada kerakli matn paydo qiling.',
    instructions: 'h1 ichidagi matnni “Salom, CodeHub!” qilib yozing va #intro identifikatorli paragraf qo‘shing.',
    starterCode: '<h1>Bu sarlavhani o‘zgartiring</h1>\n',
    checks: [
      { id: 'heading', label: 'h1 ichida “Salom, CodeHub!” matni bor', selector: 'h1', type: 'text', expected: 'Salom, CodeHub!' },
      { id: 'intro', label: '#intro paragrafi yaratildi', selector: 'p#intro', type: 'element' },
    ],
  },
  {
    id: 'skill-list',
    title: 'Ko‘nikmalar ro‘yxati',
    description: 'Tartibli ro‘yxatga HTML va CSS ko‘nikmalarini kiriting.',
    instructions: 'ul elementiga skills identifikatorini bering. Ichida HTML va CSS so‘zlari yozilgan ro‘yxat bandlari bo‘lsin.',
    starterCode: '<ul id="skills">\n  <li>Ko‘nikmani shu yerga yozing</li>\n</ul>',
    checks: [
      { id: 'list', label: '#skills ro‘yxati mavjud', selector: 'ul#skills', type: 'element' },
      { id: 'html-skill', label: 'Ro‘yxatda HTML bor', selector: '#skills', type: 'text', expected: 'HTML' },
      { id: 'css-skill', label: 'Ro‘yxatda CSS bor', selector: '#skills', type: 'text', expected: 'CSS' },
    ],
  },
  {
    id: 'profile-card',
    title: 'Profil kartasi',
    description: 'Ism va qisqa tanishtiruvdan iborat profil kartasi yarating.',
    instructions: 'profile identifikatorli section yarating. Ichiga h2 sarlavha va “Dasturchi” so‘zi bor paragraf qo‘shing.',
    starterCode: '<section id="profile">\n  <!-- Profil ma’lumotlarini shu yerga qo‘shing -->\n</section>',
    checks: [
      { id: 'section', label: '#profile bo‘limi mavjud', selector: 'section#profile', type: 'element' },
      { id: 'name', label: 'Bo‘limda h2 sarlavha bor', selector: '#profile h2', type: 'element' },
      { id: 'role', label: 'Paragrafda “Dasturchi” so‘zi bor', selector: '#profile p', type: 'text', expected: 'Dasturchi' },
    ],
  },
];

function todayKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function challengeForDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const dayIndex = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  return challenges[((dayIndex % challenges.length) + challenges.length) % challenges.length];
}

export default function DailyChallengePage() {
  const { tr } = useI18n();
  const user = useAuthStore(state => state.currentUser);
  const initialize = useDailyChallengeStore(state => state.initialize);
  const load = useDailyChallengeStore(state => state.load);
  const save = useDailyChallengeStore(state => state.save);
  const [date] = useState(todayKey);
  const challenge = useMemo(() => challengeForDate(date), [date]);
  const [result, setResult] = useState<DailyChallengeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const [focusMode, setFocusMode] = useState(false);
  const challengeText = useMemo(() => {
    if (challenge.id === 'hello-heading') return {
      title: tr('Salom sarlavhasi', 'Заголовок приветствия', 'Greeting heading'),
      description: tr('HTML sarlavhasini o‘zgartirib, sahifada kerakli matn paydo qiling.', 'Измените HTML-заголовок, чтобы на странице появился нужный текст.', 'Edit the HTML heading so the required text appears on the page.'),
      instructions: tr('h1 ichidagi matnni aynan “Salom, CodeHub!” qilib yozing va #intro identifikatorli paragraf qo‘shing.', 'Укажите в h1 точный текст “Salom, CodeHub!” и добавьте абзац с идентификатором #intro.', 'Set the h1 text to exactly “Salom, CodeHub!” and add a paragraph with the #intro identifier.'),
      labels: [tr('h1 ichida “Salom, CodeHub!” matni bor', 'В h1 есть текст “Salom, CodeHub!”', 'h1 contains “Salom, CodeHub!”'), tr('#intro paragrafi yaratildi', 'Создан абзац #intro', '#intro paragraph created')],
    };
    if (challenge.id === 'skill-list') return {
      title: tr('Ko‘nikmalar ro‘yxati', 'Список навыков', 'Skills list'),
      description: tr('Tartibli ro‘yxatga HTML va CSS ko‘nikmalarini kiriting.', 'Добавьте навыки HTML и CSS в упорядоченный список.', 'Add HTML and CSS skills to an ordered list.'),
      instructions: tr('ul elementiga skills identifikatorini bering. Ichida HTML va CSS so‘zlari yozilgan ro‘yxat bandlari bo‘lsin.', 'Добавьте элементу ul идентификатор skills. Внутри должны быть пункты списка со словами HTML и CSS.', 'Give the ul element the id skills. Add list items containing the words HTML and CSS.'),
      labels: [tr('#skills ro‘yxati mavjud', 'Есть список #skills', '#skills list exists'), tr('Ro‘yxatda HTML bor', 'В списке есть HTML', 'List contains HTML'), tr('Ro‘yxatda CSS bor', 'В списке есть CSS', 'List contains CSS')],
    };
    return {
      title: tr('Profil kartasi', 'Карточка профиля', 'Profile card'),
      description: tr('Ism va qisqa tanishtiruvdan iborat profil kartasi yarating.', 'Создайте карточку профиля с именем и кратким описанием.', 'Create a profile card with a name and short introduction.'),
      instructions: tr('profile identifikatorli section yarating. Ichiga h2 sarlavha va “Dasturchi” so‘zi bor paragraf qo‘shing.', 'Создайте section с идентификатором profile. Добавьте заголовок h2 и абзац со словом “Dasturchi”.', 'Create a section with the id profile. Add an h2 heading and a paragraph containing the word “Dasturchi”.'),
      labels: [tr('#profile bo‘limi mavjud', 'Есть раздел #profile', '#profile section exists'), tr('Bo‘limda h2 sarlavha bor', 'В разделе есть заголовок h2', 'Section contains an h2 heading'), tr('Paragrafda “Dasturchi” so‘zi bor', 'В абзаце есть слово “Dasturchi”', 'Paragraph contains “Dasturchi”')],
    };
  }, [challenge.id, tr]);

  useEffect(() => { initialize(user?.id || null); }, [initialize, user?.id]);
  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setResult(null);
      return () => { cancelled = true; };
    }
    setLoading(true);
    load(date, user.id)
      .then(saved => { if (!cancelled) setResult(saved?.challengeId === challenge.id ? saved : null); })
      .catch(() => { if (!cancelled) setError(tr('Kunlik mashq natijasini yuklab bo‘lmadi. Internet va Supabase sozlamalarini tekshiring.', 'Не удалось загрузить результат задания. Проверьте подключение и настройки Supabase.', 'Could not load the daily challenge result. Check your internet connection and Supabase settings.')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [challenge.id, date, load, tr, user]);

  const handleResult = useCallback(async (answer: { passedCount: number; total: number; completed: boolean }) => {
    setError('');
    setSavedMessage('');
    const nextResult: DailyChallengeResult = { date, challengeId: challenge.id, ...answer };
    setResult(nextResult);
    if (!user) return;
    try {
      await save(nextResult, user.id);
      setSavedMessage(tr('Bugungi natija hisobingizga saqlandi.', 'Результат за сегодня сохранён в аккаунте.', 'Today’s result has been saved to your account.'));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Kunlik natijani saqlab bo‘lmadi.', 'Не удалось сохранить результат.', 'Could not save your result.'));
    }
  }, [challenge.id, date, save, user]);

  const exercise = useMemo(() => ({
    instructions: challengeText.instructions,
    checks: challenge.checks.map((check, index) => ({ ...check, label: challengeText.labels[index] || check.label })),
  }), [challenge.checks, challengeText]);
  useEffect(() => {
    document.documentElement.classList.toggle('challenge-focus', focusMode);
    return () => document.documentElement.classList.remove('challenge-focus');
  }, [focusMode]);

  return <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300">{tr('Har kuni ozgina amaliyot', 'Немного практики каждый день', 'A little practice every day')}</p>
        <h1 className="mt-1 font-[Space_Grotesk] text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-3xl">{tr('Kunlik kod mashqi', 'Ежедневное задание по коду', 'Daily coding challenge')}</h1>
        <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">{date} · {tr('Bugungi mashq barcha o‘quvchilar uchun bir xil.', 'Сегодняшнее задание одинаково для всех.', 'Today’s challenge is the same for everyone.')}</p>
      </div>
      <button
        type="button"
        aria-pressed={focusMode}
        onClick={() => setFocusMode(value => !value)}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:border-indigo-400/40 hover:text-slate-900 dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300 dark:shadow-none dark:hover:text-white"
      >
        <span aria-hidden="true">⛶</span>
        {focusMode ? tr('Diqqat rejimidan chiqish', 'Выйти из режима фокусировки', 'Exit focus mode') : tr('Diqqat rejimi', 'Режим фокусировки', 'Focus mode')}
      </button>
    </header>
    {!user && <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-100">{tr('Mashqni sinab ko‘rishingiz mumkin. Natijani saqlash uchun', 'Задание можно попробовать без входа. Чтобы сохранить результат,', 'You can try the challenge without signing in. To save your result,')} <Link href="/auth/login?next=/challenge" className="underline">{tr('tizimga kiring', 'войдите', 'sign in')}</Link>.</p>}
    {loading && <p className="mb-3 text-sm text-slate-600 dark:text-zinc-400">{tr('Natija yuklanmoqda...', 'Загрузка результата...', 'Loading result...')}</p>}
    {result && <p role="status" className="mb-3 inline-flex rounded-full border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs text-indigo-800 dark:border-indigo-400/20 dark:bg-indigo-400/[0.06] dark:text-indigo-200">{tr('Natija:', 'Результат:', 'Result:')} {result.passedCount}/{result.total} {tr('tekshiruv', 'проверок', 'checks')} · {result.completed ? tr('mashq bajarildi', 'задание выполнено', 'challenge completed') : tr('yana urinib ko‘ring', 'попробуйте ещё раз', 'try again')}</p>}
    {savedMessage && <p role="status" className="mb-3 text-sm text-emerald-700 dark:text-emerald-300">{savedMessage}</p>}
    {error && <p role="alert" className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/[0.06] dark:text-amber-200">{error}</p>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(250px,0.72fr)_minmax(0,1.8fr)]">
      <aside className="space-y-3 lg:sticky lg:top-20">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/60 dark:shadow-none">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-700 dark:text-indigo-300">{tr('Kunlik vazifa', 'Задание дня', 'Daily exercise')}</p>
            <span className="rounded-full border border-indigo-300 bg-indigo-50 px-2 py-1 text-[10px] text-indigo-800 dark:border-indigo-400/20 dark:bg-indigo-400/[0.08] dark:text-indigo-200">{tr('Amaliyot', 'Практика', 'Practice')}</span>
          </div>
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-zinc-100">{challengeText.title}</h2>
          <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-zinc-400">{challengeText.description}</p>
          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-white/[0.07]">
            <h3 className="text-[11px] font-semibold text-slate-800 dark:text-zinc-200">{tr('Topshiriq', 'Задание', 'Task')}</h3>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600 dark:text-zinc-400">{challengeText.instructions}</p>
          </div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/60 dark:shadow-none">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100">{tr('Test holatlari', 'Тесты', 'Test cases')}</h3>
            <span className="text-[10px] tabular-nums text-slate-600 dark:text-zinc-400">{result ? `${result.passedCount}/${result.total}` : `0/${challengeText.labels.length}`}</span>
          </div>
          <ol className="mt-3 space-y-3">
            {challengeText.labels.map((label, index) => (
              <li key={challenge.checks[index].id} className="flex items-start gap-2.5 text-xs leading-5">
                <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] ${result?.completed ? 'border-emerald-500/40 bg-emerald-100 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300' : 'border-slate-300 text-slate-600 dark:border-white/10 dark:text-zinc-400'}`}>
                  {result?.completed ? '✓' : index + 1}
                </span>
                <span className="text-slate-700 dark:text-zinc-300">{label}</span>
              </li>
            ))}
          </ol>
        </section>
      </aside>
      <div className="min-w-0">
        <LessonPlayground editorLanguage="html" starterCode={challenge.starterCode} exercise={exercise} onExerciseResult={handleResult} />
      </div>
    </div>
  </main>;
}
