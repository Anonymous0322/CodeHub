'use client';

import Link from 'next/link';
import { useI18n } from '@/components/ui/providers';
import { useCourseStore } from '@/store/courseStore';

export default function RoadmapPage() {
  const { language, formatText, tr } = useI18n();
  const initialized = useCourseStore(state => state.initialized);
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);

  return (
    <main className="min-h-screen bg-bg-primary text-text-primary">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <section className="mb-12 text-center">
          <span className="ch-badge text-accent-secondary">
            {tr('Bosqichma-bosqich xarita', 'Пошаговая карта', 'Learning Roadmap')}
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-text-primary sm:text-5xl">
            {tr('Öquv yönalişlari', 'Маршруты обучения', 'Your learning roadmap')}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-text-secondary sm:text-base">
            {tr('Har bir kursni ketma-ket tugatib, amaliy loyihalarni yarating.', 'Проходите курсы по порядку и собирайте реальное портфолио.', 'Complete each track in order and build real projects.')}
          </p>
        </section>

        {!initialized ? (
          <div className="space-y-4">
            {[1, 2, 3].map(n => <div key={n} className="ch-surface h-32 animate-pulse" />)}
          </div>
        ) : courses.length === 0 ? (
          <div className="ch-surface p-12 text-center text-text-secondary">
            {tr('Hozirça faol yönaliş yöq.', 'Активных маршрутов пока нет.', 'No active learning paths yet.')}
          </div>
        ) : (
          <section className="relative space-y-6 before:absolute before:bottom-6 before:left-6 before:top-6 before:w-px before:bg-border-subtle sm:before:left-8">
            {courses.map((course, index) => {
              const lessonCount = (course.levels || []).filter(l => l.kind !== 'test').length;
              const testCount = (course.levels || []).filter(l => l.kind === 'test').length;
              return (
                <article key={course.id} className="relative pl-16 sm:pl-24">
                  <div className="absolute left-0 top-5 flex h-12 w-12 items-center justify-center rounded-xl border border-accent-primary/40 bg-bg-card font-mono text-sm font-bold text-accent-primary sm:h-16 sm:w-16 sm:text-base">
                    0{index + 1}
                  </div>
                  <div className="ch-surface ch-surface-hover p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="mb-2 flex items-center gap-2">
                          <span className="ch-badge font-mono uppercase text-accent-secondary">{course.languageCode}</span>
                          <span className="ch-badge capitalize">{course.difficulty}</span>
                        </div>
                        <h2 className="text-xl font-bold text-text-primary">
                          {formatText(course.translations?.[language]?.title || course.title)}
                        </h2>
                      </div>
                      <Link href={`/courses/${course.slug}`} className="ch-btn-primary shrink-0 px-4 py-2 text-xs">
                        {tr('Kursni oçiş', 'Открыть курс', 'Open course')} →
                      </Link>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-text-secondary">
                      {formatText(course.translations?.[language]?.description || course.description)}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-4 border-t border-border-subtle pt-4 text-xs text-text-secondary">
                      <span>{lessonCount} {tr('ta dars', 'уроков', 'lessons')}</span>
                      <span>{testCount} {tr('ta test', 'тестов', 'tests')}</span>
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
