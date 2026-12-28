'use client';

import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useI18n } from '@/components/providers';

interface TrackSample {
  id: 'html' | 'css' | 'js' | 'python';
  file: string;
  label: string;
  accent: string;
  glow: string;
  lines: Array<{ num: number; tokens: Array<{ text: string; color: string }> }>;
  output: string;
  xp: number;
  statusUz: string;
  statusRu: string;
  statusEn: string;
}

const TRACKS: TrackSample[] = [
  {
    id: 'html',
    file: 'index.html',
    label: 'HTML',
    accent: '#fb923c',
    glow: 'rgba(251,146,60,0.22)',
    lines: [
      { num: 1, tokens: [{ text: '<section', color: '#f472b6' }, { text: ' class=', color: '#7dd3fc' }, { text: '"hero"', color: '#fde68a' }, { text: '>', color: '#f472b6' }] },
      { num: 2, tokens: [{ text: '  <h1>', color: '#f472b6' }, { text: 'CodeHub Studio', color: '#e2e8f0' }, { text: '</h1>', color: '#f472b6' }] },
      { num: 3, tokens: [{ text: '  <button', color: '#f472b6' }, { text: ' id=', color: '#7dd3fc' }, { text: '"start"', color: '#fde68a' }, { text: '>', color: '#f472b6' }, { text: 'Start', color: '#e2e8f0' }, { text: '</button>', color: '#f472b6' }] },
      { num: 4, tokens: [{ text: '</section>', color: '#f472b6' }] },
    ],
    output: 'DOM ready • 3 elements rendered cleanly',
    xp: 20,
    statusUz: 'Tuzilma tayyor',
    statusRu: 'Структура готова',
    statusEn: 'Structure valid',
  },
  {
    id: 'css',
    file: 'styles.css',
    label: 'CSS',
    accent: '#38bdf8',
    glow: 'rgba(56,189,248,0.22)',
    lines: [
      { num: 1, tokens: [{ text: '.card', color: '#c084fc' }, { text: ' {', color: '#94a3b8' }] },
      { num: 2, tokens: [{ text: '  display', color: '#7dd3fc' }, { text: ': ', color: '#94a3b8' }, { text: 'grid', color: '#6ee7b7' }, { text: ';', color: '#94a3b8' }] },
      { num: 3, tokens: [{ text: '  border-radius', color: '#7dd3fc' }, { text: ': ', color: '#94a3b8' }, { text: '20px', color: '#fde68a' }, { text: ';', color: '#94a3b8' }] },
      { num: 4, tokens: [{ text: '  backdrop-filter', color: '#7dd3fc' }, { text: ': ', color: '#94a3b8' }, { text: 'blur(12px)', color: '#fde68a' }, { text: ';', color: '#94a3b8' }] },
      { num: 5, tokens: [{ text: '}', color: '#94a3b8' }] },
    ],
    output: 'Layout applied • Responsive 60fps',
    xp: 25,
    statusUz: 'Dizayn faol',
    statusRu: 'Стили применены',
    statusEn: 'Styles compiled',
  },
  {
    id: 'js',
    file: 'app.js',
    label: 'JavaScript',
    accent: '#facc15',
    glow: 'rgba(250,204,21,0.2)',
    lines: [
      { num: 1, tokens: [{ text: 'const', color: '#c084fc' }, { text: ' skills = [', color: '#e2e8f0' }, { text: '"HTML"', color: '#fde68a' }, { text: ', ', color: '#94a3b8' }, { text: '"CSS"', color: '#fde68a' }, { text: ', ', color: '#94a3b8' }, { text: '"JS"', color: '#fde68a' }, { text: '];', color: '#e2e8f0' }] },
      { num: 2, tokens: [{ text: 'const', color: '#c084fc' }, { text: ' ready = skills.', color: '#e2e8f0' }, { text: 'map', color: '#7dd3fc' }, { text: '(s => s.', color: '#e2e8f0' }, { text: 'toUpperCase', color: '#7dd3fc' }, { text: '());', color: '#e2e8f0' }] },
      { num: 3, tokens: [{ text: 'console', color: '#38bdf8' }, { text: '.', color: '#94a3b8' }, { text: 'log', color: '#6ee7b7' }, { text: '(ready.', color: '#e2e8f0' }, { text: 'join', color: '#7dd3fc' }, { text: '(', color: '#94a3b8' }, { text: '" → "', color: '#fde68a' }, { text: '));', color: '#e2e8f0' }] },
    ],
    output: 'HTML → CSS → JS',
    xp: 35,
    statusUz: 'Kod xatosiz ishladi',
    statusRu: 'Код выполнен успешно',
    statusEn: 'Executed cleanly',
  },
  {
    id: 'python',
    file: 'main.py',
    label: 'Python',
    accent: '#34d399',
    glow: 'rgba(52,211,153,0.22)',
    lines: [
      { num: 1, tokens: [{ text: 'def', color: '#c084fc' }, { text: ' greet', color: '#7dd3fc' }, { text: '(name):', color: '#e2e8f0' }] },
      { num: 2, tokens: [{ text: '    return', color: '#c084fc' }, { text: ' f"Welcome, {name}!"', color: '#fde68a' }] },
      { num: 3, tokens: [{ text: 'print', color: '#6ee7b7' }, { text: '(greet(', color: '#e2e8f0' }, { text: '"Developer"', color: '#fde68a' }, { text: '))', color: '#e2e8f0' }] },
    ],
    output: 'Welcome, Developer!',
    xp: 30,
    statusUz: 'Natija tayyor',
    statusRu: 'Вывод получен',
    statusEn: 'Tests passed',
  },
];

