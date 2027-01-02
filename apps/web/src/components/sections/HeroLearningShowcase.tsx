'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useI18n } from '@/components/ui/providers';

interface TechNode {
  id: string;
  name: string;
  short: string;
  color: string;
  glow: string;
  orbit: 'a' | 'b';
  phase: number;
  uz: { role: string; project: string };
  ru: { role: string; project: string };
  en: { role: string; project: string };
}

const TECH_NODES: TechNode[] = [
  {
    id: 'html',
    name: 'HTML5',
    short: 'HTML',
    color: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.5)',
    orbit: 'a',
    phase: 0,
    uz: { role: 'Sahifa tuzilmasi', project: 'Vizitka & Blog sahifasi' },
    ru: { role: 'Структура сайта', project: 'Страница-визитка' },
    en: { role: 'Web structure', project: 'Personal & blog page' },
  },
  {
    id: 'css',
    name: 'CSS3',
    short: 'CSS',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.5)',
    orbit: 'a',
    phase: (Math.PI * 2) / 3,
    uz: { role: 'Dizayn & animatsiya', project: 'Responsive landing UI' },
    ru: { role: 'Дизайн и анимации', project: 'Адаптивный лендинг' },
    en: { role: 'Design & motion', project: 'Responsive landing UI' },
  },
  {
    id: 'js',
    name: 'JavaScript',
    short: 'JS',
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.5)',
    orbit: 'a',
    phase: (Math.PI * 4) / 3,
    uz: { role: 'Mantiq & ilovalar', project: 'To-Do & Quiz ilova' },
    ru: { role: 'Логика и приложения', project: 'To-Do и Quiz' },
    en: { role: 'Logic & web apps', project: 'Interactive web app' },
  },
  {
    id: 'python',
    name: 'Python',
    short: 'PY',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.5)',
    orbit: 'b',
    phase: 0.4,
    uz: { role: 'Algoritm & AI asoslari', project: 'Skriptlar va botlar' },
    ru: { role: 'Алгоритмы и ИИ', project: 'Скрипты и боты' },
    en: { role: 'Automation & AI', project: 'Scripts & bots' },
  },
  {
    id: 'react',
    name: 'React',
    short: 'UI',
    color: '#60a5fa',
    glow: 'rgba(96, 165, 250, 0.5)',
    orbit: 'b',
    phase: 0.4 + Math.PI,
    uz: { role: 'Komponentlar', project: 'Zamonaviy web ilova' },
    ru: { role: 'Компоненты', project: 'Современные веб-приложения' },
    en: { role: 'Modern UI apps', project: 'Dynamic dashboard' },
  },
];

