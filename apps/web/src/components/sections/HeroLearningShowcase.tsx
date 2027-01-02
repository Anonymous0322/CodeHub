'use client';

import { useEffect, useRef } from 'react';
import { Atom, GitBranch } from 'lucide-react';
import gsap from 'gsap';

interface TechBadge {
  id: string;
  label: string;
  orbit: 'a' | 'b' | 'c';
  phase: number;
  icon?: 'atom' | 'branch';
}

const TECH_BADGES: TechBadge[] = [
  { id: 'html', label: '< />', orbit: 'a', phase: 0 },
  { id: 'javascript', label: '{ JS }', orbit: 'a', phase: (Math.PI * 2) / 3 },
  { id: 'typescript', label: 'TS', orbit: 'a', phase: (Math.PI * 4) / 3 },
  { id: 'python', label: 'PY', orbit: 'b', phase: 0.6 },
  { id: 'react', label: 'React', orbit: 'b', phase: 0.6 + Math.PI, icon: 'atom' },
  { id: 'git', label: 'git', orbit: 'c', phase: 1.2, icon: 'branch' },
  { id: 'functions', label: 'fn()', orbit: 'c', phase: 1.2 + Math.PI, icon: undefined },
];

export function HeroLearningShowcase() {
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const badgeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const hoveredRef = useRef(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let frameId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const updateBadges = (time: number) => {
      const width = stage.clientWidth || 440;
      const centerY = stage.clientHeight * 0.5;
      const orbits = {
        a: { rx: Math.min(230, width * 0.37), ry: Math.min(82, width * 0.13), tilt: -0.28 },
        b: { rx: Math.min(194, width * 0.32), ry: Math.min(112, width * 0.18), tilt: 0.46 },
        c: { rx: Math.min(156, width * 0.26), ry: Math.min(138, width * 0.22), tilt: -0.72 },
      };

      for (const badge of TECH_BADGES) {
        const element = badgeRefs.current[badge.id];
        if (!element) continue;

        const orbit = orbits[badge.orbit];
        const direction = badge.orbit === 'b' ? -0.76 : badge.orbit === 'c' ? 0.58 : 1;
        const angle = time * direction + badge.phase;
        const baseX = Math.cos(angle) * orbit.rx;
        const baseY = Math.sin(angle) * orbit.ry;
        const x = baseX * Math.cos(orbit.tilt) - baseY * Math.sin(orbit.tilt);
        const y = baseX * Math.sin(orbit.tilt) + baseY * Math.cos(orbit.tilt);
        const depth = Math.sin(angle);

        element.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${(centerY + y - stage.clientHeight / 2).toFixed(1)}px)) scale(${(0.88 + (depth + 1) * 0.06).toFixed(3)})`;
        element.style.opacity = (0.68 + (depth + 1) * 0.16).toFixed(3);
        element.style.zIndex = depth > 0 ? '30' : '10';
      }
    };

    updateBadges(elapsed);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const context = gsap.context(() => {
      gsap.to('.orbital-ring-spin-a', {
        rotation: 360,
        duration: 34,
        repeat: -1,
        ease: 'none',
      });
      gsap.to('.orbital-ring-spin-b', {
        rotation: -360,
        duration: 46,
        repeat: -1,
        ease: 'none',
      });
      gsap.to('.orbital-ring-spin-c', {
        rotation: 360,
        duration: 58,
        repeat: -1,
        ease: 'none',
      });
      gsap.to('.sphere-mesh', {
        rotationY: 360,
        duration: 52,
        repeat: -1,
        ease: 'none',
        transformOrigin: 'center center',
      });
      gsap.to('.sphere-core-glow', {
        scale: 1.13,
        opacity: 0.8,
        duration: 3.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, stage);

    const animate = (now: number) => {
      elapsed += Math.min(0.05, (now - lastTime) / 1000) * (hoveredRef.current ? 0.3 : 0.42);
      lastTime = now;
      updateBadges(elapsed);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      context.revert();
    };
  }, []);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const container = tiltRef.current;
    if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const bounds = container.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    gsap.to(container, {
      rotateY: x * 10,
      rotateX: -y * 8,
      duration: 0.5,
      ease: 'power2.out',
      transformPerspective: 1000,
    });
  };

  const handleMouseLeave = () => {
    hoveredRef.current = false;
    if (!tiltRef.current) return;
    gsap.to(tiltRef.current, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.7,
      ease: 'power2.out',
    });
  };

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      onMouseEnter={() => { hoveredRef.current = true; }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="group relative mx-auto flex h-[340px] w-full items-center justify-center sm:h-[420px]"
      style={{ perspective: 1100 }}
    >
      <div
        ref={tiltRef}
        className="relative h-full w-full"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.11),transparent_52%)]" />

        <div className="absolute left-1/2 top-1/2 h-[min(56vw,250px)] w-[min(56vw,250px)] max-h-[250px] max-w-[250px] -translate-x-1/2 -translate-y-1/2">
          <div className="sphere-core-glow absolute inset-[20%] rounded-full bg-[radial-gradient(circle,rgba(251,191,120,0.16),rgba(99,102,241,0.12)_48%,transparent_74%)] blur-xl" />
          <div className="sphere-mesh absolute inset-0 rounded-full border border-indigo-200/[0.16] bg-[radial-gradient(circle_at_34%_28%,rgba(148,163,184,0.08),rgba(9,9,11,0.1)_48%,rgba(9,9,11,0.48))] shadow-[inset_-18px_-12px_42px_rgba(59,130,246,0.08),inset_12px_8px_32px_rgba(255,255,255,0.025),0_0_55px_rgba(59,130,246,0.08)] [transform-style:preserve-3d]">
            {[0, 28, 55, 78].map((width) => (
              <span
                key={width}
                className="absolute inset-y-0 left-1/2 rounded-[50%] border border-blue-200/[0.12]"
                style={{ width: `${width || 100}%`, transform: 'translateX(-50%) rotateY(18deg)' }}
              />
            ))}
            {[28, 52, 72].map((top) => (
              <span
                key={top}
                className="absolute left-[8%] h-[18%] w-[84%] rounded-[50%] border border-indigo-200/[0.11]"
                style={{ top: `${top}%` }}
              />
            ))}
            <span className="absolute left-[18%] top-[18%] h-1.5 w-1.5 rounded-full bg-indigo-300/70 shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
            <span className="absolute right-[22%] top-[34%] h-1 w-1 rounded-full bg-blue-300/70 shadow-[0_0_9px_rgba(59,130,246,0.8)]" />
            <span className="absolute bottom-[24%] left-[34%] h-1 w-1 rounded-full bg-indigo-200/60 shadow-[0_0_8px_rgba(99,102,241,0.75)]" />
            <span className="absolute bottom-[35%] right-[17%] h-1.5 w-1.5 rounded-full bg-blue-300/60 shadow-[0_0_9px_rgba(59,130,246,0.7)]" />
          </div>
        </div>

        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[min(74vw,460px)] w-[min(74vw,460px)] max-h-[460px] max-w-[460px]"
          style={{ transform: 'translate(-50%, -50%) rotateX(66deg) rotateZ(-24deg)', transformStyle: 'preserve-3d' }}
        >
          <div className="orbital-ring-spin-a absolute inset-0 rounded-full border border-indigo-200/[0.11]" />
        </div>
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[min(64vw,388px)] w-[min(64vw,388px)] max-h-[388px] max-w-[388px]"
          style={{ transform: 'translate(-50%, -50%) rotateX(58deg) rotateZ(38deg)', transformStyle: 'preserve-3d' }}
        >
          <div className="orbital-ring-spin-b absolute inset-0 rounded-full border border-blue-200/[0.1]" />
        </div>
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[min(52vw,312px)] w-[min(52vw,312px)] max-h-[312px] max-w-[312px]"
          style={{ transform: 'translate(-50%, -50%) rotateY(54deg) rotateZ(-42deg)', transformStyle: 'preserve-3d' }}
        >
          <div className="orbital-ring-spin-c absolute inset-0 rounded-full border border-white/[0.07]" />
        </div>

        {TECH_BADGES.map((badge) => (
          <div
            key={badge.id}
            ref={(element) => { badgeRefs.current[badge.id] = element; }}
            className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-zinc-900/70 px-3 py-1 text-[11px] font-mono text-[#FAFAFA] shadow-[0_8px_28px_rgba(0,0,0,0.38)] backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-300 group-hover:border-indigo-300/25 group-hover:bg-zinc-900/85 group-hover:shadow-[0_0_22px_rgba(99,102,241,0.16)]"
          >
            {badge.icon === 'atom' && <Atom className="h-3 w-3 text-blue-300" strokeWidth={1.7} />}
            {badge.icon === 'branch' && <GitBranch className="h-3 w-3 text-indigo-300" strokeWidth={1.7} />}
            {badge.label}
          </div>
        ))}

        <div className="pointer-events-none absolute inset-0">
          {[
            ['left-[14%] top-[24%]', 700],
            ['left-[82%] top-[22%]', 300],
            ['left-[11%] top-[70%]', 1000],
            ['left-[87%] top-[66%]', 500],
            ['left-[29%] top-[12%]', 200],
            ['left-[72%] top-[84%]', 700],
            ['left-[49%] top-[9%]', 1000],
            ['left-[56%] top-[91%]', 300],
          ].map(([position, delay]) => (
            <span
              key={position}
              className={`absolute ${position} h-1 w-1 animate-pulse rounded-full bg-blue-200/35`}
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
