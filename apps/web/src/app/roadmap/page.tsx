'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers';
import { useCourseStore } from '@/store/courseStore';

export default function RoadmapPage() {
  const { language, formatText, tr } = useI18n();
  const initialized = useCourseStore(state => state.initialized);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050711]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(139,92,246,0.22),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[1100px] px-4 py-12 sm:px-6 lg:px-8">
        <section className="mb-12 text-center">
          <span className="inline-flex rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
            {tr('Bosqichma-bosqich xarita', 'Пошаговая карта', 'Developer Skill Tree')}
          </span>
          <h1 className="mt-4 font-[Space_Grotesk] text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {tr('Öquv yönalişlari', 'Маршруты обучения', 'Your learning roadmap')}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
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
              <div key={n} className="h-32 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center text-slate-400">
            {tr('Hozirça faol yönaliş yöq.', 'Активных маршрутов пока нет.', 'No active learning paths yet.')}
          </div>
        ) : (
          <section className="relative space-y-6 before:absolute before:bottom-6 before:left-6 before:top-6 before:w-px before:bg-gradient-to-b before:from-neon-cyan/50 before:via-violet-500/40 before:to-transparent sm:before:left-8">
            {courses.map((course, index) => {
              const lessonCount = (course.levels || []).filter(l => l.kind !== 'test').length;
              const testCount = (course.levels || []).filter(l => l.kind === 'test').length;
              return (
                <article
                  key={course.id}
                  className="group relative pl-16 sm:pl-24"
                >
                  {/* Numbered Timeline Node */}
                  <div className="absolute left-0 top-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-neon-cyan/40 bg-[#0b1024] font-mono text-sm font-bold text-neon-cyan shadow-[0_0_24px_rgba(25,212,255,0.18)] transition-transform group-hover:scale-110 sm:h-16 sm:w-16 sm:text-base">
                    0{index + 1}
                  </div>

                  {/* Track Card */}
                  <div className="rounded-3xl border border-white/10 bg-[#0b1022]/90 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-neon-cyan/35 hover:shadow-[0_18px_50px_rgba(0,0,0,0.45)] sm:p-7">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-neon-cyan">
                            {course.languageCode}
                          </span>
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] capitalize text-slate-300">
                            {course.difficulty}
                          </span>
                        </div>
                        <h2 className="font-[Space_Grotesk] text-xl font-bold text-white sm:text-2xl">
                          {formatText(course.translations?.[language]?.title || course.title)}
                        </h2>
                      </div>

                      <Link
                        href={`/courses/${course.slug}`}
                        className="shrink-0 rounded-full bg-gradient-to-r from-[#5b8cff] to-[#a83dff] px-4 py-2 text-xs font-bold text-white shadow-md transition-transform hover:scale-105"
                      >
                        {tr('Kursni oçiş', 'Открыть курс', 'Open track')} →
                      </Link>
                    </div>

                    <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
                      {formatText(course.translations?.[language]?.description || course.description)}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/[0.08] pt-4 text-xs text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {lessonCount} {tr('ta dars', 'уроков', 'lessons')}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        {testCount} {tr('ta test', 'тестов', 'tests')}
                      </span>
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