export function HeroLearningShowcase() {
  const { language, tr } = useI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pausedRef = useRef(false);
  const [activeId, setActiveId] = useState<string>('js');

  const activeNode = TECH_NODES.find(n => n.id === activeId) || TECH_NODES[2];
  const activeCopy = activeNode[language] || activeNode.en;

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.to('.orbit-ring-spin-a', {
        rotation: 360,
        duration: 28,
        repeat: -1,
        ease: 'none',
      });
      gsap.to('.orbit-ring-spin-b', {
        rotation: -360,
        duration: 36,
        repeat: -1,
        ease: 'none',
      });
      gsap.to('.sphere-glow-pulse', {
        scale: 1.16,
        opacity: 0.85,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, container);

    let rafId = 0;
    let t = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!pausedRef.current) {
        t += dt * 0.42;
      }

      const width = container.clientWidth || 440;
      const isCompact = width < 380;
      const rxA = isCompact ? 128 : 168;
      const ryA = isCompact ? 54 : 72;
      const rxB = isCompact ? 112 : 148;
      const ryB = isCompact ? 76 : 98;

      for (const node of TECH_NODES) {
        const el = nodeRefs.current[node.id];
        if (!el) continue;

        let x = 0;
        let y = 0;
        let z = 0;

        if (node.orbit === 'a') {
          const angle = t + node.phase;
          const baseX = Math.cos(angle) * rxA;
          const baseY = Math.sin(angle) * ryA;
          x = baseX * Math.cos(-0.24) - baseY * Math.sin(-0.24);
          y = baseX * Math.sin(-0.24) + baseY * Math.cos(-0.24);
          z = Math.sin(angle);
        } else {
          const angle = -t * 0.82 + node.phase;
          const baseX = Math.cos(angle) * rxB;
          const baseY = Math.sin(angle) * ryB;
          x = baseX * Math.cos(0.45) - baseY * Math.sin(0.45);
          y = baseX * Math.sin(0.45) + baseY * Math.cos(0.45);
          z = Math.sin(angle);
        }

        const scale = 0.78 + (z + 1) * 0.16;
        const opacity = 0.55 + (z + 1) * 0.225;
        const zIndex = z > 0 ? 30 : 10;

        el.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = tiltRef.current;
    if (!card || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(card, {
      rotateY: x * 14,
      rotateX: -y * 12,
      duration: 0.45,
      ease: 'power2.out',
      transformPerspective: 1000,
    });
  };

  const handleMouseLeave = () => {
    pausedRef.current = false;
    const card = tiltRef.current;
    if (!card) return;
    gsap.to(card, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.75,
      ease: 'elastic.out(1, 0.45)',
    });
  };

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto flex w-full max-w-[620px] flex-col items-center justify-center"
      style={{ perspective: 1100 }}
    >
      <div
        ref={tiltRef}
        className="relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#09090b]/95 shadow-[0_24px_70px_rgba(0,0,0,0.48)] backdrop-blur-xl"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div className="flex h-11 items-center justify-between border-b border-white/[0.08] bg-white/[0.025] px-4">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div className="flex items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.035] px-3 py-1 text-[10px] text-[#A1A1AA]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            CodeHub
          </div>
        </div>

        <div className="flex border-b border-white/[0.08] px-2 sm:hidden">
          {TECH_NODES.map(node => (
            <button
              key={node.id}
              type="button"
              onClick={() => setActiveId(node.id)}
              aria-pressed={node.id === activeId}
              className="flex-1 py-2 text-center font-mono text-[9px]"
              style={{ color: node.id === activeId ? node.color : '#71717A' }}
            >
              {node.short}
            </button>
          ))}
        </div>

        <div className="flex">
          <div className="hidden w-[82px] shrink-0 border-r border-white/[0.08] py-3 sm:block">
            {TECH_NODES.map(node => {
              const isActive = node.id === activeId;
              return (
                <button
                  key={node.id}
                  ref={el => { nodeRefs.current[node.id] = el; }}
                  type="button"
                  onClick={() => setActiveId(node.id)}
                  onMouseEnter={() => setActiveId(node.id)}
                  aria-pressed={isActive}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors focus:outline-none"
                  style={{ backgroundColor: isActive ? 'rgba(99,102,241,0.10)' : 'transparent' }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: isActive ? node.color : '#52525b', boxShadow: isActive ? `0 0 8px ${node.glow}` : 'none' }}
                  />
                  <span className="font-mono text-[9px]" style={{ color: isActive ? node.color : '#71717a' }}>{node.short}</span>
                </button>
              );
            })}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex h-10 items-center border-b border-white/[0.08] px-4">
              <div className="flex h-full items-center border-b border-indigo-400 px-1 text-[11px] font-medium text-[#FAFAFA]">
                <span className="mr-2 h-1.5 w-1.5 rounded-full" style={{ backgroundColor: activeNode.color }} />
                {activeNode.id}.{activeNode.id === 'js' ? 'js' : activeNode.id === 'python' ? 'py' : activeNode.id === 'react' ? 'jsx' : activeNode.id}
              </div>
            </div>

            <pre className="h-[230px] overflow-hidden px-4 py-5 font-mono text-[11px] leading-6 text-[#D4D4D8] sm:h-[260px] sm:px-6 sm:text-[12px]">
              <code>{activeNode.id === 'js'
                ? `const learner = {\n  name: "Developer",\n  track: "${activeCopy.role}",\n  dailyMinutes: 20\n};\n\nfunction buildFuture(user) {\n  return \`\${user.name} builds \${user.track}\`;\n}\n\nconsole.log(buildFuture(learner));`
                : activeNode.id === 'python'
                  ? `learner = {\n    "name": "Developer",\n    "track": "${activeCopy.role}"\n}\n\ndef build_future(user):\n    return f"{user['name']} builds {user['track']}"\n\nprint(build_future(learner))`
                  : activeNode.id === 'react'
                    ? `export function LearningCard() {\n  return (\n    <section>\n      <h1>${activeCopy.role}</h1>\n      <p>${activeCopy.project}</p>\n    </section>\n  );\n}`
                    : `<main>\n  <h1>${activeCopy.role}</h1>\n  <p>${activeCopy.project}</p>\n</main>`}</code>
            </pre>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.08] bg-white/[0.025] px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-[10px] text-[#71717A]">
              {tr('Natija:', 'Проект:', 'Build:')} <span className="font-medium text-[#D4D4D8]">{activeCopy.project}</span>
            </p>
          </div>
          <Link
            href="/courses"
            className="ml-3 shrink-0 rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-3 py-1.5 text-[10px] font-bold text-indigo-200 transition-colors hover:border-indigo-400/40 hover:bg-indigo-500/20"
          >
            {tr('Boshlash', 'Начать', 'Start')} →
          </Link>
        </div>
      </div>
    </div>
  );
}
