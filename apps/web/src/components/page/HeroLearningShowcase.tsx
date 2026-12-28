'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useI18n } from '@/components/providers';

interface TechNode {
  id: 'html' | 'css' | 'js' | 'python';
  name: string;
  short: string;
  color: string;
  glow: string;
  angle: number; // degrees around orbit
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
    glow: 'rgba(251, 146, 60, 0.45)',
    angle: -135,
    uz: { role: 'Sahifa tuzilmasi', project: 'Vizitka & Blog sahifalari' },
    ru: { role: 'Структура сайта', project: 'Страница-визитка и блог' },
    en: { role: 'Web structure', project: 'Personal & blog pages' },
  },
  {
    id: 'css',
    name: 'CSS3',
    short: 'CSS',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.45)',
    angle: -45,
    uz: { role: 'Dizayn va animatsiya', project: 'Responsive landing UI' },
    ru: { role: 'Дизайн и анимации', project: 'Адаптивные лендинги' },
    en: { role: 'Design & motion', project: 'Responsive landing UI' },
  },
  {
    id: 'js',
    name: 'JavaScript',
    short: 'JS',
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.45)',
    angle: 45,
    uz: { role: 'Mantiq va interaktivlik', project: 'To-Do & Quiz ilovalar' },
    ru: { role: 'Логика и интерактив', project: 'To-Do и Quiz приложения' },
    en: { role: 'Logic & apps', project: 'Interactive web apps' },
  },
  {
    id: 'python',
    name: 'Python',
    short: 'PY',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.45)',
    angle: 135,
    uz: { role: 'Avtomatlashtirish & AI', project: 'Botlar va algoritmlar' },
    ru: { role: 'Автоматизация и ИИ', project: 'Боты и алгоритмы' },
    en: { role: 'Automation & AI', project: 'Scripts, bots & logic' },
  },
];

