'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef } from 'react';
import { useCourseStore } from '@/store/courseStore';

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface OrbitalCourse {
  id: string;
  slug?: string;
  title: string;
  languageCode: string;
  iconUrl?: string | null;
  point: Point3D;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const AXIAL_TILT = (23.5 * Math.PI) / 180;
const MIN_TILT = -Math.PI / 3;
const MAX_TILT = Math.PI / 3;

function createOrbitalCourses(courses: {
  id: string;
  slug?: string;
  title: string;
  languageCode: string;
  iconUrl?: string | null;
}[]): OrbitalCourse[] {
  return courses.map((course, index) => {
    const y = 1 - (2 * (index + 0.5)) / courses.length;
    const horizontalRadius = Math.sqrt(1 - y * y);
    const angle = index * GOLDEN_ANGLE;

    return {
      ...course,
      point: {
        x: Math.cos(angle) * horizontalRadius,
        y,
        z: Math.sin(angle) * horizontalRadius,
      },
    };
  });
}

function rotatePoint(
  point: Point3D,
  rotation: number,
  ringTilt = 0,
  ringTwist = 0,
  dragTilt = 0,
): Point3D {
  const twistCos = Math.cos(ringTwist);
  const twistSin = Math.sin(ringTwist);
  const twistedX = point.x * twistCos - point.y * twistSin;
  const twistedY = point.x * twistSin + point.y * twistCos;
  const tiltCos = Math.cos(ringTilt);
  const tiltSin = Math.sin(ringTilt);
  const tiltedY = twistedY * tiltCos - point.z * tiltSin;
  const tiltedZ = twistedY * tiltSin + point.z * tiltCos;
  const axialTilt = AXIAL_TILT + dragTilt;
  const axialY = tiltedY * Math.cos(axialTilt) - tiltedZ * Math.sin(axialTilt);
  const axialZ = tiltedY * Math.sin(axialTilt) + tiltedZ * Math.cos(axialTilt);

  return {
    x: twistedX * Math.cos(rotation) + axialZ * Math.sin(rotation),
    y: axialY,
    z: -twistedX * Math.sin(rotation) + axialZ * Math.cos(rotation),
  };
}

function CourseBrandIcon({ title, languageCode }: Pick<OrbitalCourse, 'title' | 'languageCode'>) {
  const course = `${title} ${languageCode}`.toLowerCase();

  if (course.includes('html')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7">
        <path fill="#e34f26" d="M3 2h18l-1.64 18L12 22l-7.36-2L3 2Z" />
        <text x="12" y="17" fill="#fff" fontSize="13" fontWeight="700" textAnchor="middle">5</text>
      </svg>
    );
  }

  if (course.includes('css')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7">
        <path fill="#1572b6" d="M3 2h18l-1.64 18L12 22l-7.36-2L3 2Z" />
        <text x="12" y="17" fill="#fff" fontSize="13" fontWeight="700" textAnchor="middle">3</text>
      </svg>
    );
  }

  if (course.includes('javascript') || course.includes('java script') || course.includes(' js')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7">
        <path fill="#f7df1e" d="M2 2h20v20H2z" />
        <path fill="#111" d="M13.1 17.2c.4.65.9 1.12 1.9 1.12.8 0 1.3-.4 1.3-.95 0-.66-.53-.9-1.4-1.28l-.48-.21c-1.4-.6-2.3-1.35-2.3-2.94 0-1.46 1.12-2.57 2.87-2.57 1.25 0 2.15.43 2.8 1.56l-1.53.98c-.34-.6-.7-.83-1.27-.83-.57 0-.93.36-.93.83 0 .58.36.82 1.2 1.18l.48.2c1.65.71 2.55 1.43 2.55 3.06 0 1.76-1.38 2.72-3.23 2.72-1.8 0-2.96-.86-3.53-1.99l1.57-.88ZM6.3 17.37c.32.57.6 1.05 1.3 1.05.67 0 1.1-.26 1.1-1.28v-6.66h1.94v6.69c0 2.01-1.18 2.93-2.9 2.93-1.56 0-2.47-.81-2.93-1.79l1.49-.94Z" />
      </svg>
    );
  }

  if (course.includes('typescript') || course.includes(' ts')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7">
        <path fill="#3178c6" d="M2 2h20v20H2z" />
        <path fill="#fff" d="M11 11H6v1.8h1.55V19h1.9v-6.2H11V11Zm7.65.15c-.48-.24-1.08-.35-1.79-.35-1.78 0-2.91.9-2.91 2.35 0 1.24.75 1.83 2.18 2.43.94.4 1.26.65 1.26 1.12 0 .5-.43.78-1.13.78-.73 0-1.45-.23-2.1-.67l-.62 1.6c.72.48 1.72.75 2.78.75 1.93 0 3.1-.9 3.1-2.42 0-1.2-.65-1.84-2.24-2.5-.94-.39-1.24-.63-1.24-1.06 0-.42.37-.7.97-.7.58 0 1.13.16 1.67.49l.62-1.51Z" />
      </svg>
    );
  }

  if (course.includes('python')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7">
        <path fill="#3776ab" d="M11.8 2c-4.2 0-4 .0-4 .0C5.2 2 4 3.1 4 5.2v2.3h4.8v.8H2.9C1.5 8.3 1 9.8 1 12s.5 3.7 1.9 3.7h1.3v-2.1c0-1.7 1.4-3.1 3.1-3.1h5.1c1.3 0 2.4-1.1 2.4-2.4V5.2C14.8 3.1 13.8 2 11.8 2Zm-2.6 2.1a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8Z" />
        <path fill="#ffd43b" d="M12.2 22c4.2 0 4 0 4 0 2.6 0 3.8-1.1 3.8-3.2v-2.3h-4.8v-.8h5.9c1.4 0 1.9-1.5 1.9-3.7s-.5-3.7-1.9-3.7h-1.3v2.1c0 1.7-1.4 3.1-3.1 3.1h-5.1c-1.3 0-2.4 1.1-2.4 2.4v2.9c0 2.1 1 3.2 3 3.2Zm2.6-2.1a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z" />
      </svg>
    );
  }

  if (course.includes('react')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-[#61dafb] stroke-[1.5]">
        <ellipse cx="12" cy="12" rx="10" ry="3.8" />
        <ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(120 12 12)" />
        <circle cx="12" cy="12" r="1.5" className="fill-[#61dafb]" />
      </svg>
    );
  }

  return (
    <span aria-hidden="true" className="text-sm font-bold uppercase tracking-tight text-indigo-700 dark:text-indigo-300">
      {languageCode.slice(0, 2)}
    </span>
  );
}

