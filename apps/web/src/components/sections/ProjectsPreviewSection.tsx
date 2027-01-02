'use client';

import Link from 'next/link';
import { useI18n } from '@/components/ui/providers';

export function ProjectsPreviewSection() {
  const { tr } = useI18n();

  const projects = [
    {
      title: tr('Shaxsiy Portfolio sayti', 'Сайт-портфолио', 'Personal Portfolio Site'),
      level: tr('Boshlang‘ich', 'Начальный', 'Beginner'),
      stack: ['HTML', 'CSS'],
      gradient: 'from-orange-500/25 via-rose-500/15 to-transparent',
      accent: '#fb923c',
    },
    {
      title: tr('Interaktiv To-Do ilova', 'To-Do приложение', 'Interactive Task App'),
      level: tr('O‘rta', 'Средний', 'Intermediate'),
      stack: ['HTML', 'CSS', 'JS'],
      gradient: 'from-cyan-500/25 via-blue-500/15 to-transparent',
      accent: '#38bdf8',
    },
    {
      title: tr('Dinamik Quiz o‘yini', 'Интерактивный Quiz', 'Dynamic Quiz Engine'),
      level: tr('O‘rta', 'Средний', 'Intermediate'),
      stack: ['JavaScript', 'DOM'],
      gradient: 'from-violet-500/25 via-purple-500/15 to-transparent',
      accent: '#a78bfa',
    },
    {
      title: tr('Landing Page dizayni', 'Адаптивный лендинг', 'Responsive Landing Page'),
      level: tr('Boshlang‘ich', 'Начальный', 'Beginner'),
      stack: ['CSS Grid', 'Flexbox'],
      gradient: 'from-emerald-500/25 via-teal-500/15 to-transparent',
      accent: '#34d399',
    },
  ];

  return (
    <section className="gsap-reveal relative border-b border-white/[0.08] bg-[#080d1d] py-12 sm:py-16">
      <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
              {tr('Amaliy natijalar', 'Реальные результаты', 'Build Real Things')}
            </p>
            <h2 className="mt-1 font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">
              {tr('Siz yaratadigan haqiqiy loyihalar', 'Проекты, которые вы соберёте', 'Projects you will actually ship')}
            </h2>
          </div>
          <Link href="/projects" className="text-xs font-semibold text-neon-cyan hover:underline w-fit">
            {tr('Barcha loyihalar', 'Все проекты', 'View all projects')} →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {projects.map(project => (
            <Link
              key={project.title}
              href="/projects"
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0c1224] p-5 transition-all duration-300 hover:-translate-y-1.5 hover:border-white/25 hover:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
            >
              <div className={`mb-4 h-24 rounded-xl bg-gradient-to-br ${project.gradient} border border-white/[0.06] p-3 flex flex-col justify-between`}>
                <div className="flex gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-white/30" />
                  <span className="h-2 w-2 rounded-full bg-white/20" />
                  <span className="h-2 w-2 rounded-full bg-white/15" />
                </div>
                <span className="font-mono text-[10px] font-bold uppercase" style={{ color: project.accent }}>
                  {project.level}
                </span>
              </div>
              <h3 className="text-sm font-bold text-white group-hover:text-neon-cyan transition-colors">
                {project.title}
              </h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.stack.map(tech => (
                  <span key={tech} className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    {tech}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
