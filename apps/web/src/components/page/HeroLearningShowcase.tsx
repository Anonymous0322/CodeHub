'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useI18n } from '@/components/providers';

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
      className="relative mx-auto flex w-full max-w-[540px] flex-col items-center justify-center lg:ml-auto lg:mr-0"
      style={{ perspective: 1100 }}
    >
      <div
        ref={tiltRef}
        className="relative flex h-[320px] w-full items-center justify-center sm:h-[380px]"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div
          aria-hidden="true"
          className="sphere-glow-pulse pointer-events-none absolute h-52 w-52 rounded-full blur-[65px] transition-colors duration-500 sm:h-64 sm:w-64"
          style={{ backgroundColor: activeNode.glow }}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[300px] w-[300px] sm:h-[350px] sm:w-[350px]"
          style={{ transform: 'rotate(-14deg) rotateX(65deg)', transformStyle: 'preserve-3d' }}
        >
          <div className="orbit-ring-spin-a h-full w-full rounded-full border border-cyan-400/35 shadow-[0_0_24px_rgba(34,211,238,0.18)]">
            <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-neon-cyan shadow-[0_0_16px_rgba(25,212,255,1)]" />
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[270px] w-[270px] sm:h-[320px] sm:w-[320px]"
          style={{ transform: 'rotate(26deg) rotateX(60deg)', transformStyle: 'preserve-3d' }}
        >
          <div className="orbit-ring-spin-b h-full w-full rounded-full border border-dashed border-violet-400/40 shadow-[0_0_20px_rgba(167,139,250,0.15)]">
            <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-violet-400 shadow-[0_0_14px_rgba(167,139,250,1)]" />
          </div>
        </div>

        <div
          aria-hidden="true"
          className="relative z-20 flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.28),rgba(59,130,246,0.22)_40%,rgba(12,18,38,0.96)_80%)] shadow-[0_0_60px_rgba(59,130,246,0.45),inset_0_0_24px_rgba(255,255,255,0.15)] backdrop-blur-xl sm:h-28 sm:w-28"
        >
          <div className="text-center">
            <span
              className="block font-mono text-2xl font-black tracking-tight transition-colors duration-300 sm:text-3xl"
              style={{ color: activeNode.color, textShadow: `0 0 18px ${activeNode.glow}` }}
            >
              &lt;/&gt;
            </span>
            <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-slate-200">
              CodeHub
            </span>
          </div>
        </div>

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
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
            >
              <div
                className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border backdrop-blur-xl transition-colors duration-300 sm:h-16 sm:w-16"
                style={{
                  backgroundColor: isActive ? 'rgba(18, 26, 52, 0.96)' : 'rgba(11, 16, 36, 0.88)',
                  borderColor: isActive ? node.color : 'rgba(255,255,255,0.16)',
                  boxShadow: isActive ? `0 0 28px ${node.glow}, inset 0 1px 0 rgba(255,255,255,0.2)` : '0 10px 25px rgba(0,0,0,0.45)',
                }}
              >
                <span className="font-mono text-xs font-extrabold sm:text-sm" style={{ color: node.color }}>
                  {node.short}
                </span>
                <span className="text-[8px] font-medium text-slate-300">{node.name}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div
        className="relative z-30 flex w-full max-w-[430px] items-center justify-between gap-4 rounded-2xl border bg-[#0c1224]/92 px-4 py-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-colors duration-300"
        style={{ borderColor: `${activeNode.color}55` }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: activeNode.color, boxShadow: `0 0 10px ${activeNode.glow}` }}
            />
            <span className="text-xs font-bold text-white">{activeNode.name}</span>
            <span className="text-[10px] text-slate-400">· {activeCopy.role}</span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            {tr('Natija:', 'Проект:', 'Build:')} <span className="font-medium text-slate-200">{activeCopy.project}</span>
          </p>
        </div>

        <Link
          href="/courses"
          className="shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold text-slate-950 transition-transform hover:scale-105"
          style={{ backgroundColor: activeNode.color }}
        >
          {tr('Boshlash', 'Начать', 'Start')} →
        </Link>
      </div>
    </div>
  );
}