export function HeroLearningShowcase() {
  const courses = useCourseStore(state => state.courses);
  const initialized = useCourseStore(state => state.initialized);
  const syncError = useCourseStore(state => state.syncError);
  const initialize = useCourseStore(state => state.initialize);
  const activeCourses = useMemo(
    () => createOrbitalCourses(courses.filter(course => course.isActive)),
    [courses],
  );
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const courseRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const hoveredRef = useRef(false);
  const orbitalCoursesRef = useRef(activeCourses);
  const rotationRef = useRef(0);
  const tiltRef = useRef(0);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
  } | null>(null);
  const draggedRef = useRef(false);
  const angularVelocityRef = useRef({ rotation: 0, tilt: 0 });
  const resumeAutoRotationRef = useRef(0);

  useEffect(() => {
    if (!initialized) void initialize();
  }, [initialize, initialized]);

  useEffect(() => {
    orbitalCoursesRef.current = activeCourses;
  }, [activeCourses]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!stage || !canvas || !context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let previousTime = performance.now();
    let frameId = 0;

    const resize = () => {
      const bounds = stage.getBoundingClientRect();
      const pixelRatio = window.devicePixelRatio || 1;
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();

    const drawPath = (
      points: Point3D[],
      radius: number,
      centerX: number,
      centerY: number,
      rotationAngle: number,
      ringTilt = 0,
      ringTwist = 0,
      orbital = false,
      surfaceSide: 'all' | 'back' | 'front' = 'all',
    ) => {
      const front: Point3D[] = [];
      const back: Point3D[] = [];
      const project = (point: Point3D) => {
        const rotated = rotatePoint(point, rotationAngle, ringTilt, ringTwist, tiltRef.current);
        const depthScale = 1 / (1 - (rotated.z / radius) * 0.12);
        return {
          x: centerX + rotated.x * depthScale,
          y: centerY + rotated.y * depthScale,
          z: rotated.z / radius,
        };
      };
      const projected = points.map(project);
      const orbitalGradient = orbital
        ? context.createLinearGradient(centerX - radius, centerY, centerX + radius, centerY)
        : null;
      orbitalGradient?.addColorStop(0, 'rgba(99,102,241,0.12)');
      orbitalGradient?.addColorStop(0.45, 'rgba(59,130,246,0.34)');
      orbitalGradient?.addColorStop(1, 'rgba(6,182,212,0.18)');

      for (let index = 0; index < projected.length - 1; index += 1) {
        const start = projected[index];
        const end = projected[index + 1];
        const side = start.z + end.z >= 0 ? 'front' : 'back';
        if (surfaceSide === 'all' || surfaceSide === side) {
          (side === 'front' ? front : back).push(start, end);
        }
      }

      for (const [segments, color, alpha, lineWidth] of [
        [back, '99a6ff', 0.11, 0.65],
        [front, '7188ff', 0.2, 0.8],
      ] as const) {
        context.beginPath();
        for (let index = 0; index < segments.length; index += 2) {
          context.moveTo(segments[index].x, segments[index].y);
          context.lineTo(segments[index + 1].x, segments[index + 1].y);
        }
        context.strokeStyle = orbital && orbitalGradient
          ? orbitalGradient
          : `rgba(${color === '99a6ff' ? '153,166,255' : '113,136,255'},${alpha})`;
        context.globalAlpha = orbital ? (alpha < 0.15 ? 0.42 : 0.85) : 1;
        context.lineWidth = lineWidth;
        context.stroke();
      }
      context.globalAlpha = 1;
    };

    const draw = (now: number) => {
      const delta = Math.min(0.05, (now - previousTime) / 1000);
      previousTime = now;
      if (!dragRef.current) {
        const velocity = angularVelocityRef.current;
        if (now < resumeAutoRotationRef.current) {
          rotationRef.current += velocity.rotation * delta;
          tiltRef.current = Math.max(MIN_TILT, Math.min(MAX_TILT, tiltRef.current + velocity.tilt * delta));
          const friction = Math.pow(0.06, delta);
          velocity.rotation *= friction;
          velocity.tilt *= friction;
        } else if (!reducedMotion) {
          rotationRef.current += delta * (hoveredRef.current ? 0.12 : 0.34);
        }
      }

      context.clearRect(0, 0, width, height);
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = Math.min(width * 0.26, height * 0.29, 128);
      const orbitRadius = Math.min(radius * 1.62, width * 0.24, height * 0.37);

      const ambientGlow = context.createRadialGradient(centerX, centerY, radius * 0.2, centerX, centerY, radius * 2);
      ambientGlow.addColorStop(0, 'rgba(99,102,241,0.12)');
      ambientGlow.addColorStop(0.48, 'rgba(59,130,246,0.055)');
      ambientGlow.addColorStop(1, 'rgba(9,9,11,0)');
      context.fillStyle = ambientGlow;
      context.fillRect(0, 0, width, height);

      const orbitalRings = [
        { radius: orbitRadius, tilt: 0.93, twist: -0.48 },
        { radius: orbitRadius * 1.11, tilt: 0.7, twist: 0.65 },
        { radius: orbitRadius * 1.2, tilt: 1.08, twist: -1.1 },
      ].map(ring => {
        const points = Array.from({ length: 121 }, (_, index) => {
          const angle = (index / 120) * Math.PI * 2;
          return { x: Math.cos(angle) * ring.radius, y: Math.sin(angle) * ring.radius, z: 0 };
        });
        return { ...ring, points };
      });
      orbitalRings.forEach(ring => {
        drawPath(ring.points, radius, centerX, centerY, rotationRef.current, ring.tilt, ring.twist, true, 'back');
      });

      const globePaths: Point3D[][] = [];
      for (let latitude = -75; latitude <= 75; latitude += 15) {
        const lat = (latitude * Math.PI) / 180;
        const points = Array.from({ length: 49 }, (_, index) => {
          const longitude = (index / 48) * Math.PI * 2;
          return {
            x: radius * Math.cos(lat) * Math.cos(longitude),
            y: radius * Math.sin(lat),
            z: radius * Math.cos(lat) * Math.sin(longitude),
          };
        });
        globePaths.push(points);
      }

      for (let longitude = 0; longitude < 180; longitude += 15) {
        const lon = (longitude * Math.PI) / 180;
        const points = Array.from({ length: 33 }, (_, index) => {
          const latitude = -Math.PI / 2 + (index / 32) * Math.PI;
          return {
            x: radius * Math.cos(latitude) * Math.cos(lon),
            y: radius * Math.sin(latitude),
            z: radius * Math.cos(latitude) * Math.sin(lon),
          };
        });
        globePaths.push(points);
      }

      const globeDots: { x: number; y: number; z: number }[] = [];
      for (let latitude = -60; latitude <= 60; latitude += 20) {
        const lat = (latitude * Math.PI) / 180;
        for (let longitude = 0; longitude < 360; longitude += 15) {
          const lon = (longitude * Math.PI) / 180;
          const point = rotatePoint({
            x: Math.cos(lat) * Math.cos(lon),
            y: Math.sin(lat),
            z: Math.cos(lat) * Math.sin(lon),
          }, rotationRef.current, 0, 0, tiltRef.current);
          const depthScale = 1 / (1 - point.z * 0.12);
          globeDots.push({
            x: centerX + point.x * radius * depthScale,
            y: centerY + point.y * radius * depthScale,
            z: point.z,
          });
        }
      }

      globePaths.forEach(points => drawPath(points, radius, centerX, centerY, rotationRef.current, 0, 0, false, 'back'));
      globeDots.filter(point => point.z <= 0).forEach(point => {
        context.beginPath();
        context.arc(point.x, point.y, 0.7, 0, Math.PI * 2);
        context.fillStyle = 'rgba(96,165,250,0.14)';
        context.fill();
      });

      const globeFill = context.createRadialGradient(
        centerX - radius * 0.32,
        centerY - radius * 0.38,
        radius * 0.08,
        centerX,
        centerY,
        radius,
      );
      context.beginPath();
      context.arc(centerX, centerY, radius, 0, Math.PI * 2);
      context.fillStyle = '#09090B';
      context.fill();
      globeFill.addColorStop(0, 'rgba(9,9,11,0.96)');
      globeFill.addColorStop(1, 'rgba(12,16,33,0.96)');
      context.beginPath();
      context.arc(centerX, centerY, radius, 0, Math.PI * 2);
      context.fillStyle = globeFill;
      context.fill();

      globePaths.forEach(points => drawPath(points, radius, centerX, centerY, rotationRef.current, 0, 0, false, 'front'));
      globeDots.filter(point => point.z > 0).forEach(point => {
        context.beginPath();
        context.arc(point.x, point.y, 1.35 + point.z * 0.65, 0, Math.PI * 2);
        context.fillStyle = `rgba(129,140,248,${0.35 + point.z * 0.42})`;
        context.fill();
      });
      orbitalRings.forEach(ring => {
        drawPath(ring.points, radius, centerX, centerY, rotationRef.current, ring.tilt, ring.twist, true, 'front');
      });

      orbitalCoursesRef.current.forEach(course => {
        const point = rotatePoint({
          x: course.point.x * orbitRadius,
          y: course.point.y * orbitRadius,
          z: course.point.z * orbitRadius,
        }, rotationRef.current, 0, 0, tiltRef.current);
        const depthScale = 1 / (1 - (point.z / radius) * 0.12);
        const element = courseRefs.current[course.id];
        if (!element) return;

        const inFront = point.z >= 0;
        const scale = inFront ? 1 : 0.9;
        element.style.transform = `translate3d(calc(-50% + ${(centerX + point.x * depthScale - centerX).toFixed(1)}px), calc(-50% + ${(centerY + point.y * depthScale - centerY).toFixed(1)}px), 0) scale(${scale.toFixed(3)})`;
        element.style.opacity = inFront ? '1' : '0.55';
        element.style.zIndex = inFront ? '20' : '1';
        element.style.pointerEvents = inFront ? 'auto' : 'none';
      });

      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="flex w-full flex-col items-center">
      <div
        ref={stageRef}
        role="group"
        aria-label="Explore courses"
        onMouseEnter={() => { hoveredRef.current = true; }}
        onMouseLeave={() => { hoveredRef.current = false; }}
        onPointerDown={event => {
          if (event.button !== 0) return;
          dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            lastX: event.clientX,
            lastY: event.clientY,
            lastTime: performance.now(),
          };
          angularVelocityRef.current = { rotation: 0, tilt: 0 };
          draggedRef.current = false;
        }}
        onPointerMove={event => {
          const drag = dragRef.current;
          if (!drag || drag.pointerId !== event.pointerId) return;
          const now = performance.now();
          const elapsed = Math.max(1, now - drag.lastTime) / 1000;
          const deltaX = event.clientX - drag.lastX;
          const deltaY = event.clientY - drag.lastY;
          if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 4) draggedRef.current = true;
          const rotationDelta = deltaX * 0.008;
          const tiltDelta = deltaY * 0.008;
          rotationRef.current += rotationDelta;
          tiltRef.current = Math.max(MIN_TILT, Math.min(MAX_TILT, tiltRef.current + tiltDelta));
          angularVelocityRef.current = {
            rotation: Math.max(-3, Math.min(3, rotationDelta / elapsed)),
            tilt: Math.max(-3, Math.min(3, tiltDelta / elapsed)),
          };
          drag.lastX = event.clientX;
          drag.lastY = event.clientY;
          drag.lastTime = now;
        }}
        onPointerUp={event => {
          if (dragRef.current?.pointerId !== event.pointerId) return;
          dragRef.current = null;
          resumeAutoRotationRef.current = performance.now() + 1200;
        }}
        onPointerLeave={event => {
          if (dragRef.current?.pointerId !== event.pointerId) return;
          dragRef.current = null;
          resumeAutoRotationRef.current = performance.now() + 1200;
        }}
        onFocus={() => { hoveredRef.current = true; }}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hoveredRef.current = false;
        }}
        className="relative mx-auto h-[340px] w-full touch-none cursor-grab items-center justify-center active:cursor-grabbing sm:h-[420px]"
      >
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full" />
        {activeCourses.map(course => (
          <Link
            key={course.id}
            ref={element => { courseRefs.current[course.id] = element; }}
            href={`/courses/${course.slug || course.id}`}
            aria-label={course.title}
            draggable={false}
            onClick={event => {
              if (draggedRef.current) {
                event.preventDefault();
                draggedRef.current = false;
              }
            }}
            className="group absolute left-1/2 top-1/2 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-md backdrop-blur-md transition-[border-color,box-shadow] hover:border-indigo-400/60 hover:shadow-indigo-500/20 focus-visible:border-indigo-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:border-white/15 dark:bg-zinc-900/90 dark:shadow-lg"
            style={{ opacity: 0, zIndex: 1, pointerEvents: 'none' }}
          >
            <span className="pointer-events-none absolute bottom-[calc(100%+0.6rem)] left-1/2 z-30 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 opacity-0 shadow-lg transition-all group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 dark:border-white/10 dark:bg-zinc-950/95 dark:text-white">
              {course.title}
            </span>
            {course.iconUrl ? (
              <img src={course.iconUrl} alt="" className="h-7 w-7 object-contain" />
            ) : (
              <CourseBrandIcon title={course.title} languageCode={course.languageCode} />
            )}
          </Link>
        ))}
      </div>
      {syncError && (
        <p role="status" className="mt-2 max-w-full text-center text-xs text-rose-700 dark:text-rose-300">
          {syncError}
        </p>
      )}
    </div>
  );
}
