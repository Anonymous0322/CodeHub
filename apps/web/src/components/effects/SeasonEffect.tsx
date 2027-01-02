'use client';

import { useEffect, useRef } from 'react';

export type SeasonMode = 'winter' | 'spring' | 'summer' | 'autumn' | 'off';

interface SeasonEffectProps {
  season: SeasonMode;
  effectsEnabled: boolean;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  phase: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
}

const PARTICLE_COUNTS: Record<Exclude<SeasonMode, 'off'>, number> = {
  winter: 34,
  spring: 30,
  summer: 25,
  autumn: 28,
};

function createParticle(width: number, height: number, season: Exclude<SeasonMode, 'off'>): Particle {
  const falling = season !== 'summer';

  return {
    x: Math.random() * width,
    y: Math.random() * height,
    size: season === 'winter' ? 1.5 + Math.random() * 2.5 : 4 + Math.random() * 5,
    speedX: season === 'winter' ? -12 + Math.random() * 24 : -8 + Math.random() * 16,
    speedY: falling ? 10 + Math.random() * 22 : -3 + Math.random() * 6,
    phase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: -0.5 + Math.random(),
    opacity: season === 'winter' ? 0.55 + Math.random() * 0.4 : 0.35 + Math.random() * 0.5,
  };
}

function drawParticle(
  context: CanvasRenderingContext2D,
  particle: Particle,
  season: Exclude<SeasonMode, 'off'>,
  isDark: boolean,
  simpleRendering: boolean,
) {
  context.save();
  context.translate(particle.x, particle.y);
  context.rotate(particle.rotation);
  context.globalAlpha = particle.opacity;

  if (season === 'winter') {
    if (!simpleRendering) {
      context.shadowBlur = isDark ? 10 : 5;
      context.shadowColor = isDark ? 'rgba(255, 255, 255, 0.75)' : 'rgba(59, 130, 246, 0.25)';
    }
    context.fillStyle = isDark
      ? 'rgba(255, 255, 255, 0.85)'
      : particle.phase < Math.PI
        ? 'rgba(59, 130, 246, 0.55)'
        : 'rgba(99, 102, 241, 0.45)';
    context.beginPath();
    context.arc(0, 0, particle.size, 0, Math.PI * 2);
    context.fill();
    if (!isDark && !simpleRendering) {
      context.shadowBlur = 0;
      context.fillStyle = 'rgba(255, 255, 255, 0.9)';
      context.beginPath();
      context.arc(-particle.size * 0.2, -particle.size * 0.2, particle.size * 0.22, 0, Math.PI * 2);
      context.fill();
    }
  } else if (season === 'spring') {
    context.fillStyle = isDark ? '#f9a8d4' : '#db2777';
    context.beginPath();
    context.ellipse(0, 0, particle.size * 0.55, particle.size, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = isDark ? 'rgba(255, 228, 242, 0.75)' : 'rgba(255, 255, 255, 0.85)';
    context.beginPath();
    context.arc(0, particle.size * 0.25, particle.size * 0.18, 0, Math.PI * 2);
    context.fill();
  } else if (season === 'summer') {
    if (!simpleRendering) {
      const glow = context.createRadialGradient(0, 0, 0, 0, 0, particle.size * 3);
      glow.addColorStop(0, isDark ? 'rgba(255, 232, 150, 0.9)' : 'rgba(217, 119, 6, 0.55)');
      glow.addColorStop(1, isDark ? 'rgba(255, 190, 70, 0)' : 'rgba(217, 119, 6, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(0, 0, particle.size * 3, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = isDark ? '#ffe8a3' : '#b45309';
    context.beginPath();
    context.arc(0, 0, particle.size * 0.45, 0, Math.PI * 2);
    context.fill();
  } else {
    context.fillStyle = isDark
      ? particle.phase < Math.PI ? '#f97316' : '#f59e0b'
      : particle.phase < Math.PI ? '#c2410c' : '#b45309';
    context.beginPath();
    context.moveTo(0, -particle.size);
    context.bezierCurveTo(particle.size * 0.25, -particle.size * 0.35, particle.size, -particle.size * 0.45, particle.size, 0);
    context.bezierCurveTo(particle.size * 0.8, particle.size * 0.6, particle.size * 0.3, particle.size * 0.9, 0, particle.size);
    context.bezierCurveTo(-particle.size * 0.3, particle.size * 0.9, -particle.size * 0.8, particle.size * 0.6, -particle.size, 0);
    context.bezierCurveTo(-particle.size, -particle.size * 0.45, -particle.size * 0.25, -particle.size * 0.35, 0, -particle.size);
    context.fill();
    context.strokeStyle = isDark ? 'rgba(120, 53, 15, 0.35)' : 'rgba(124, 45, 18, 0.55)';
    context.lineWidth = 0.7;
    context.beginPath();
    context.moveTo(0, -particle.size * 0.75);
    context.lineTo(0, particle.size * 0.8);
    context.stroke();
  }

  context.restore();
}

export function SeasonEffect({ season, effectsEnabled }: SeasonEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!effectsEnabled || season === 'off') return;

    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const deviceMemory = 'deviceMemory' in navigator
      ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory)
      : undefined;
    const lowPowerDevice = (deviceMemory !== undefined && deviceMemory <= 4) || navigator.hardwareConcurrency <= 4;
    const simpleRendering = window.innerWidth < 768 || lowPowerDevice;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let frameId = 0;
    let lastTime = 0;
    let elapsed = 0;
    let isDark = document.documentElement.classList.contains('dark');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const particleCount = simpleRendering ? 15 : PARTICLE_COUNTS[season];
    const particles = Array.from(
      { length: particleCount },
      () => createParticle(width, height, season),
    );

    const resize = () => {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const scaleX = nextWidth / width;
      const scaleY = nextHeight / height;
      for (const particle of particles) {
        particle.x *= scaleX;
        particle.y *= scaleY;
      }
      width = nextWidth;
      height = nextHeight;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, simpleRendering ? 1 : 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      if (reducedMotion.matches) render(performance.now(), false);
    };

    const render = (timestamp: number, animate: boolean) => {
      const delta = lastTime === 0 ? 0 : Math.min((timestamp - lastTime) / 1000, 0.05);
      lastTime = timestamp;
      elapsed += delta;
      context.clearRect(0, 0, width, height);

      if (season === 'winter' && !simpleRendering) {
        const glow = context.createRadialGradient(width * 0.5, 0, 0, width * 0.5, 0, height * 0.9);
        glow.addColorStop(0, isDark ? 'rgba(99, 102, 241, 0.08)' : 'rgba(59, 130, 246, 0.04)');
        glow.addColorStop(1, isDark ? 'rgba(99, 102, 241, 0)' : 'rgba(59, 130, 246, 0)');
        context.fillStyle = glow;
        context.fillRect(0, 0, width, height);
      }

      for (const particle of particles) {
        if (animate) {
          particle.x += (particle.speedX + Math.sin(elapsed * 0.7 + particle.phase) * 8) * delta;
          particle.y += (particle.speedY + Math.sin(elapsed * 0.45 + particle.phase) * 3) * delta;
          particle.rotation += particle.rotationSpeed * delta;

          if (particle.y > height + particle.size) {
            particle.y = -particle.size;
            particle.x = Math.random() * width;
          } else if (particle.y < -particle.size) {
            particle.y = height + particle.size;
          }
          if (particle.x < -particle.size * 4) particle.x = width + particle.size;
          if (particle.x > width + particle.size * 4) particle.x = -particle.size;
        }
        drawParticle(context, particle, season, isDark, simpleRendering);
      }

      if (animate && !document.hidden) frameId = window.requestAnimationFrame(nextFrame);
    };

    const nextFrame = (timestamp: number) => render(timestamp, true);
    const startAnimation = () => {
      window.cancelAnimationFrame(frameId);
      lastTime = 0;
      if (reducedMotion.matches) {
        render(performance.now(), false);
      } else if (!document.hidden) {
        frameId = window.requestAnimationFrame(nextFrame);
      }
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
        lastTime = 0;
      } else {
        startAnimation();
      }
    };

    resize();
    startAnimation();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    reducedMotion.addEventListener('change', startAnimation);
    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark');
      render(performance.now(), false);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotion.removeEventListener('change', startAnimation);
      themeObserver.disconnect();
    };
  }, [effectsEnabled, season]);

  if (!effectsEnabled || season === 'off') return null;

  return <canvas ref={canvasRef} aria-hidden="true" className="season-effect-canvas fixed inset-0 w-full h-full pointer-events-none z-50" />;
}
