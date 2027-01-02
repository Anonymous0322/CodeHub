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
  const challengeText = useMemo(() => {
    if (challenge.id === 'hello-heading') return {
      title: tr('Salom sarlavhasi', 'Заголовок приветствия', 'Greeting heading'),
      description: tr('HTML sarlavhasini özgartirib, sahifada kerakli matn paydo qiling.', 'Измените HTML-заголовок, чтобы на странице появился нужный текст.', 'Edit the HTML heading so the required text appears on the page.'),
      instructions: tr('h1 içidagi matnni aynan “Salom, CodeHub!” qilib yozing va #intro identifikatorli paragraf qöşing.', 'Укажите в h1 точный текст “Salom, CodeHub!” и добавьте абзац с идентификатором #intro.', 'Set the h1 text to exactly “Salom, CodeHub!” and add a paragraph with the #intro identifier.'),
      labels: [tr('h1 içida “Salom, CodeHub!” matni bor', 'В h1 есть текст “Salom, CodeHub!”', 'h1 contains “Salom, CodeHub!”'), tr('#intro paragrafi yaratildi', 'Создан абзац #intro', '#intro paragraph created')],
    };
    if (challenge.id === 'skill-list') return {
      title: tr('Könikmalar röyxati', 'Список навыков', 'Skills list'),
      description: tr('Tartibli röyxatga HTML va CSS könikmalarini kiriting.', 'Добавьте навыки HTML и CSS в упорядоченный список.', 'Add HTML and CSS skills to an ordered list.'),
      instructions: tr('ul elementiga skills identifikatorini bering. Içida HTML va CSS sözlari yozilgan röyxat bandlari bölsin.', 'Добавьте элементу ul идентификатор skills. Внутри должны быть пункты списка со словами HTML и CSS.', 'Give the ul element the id skills. Add list items containing the words HTML and CSS.'),
      labels: [tr('#skills röyxati mavjud', 'Есть список #skills', '#skills list exists'), tr('Röyxatda HTML bor', 'В списке есть HTML', 'List contains HTML'), tr('Röyxatda CSS bor', 'В списке есть CSS', 'List contains CSS')],
    };
    return {
      title: tr('Profil kartasi', 'Карточка профиля', 'Profile card'),
      description: tr('Ism va qisqa taniştiruvdan iborat profil kartasi yarating.', 'Создайте карточку профиля с именем и кратким описанием.', 'Create a profile card with a name and short introduction.'),
      instructions: tr('profile identifikatorli section yarating. Içiga h2 sarlavha va “Dasturçi” sözi bor paragraf qöşing.', 'Создайте section с идентификатором profile. Добавьте заголовок h2 и абзац со словом “Dasturchi”.', 'Create a section with the id profile. Add an h2 heading and a paragraph containing the word “Dasturchi”.'),
      labels: [tr('#profile bölimi mavjud', 'Есть раздел #profile', '#profile section exists'), tr('Bölimda h2 sarlavha bor', 'В разделе есть заголовок h2', 'Section contains an h2 heading'), tr('Paragrafda “Dasturçi” sözi bor', 'В абзаце есть слово “Dasturchi”', 'Paragraph contains “Dasturchi”')],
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
      .catch(() => { if (!cancelled) setError(tr('Kunlik maşq natijasini yuklab bölmadi. Internet va Supabase sozlamalarini tekşiring.', 'Не удалось загрузить результат задания. Проверьте подключение и настройки Supabase.', 'Could not load the daily challenge result. Check your internet connection and Supabase settings.')); })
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
      setError(saveError instanceof Error ? saveError.message : tr('Kunlik natijani saqlab bölmadi.', 'Не удалось сохранить результат.', 'Could not save your result.'));
    }
  }, [challenge.id, date, save, user]);

  const exercise = useMemo(() => ({
    instructions: challengeText.instructions,
    checks: challenge.checks.map((check, index) => ({ ...check, label: challengeText.labels[index] || check.label })),
  }), [challenge.checks, challengeText]);
  return <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
    <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#142044] via-[#0d1428] to-[#11102a] p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neon-cyan">{tr('Har kuni ozgina amaliyot', 'Немного практики каждый день', 'A little practice every day')}</p>
      <h1 className="mt-2 font-[Space_Grotesk] text-3xl font-semibold text-white sm:text-4xl">{tr('Kunlik kod maşqi', 'Ежедневное задание по коду', 'Daily coding challenge')}</h1>
      <p className="mt-3 text-sm text-slate-400">{date} · {tr('Bugungi maşq barça öquvçilar uçun bir xil.', 'Сегодняшнее задание одинаково для всех.', 'Today’s challenge is the same for everyone.')}</p>
      <div className="mt-5 rounded-2xl border border-white/10 bg-black/15 p-4">
        <h2 className="font-semibold text-white">{challengeText.title}</h2>
        <p className="mt-1 text-sm text-slate-300">{challengeText.description}</p>
      </div>
    </header>
    {!user && <p className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-100">{tr('Maşqni sinab körişingiz mumkin. Natijani saqlaş uçun', 'Задание можно попробовать без входа. Чтобы сохранить результат,', 'You can try the challenge without signing in. To save your result,')} <Link href="/auth/login?next=/challenge" className="underline">{tr('tizimga kiring', 'войдите', 'sign in')}</Link>.</p>}
    {loading && <p className="mt-4 text-sm text-slate-400">{tr('Natija yuklanmoqda...', 'Загрузка результата...', 'Loading result...')}</p>}
    {result && <p role="status" className="mt-4 text-sm text-neon-cyan">{tr('Natija:', 'Результат:', 'Result:')} {result.passedCount}/{result.total} {tr('tekşiruv', 'проверок', 'checks')} · {result.completed ? tr('maşq bajarildi', 'задание выполнено', 'challenge completed') : tr('yana urinib köring', 'попробуйте ещё раз', 'try again')}</p>}
    {savedMessage && <p role="status" className="mt-2 text-sm text-emerald-300">{savedMessage}</p>}
    {error && <p role="alert" className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">{error}</p>}
    <LessonPlayground editorLanguage="html" starterCode={challenge.starterCode} exercise={exercise} onExerciseResult={handleResult} />
  </main>;
}