export function HeroLearningShowcase() {
  const { tr } = useI18n();
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (reduceMotion || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex(prev => (prev + 1) % TRACKS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [reduceMotion, isPaused]);

  const track = TRACKS[activeIndex];

  return (
    <motion.div
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#090d1c]/95 shadow-[0_24px_80px_rgba(0,0,0,0.5)] backdrop-blur-xl lg:-mr-6"
      initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.65, delay: reduceMotion ? 0 : 0.15 }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Dynamic subtle ambient glow matching active language */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-3xl"
        animate={{ backgroundColor: track.glow }}
        transition={{ duration: 0.6 }}
      />

      {/* Top Window Bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0c1224]/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="font-mono text-[11px] text-slate-400">{track.file}</span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] p-0.5">
          {TRACKS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                activeIndex === idx ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {activeIndex === idx && (
                <motion.span
                  layoutId="hero-track-pill"
                  className="absolute inset-0 rounded-md bg-white/[0.12] border border-white/15"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Animated Code Canvas */}
      <div className="relative min-h-[210px] p-5 font-mono text-xs leading-7 sm:text-[13px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={track.id}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="space-y-1 overflow-x-auto"
          >
            {track.lines.map((line, lineIdx) => (
              <motion.div
                key={line.num}
                initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.28, delay: reduceMotion ? 0 : lineIdx * 0.06 }}
                className="flex items-start gap-4 whitespace-pre"
              >
                <span className="w-4 select-none text-right text-slate-600">{line.num}</span>
                <span>
                  {line.tokens.map((tok, tIdx) => (
                    <span key={tIdx} style={{ color: tok.color }}>
                      {tok.text}
                    </span>
                  ))}
                </span>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>

        {/* Auto-progress bar */}
        <div className="mt-6 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            key={`${track.id}-${isPaused ? 'paused' : 'run'}`}
            className="h-full rounded-full"
            style={{ backgroundColor: track.accent }}
            initial={{ width: '0%' }}
            animate={{ width: isPaused || reduceMotion ? '100%' : '100%' }}
            transition={{ duration: isPaused || reduceMotion ? 0.2 : 4.2, ease: 'linear' }}
          />
        </div>
      </div>

      {/* Live Terminal Output Footer */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#060914] px-4 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0 font-mono text-[11px]">
          <span className="text-emerald-400 shrink-0">❯</span>
          <AnimatePresence mode="wait">
            <motion.span
              key={track.output}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              className="truncate text-emerald-200"
            >
              {track.output}
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            <span>✓</span>
            <span>{tr(track.statusUz, track.statusRu, track.statusEn)}</span>
          </span>
          <span className="rounded-full border border-violet-400/25 bg-violet-400/10 px-2 py-0.5 font-mono text-[10px] font-bold text-violet-300">
            +{track.xp} XP
          </span>
        </div>
      </div>
    </motion.div>
  );
}
