'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers';
import { useCourseStore } from '@/store/courseStore';

export default function RoadmapPage() {
  const { language, formatText, tr } = useI18n();
  const initialized = useCourseStore(state => state.initialized);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);

  return (
    <main className="warm-dots-bg min-h-screen bg-[#141210]">
      <div className="mx-auto max-w-[1060px] px-4 py-12 sm:px-6 lg:px-8">
        <section className="mb-12 text-center">
          <span className="inline-flex rounded-full border-2 border-amber-500/35 bg-amber-500/15 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
            🗺️ {tr('Bosqichma-bosqich xarita', 'Пошаговая карта', 'Developer Skill Tree')}
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {tr('Öquv yönalişlari', 'Маршруты обучения', 'Your learning roadmap')}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm font-semibold leading-6 text-[#c4b5a5] sm:text-base">
            {tr(
              'Noldan tayyor dasturchigacha: har bir kursni ketma-ket tugatib, amaliy loyihalarni yarating.',
              'От новичка до разработчика: проходите курсы по порядку и собирайте реальное портфолио.',
              'Go from zero to confident developer by completing each track in order and shipping real projects.',
            )}
          </p>
        </section>

        {!initialized ? (
          <div className="space-y-4">
            {[1, 2, 3].map(n => (
              <div key={n} className="h-32 animate-pulse rounded-3xl border-2 border-[#3a3129] bg-[#1e1a16]" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="card-playful p-12 text-center text-[#c4b5a5]">
            {tr('Hozirça faol yönaliş yöq.', 'Активных маршрутов пока нет.', 'No active learning paths yet.')}
          </div>
        ) : (
          <section className="relative space-y-6 before:absolute before:bottom-6 before:left-6 before:top-6 before:w-1 before:rounded-full before:bg-gradient-to-b before:from-amber-400 before:via-orange-500 before:to-emerald-400 sm:before:left-8">
            {courses.map((course, index) => {
              const lessonCount = (course.levels || []).filter(l => l.kind !== 'test').length;
              const testCount = (course.levels || []).filter(l => l.kind === 'test').length;
              return (
                <article key={course.id} className="group relative pl-16 sm:pl-24">
                  <div className="absolute left-0 top-5 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-amber-500 border-b-4 bg-[#28221d] font-display text-base font-bold text-amber-300 transition-transform group-hover:scale-110 sm:h-16 sm:w-16 sm:text-xl">
                    0{index + 1}
                  </div>

                  <div className="card-playful p-5 hover:-translate-y-0.5 sm:p-7">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span className="rounded-full border-2 border-[#3a3129] bg-[#28221d] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-300">
                            {course.languageCode}
                          </span>
                          <span className="rounded-full border-2 border-[#3a3129] bg-[#28221d] px-2.5 py-0.5 text-[10px] font-bold capitalize text-emerald-300">
                            {course.difficulty}
                          </span>
                        </div>
                        <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                          {formatText(course.translations?.[language]?.title || course.title)}
                        </h2>
                      </div>

                      <Link href={`/courses/${course.slug}`} className="btn-playful-amber shrink-0 px-4 py-2 text-xs">
                        {tr('Kursni oçiş', 'Открыть курс', 'Open track')} →
                      </Link>
                    </div>

                    <p className="mt-3 max-w-3xl text-sm font-semibold leading-6 text-[#c4b5a5]">
                      {formatText(course.translations?.[language]?.description || course.description)}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t-2 border-[#28221d] pt-4 text-xs font-bold text-[#c4b5a5]">
                      <span>📖 {lessonCount} {tr('ta dars', 'уроков', 'lessons')}</span>
                      <span>✅ {testCount} {tr('ta test', 'тестов', 'tests')}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