export function HeroLearningShowcase() {
  const { language, tr } = useI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<TechNode['id']>('js');

  const activeNode = TECH_NODES.find(n => n.id === activeId) || TECH_NODES[2];
  const activeCopy = activeNode[language] || activeNode.en;

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      // Gentle spinning orbital rings
      gsap.to('.orbit-ring-slow', {
        rotation: 360,
        duration: 42,
        repeat: -1,
        ease: 'none',
        transformOrigin: '50% 50%',
      });
      gsap.to('.orbit-ring-reverse', {
        rotation: -360,
        duration: 58,
        repeat: -1,
        ease: 'none',
        transformOrigin: '50% 50%',
      });

      // Soft pulsing core aura
      gsap.to('.hub-core-pulse', {
        scale: 1.12,
        opacity: 0.75,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // Floating tech nodes
      gsap.utils.toArray<HTMLElement>('.orbit-node').forEach((node, i) => {
        gsap.to(node, {
          y: i % 2 === 0 ? -9 : 9,
          duration: 2.4 + i * 0.35,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      // Floating feature badges
      gsap.utils.toArray<HTMLElement>('.float-badge').forEach((badge, i) => {
        gsap.to(badge, {
          y: i % 2 === 0 ? -7 : 7,
          duration: 3 + i * 0.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });
    }, container);

    return () => ctx.revert();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = tiltRef.current;
    if (!card) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(card, {
      rotateY: x * 10,
      rotateX: -y * 10,
      duration: 0.45,
      ease: 'power2.out',
      transformPerspective: 900,
    });
  };

  const handleMouseLeave = () => {
    const card = tiltRef.current;
    if (!card) return;
    gsap.to(card, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.7,
      ease: 'elastic.out(1, 0.5)',
    });
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto flex w-full max-w-[540px] flex-col items-center justify-center py-4 lg:ml-auto lg:mr-0"
      style={{ perspective: 1000 }}
    >
      {/* 3D Interactive Orbital Stage */}
      <div
        ref={tiltRef}
        className="relative flex h-[340px] w-full items-center justify-center sm:h-[390px]"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Ambient radial energy behind core */}
        <div
          aria-hidden="true"
          className="hub-core-pulse pointer-events-none absolute h-56 w-56 rounded-full blur-3xl transition-colors duration-500 sm:h-72 sm:w-72"
          style={{ backgroundColor: activeNode.glow }}
        />

        {/* Outer dashed orbital ring */}
        <div
          aria-hidden="true"
          className="orbit-ring-reverse pointer-events-none absolute h-[290px] w-[290px] rounded-full border border-dashed border-white/15 sm:h-[340px] sm:w-[340px]"
        />

        {/* Inner glowing orbital ring */}
        <div
          aria-hidden="true"
          className="orbit-ring-slow pointer-events-none absolute h-[210px] w-[210px] rounded-full border border-indigo-400/25 sm:h-[250px] sm:w-[250px]"
        >
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-neon-cyan shadow-[0_0_16px_rgba(25,212,255,0.9)]" />
          <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-violet-400 shadow-[0_0_14px_rgba(167,139,250,0.9)]" />
        </div>

        {/* Center Core Hub */}
        <div
          className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-3xl border border-white/20 bg-gradient-to-br from-[#141c38]/95 to-[#0b1022]/95 shadow-[0_20px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-xl sm:h-28 sm:w-28"
          style={{ transform: 'translateZ(35px)' }}
        >
          <span
            className="font-mono text-2xl font-bold tracking-tight transition-colors duration-300 sm:text-3xl"
            style={{ color: activeNode.color }}
          >
            &lt;/&gt;
          </span>
          <span className="mt-1 text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
            CodeHub
          </span>
        </div>

        {/* Orbiting Interactive Language Nodes */}
        {TECH_NODES.map(node => {
          const rad = (node.angle * Math.PI) / 180;
          const radiusPercent = 38;
          const left = `${50 + Math.cos(rad) * radiusPercent}%`;
          const top = `${50 + Math.sin(rad) * radiusPercent}%`;
          const isActive = node.id === activeId;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setActiveId(node.id)}
              onMouseEnter={() => setActiveId(node.id)}
              aria-pressed={isActive}
              className="orbit-node group absolute z-20 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
              style={{ left, top, transform: 'translate(-50%, -50%) translateZ(45px)' }}
            >
              <div
                className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border backdrop-blur-xl transition-all duration-300 sm:h-[74px] sm:w-[74px] ${
                  isActive
                    ? 'scale-110 bg-[#131b35]/95 shadow-[0_14px_34px_rgba(0,0,0,0.5)]'
                    : 'bg-[#0d1326]/85 hover:scale-105'
                }`}
                style={{
                  borderColor: isActive ? node.color : 'rgba(255,255,255,0.12)',
                  boxShadow: isActive ? `0 0 28px ${node.glow}` : undefined,
                }}
              >
                <span className="font-mono text-sm font-extrabold sm:text-base" style={{ color: node.color }}>
                  {node.short}
                </span>
                <span className="mt-0.5 text-[9px] font-medium text-slate-400 group-hover:text-slate-200">
                  {node.name}
                </span>
              </div>
            </button>
          );
        })}

        {/* Floating SaaS Accent Pills */}
        <div
          className="float-badge pointer-events-none absolute left-2 top-6 z-20 hidden rounded-xl border border-white/10 bg-[#0d1326]/85 px-3 py-2 text-[10px] font-semibold text-slate-200 shadow-xl backdrop-blur-md sm:flex sm:items-center sm:gap-2"
          style={{ transform: 'translateZ(25px)' }}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-400/15 text-emerald-300">✓</span>
          <span>{tr('Amaliy mashqlar', 'Практика кода', 'Hands-on practice')}</span>
        </div>

        <div
          className="float-badge pointer-events-none absolute bottom-6 right-2 z-20 hidden rounded-xl border border-white/10 bg-[#0d1326]/85 px-3 py-2 text-[10px] font-semibold text-slate-200 shadow-xl backdrop-blur-md sm:flex sm:items-center sm:gap-2"
          style={{ transform: 'translateZ(25px)' }}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-violet-400/15 text-violet-300">★</span>
          <span>{tr('Real portfolio', 'Портфолио', 'Portfolio ready')}</span>
        </div>
      </div>

      {/* Interactive Selected Skill Spotlight Card */}
      <div
        className="relative z-20 mt-2 flex w-full max-w-[420px] items-center justify-between gap-4 rounded-2xl border bg-[#0c1224]/90 px-4 py-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-colors duration-300"
        style={{ borderColor: `${activeNode.color}44` }}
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
            {tr('Loyiha:', 'Проект:', 'Build:')} <span className="text-slate-200">{activeCopy.project}</span>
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
