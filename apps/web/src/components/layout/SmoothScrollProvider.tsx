'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollProvider() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    // Keep native scrolling inside Admin Panel for dense tables/modals
    if (pathname?.startsWith('/admin')) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Animate marked .gsap-reveal sections AND primary page containers across ALL routes
    const revealTimer = window.setTimeout(() => {
      const explicitReveals = gsap.utils.toArray<HTMLElement>('.gsap-reveal');
      const fallbackSections = explicitReveals.length === 0
        ? gsap.utils.toArray<HTMLElement>('main > section, main > div > section').slice(0, 12)
        : [];
      const elements = [...explicitReveals, ...fallbackSections];

      elements.forEach((el, index) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            delay: fallbackSections.length > 0 && index === 0 ? 0.05 : 0,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          },
        );
      });
      ScrollTrigger.refresh();
    }, 60);

    return () => {
      window.clearTimeout(revealTimer);
      gsap.ticker.remove(onTick);
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
      lenis.destroy();
    };
  }, [pathname]);

  return null;
}
