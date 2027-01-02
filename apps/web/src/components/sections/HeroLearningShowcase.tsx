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
  slug: string;
  title: string;
  point: Point3D;
  color: string;
}

const COURSE_COLORS = ['#818cf8', '#60a5fa', '#22d3ee', '#a5b4fc', '#38bdf8'];
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const AXIAL_TILT = (23.5 * Math.PI) / 180;

function createOrbitalCourses(courses: { id: string; slug: string; title: string }[]): OrbitalCourse[] {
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
      color: COURSE_COLORS[index % COURSE_COLORS.length],
    };
  });
}

function rotatePoint(point: Point3D, rotation: number, ringTilt = 0, ringTwist = 0): Point3D {
  const twistCos = Math.cos(ringTwist);
  const twistSin = Math.sin(ringTwist);
  const twistedX = point.x * twistCos - point.y * twistSin;
  const twistedY = point.x * twistSin + point.y * twistCos;
  const tiltCos = Math.cos(ringTilt);
  const tiltSin = Math.sin(ringTilt);
  const tiltedY = twistedY * tiltCos - point.z * tiltSin;
  const tiltedZ = twistedY * tiltSin + point.z * tiltCos;
  const axialY = tiltedY * Math.cos(AXIAL_TILT) - tiltedZ * Math.sin(AXIAL_TILT);
  const axialZ = tiltedY * Math.sin(AXIAL_TILT) + tiltedZ * Math.cos(AXIAL_TILT);

  return {
    x: twistedX * Math.cos(rotation) + axialZ * Math.sin(rotation),
    y: axialY,
    z: -twistedX * Math.sin(rotation) + axialZ * Math.cos(rotation),
  };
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
    let rotation = 0;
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
    ) => {
      const front: Point3D[] = [];
      const back: Point3D[] = [];
      const project = (point: Point3D) => {
        const rotated = rotatePoint(point, rotationAngle, ringTilt, ringTwist);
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
        (start.z + end.z >= 0 ? front : back).push(start, end);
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
      if (!reducedMotion) rotation += delta * (hoveredRef.current ? 0.12 : 0.34);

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

      const globeFill = context.createRadialGradient(
        centerX - radius * 0.32,
        centerY - radius * 0.38,
        radius * 0.08,
        centerX,
        centerY,
        radius,
      );
      globeFill.addColorStop(0, 'rgba(59,130,246,0.18)');
      globeFill.addColorStop(0.52, 'rgba(30,41,90,0.25)');
      globeFill.addColorStop(0.88, 'rgba(9,9,20,0.84)');
      globeFill.addColorStop(1, 'rgba(9,9,11,0.96)');
      context.beginPath();
      context.arc(centerX, centerY, radius, 0, Math.PI * 2);
      context.fillStyle = globeFill;
      context.fill();

      [
        { radius: orbitRadius, tilt: 0.93, twist: -0.48 },
        { radius: orbitRadius * 1.11, tilt: 0.7, twist: 0.65 },
        { radius: orbitRadius * 1.2, tilt: 1.08, twist: -1.1 },
      ].forEach(ring => {
        const points = Array.from({ length: 121 }, (_, index) => {
          const angle = (index / 120) * Math.PI * 2;
          return { x: Math.cos(angle) * ring.radius, y: Math.sin(angle) * ring.radius, z: 0 };
        });
        drawPath(points, radius, centerX, centerY, rotation, ring.tilt, ring.twist, true);
      });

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
        drawPath(points, radius, centerX, centerY, rotation);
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
        drawPath(points, radius, centerX, centerY, rotation);
      }

      for (let latitude = -60; latitude <= 60; latitude += 20) {
        const lat = (latitude * Math.PI) / 180;
        for (let longitude = 0; longitude < 360; longitude += 15) {
          const lon = (longitude * Math.PI) / 180;
          const point = rotatePoint({
            x: Math.cos(lat) * Math.cos(lon),
            y: Math.sin(lat),
            z: Math.cos(lat) * Math.sin(lon),
          }, rotation);
          const depthScale = 1 / (1 - point.z * 0.12);
          const x = centerX + point.x * radius * depthScale;
          const y = centerY + point.y * radius * depthScale;
          const frontFacing = point.z > 0;
          const dotRadius = frontFacing ? 1.35 + point.z * 0.65 : 0.7;
          context.beginPath();
          context.arc(x, y, dotRadius, 0, Math.PI * 2);
          context.fillStyle = frontFacing
            ? `rgba(129,140,248,${0.35 + point.z * 0.42})`
            : 'rgba(96,165,250,0.14)';
          context.fill();
        }
      }

      orbitalCoursesRef.current.forEach((course, index) => {
        const point = rotatePoint({
          x: course.point.x * orbitRadius,
          y: course.point.y * orbitRadius,
          z: course.point.z * orbitRadius,
        }, rotation);
        const depthScale = 1 / (1 - (point.z / radius) * 0.12);
        const element = courseRefs.current[course.id];
        if (!element) return;

        const depth = point.z / orbitRadius;
        const scale = 0.82 + ((depth + 1) / 2) * 0.2;
        element.style.transform = `translate3d(calc(-50% + ${(centerX + point.x * depthScale - centerX).toFixed(1)}px), calc(-50% + ${(centerY + point.y * depthScale - centerY).toFixed(1)}px), 0) scale(${scale.toFixed(3)})`;
        element.style.opacity = (0.48 + ((depth + 1) / 2) * 0.52).toFixed(3);
        element.style.zIndex = String(Math.round(10 + (depth + 1) * 10 + index / 100));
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
        onFocus={() => { hoveredRef.current = true; }}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hoveredRef.current = false;
        }}
        className="relative mx-auto h-[340px] w-full items-center justify-center sm:h-[420px]"
      >
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        {activeCourses.map(course => (
          <Link
            key={course.id}
            ref={element => { courseRefs.current[course.id] = element; }}
            href={`/courses/${course.slug}`}
            className="absolute left-1/2 top-1/2 flex max-w-[min(44vw,14rem)] items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-zinc-900/75 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur-md transition-colors hover:border-indigo-400/60 focus-visible:border-indigo-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
            style={{ opacity: 0, zIndex: 10 }}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full shadow-[0_0_10px_currentColor]"
              style={{ backgroundColor: course.color, color: course.color }}
            />
            <span className="truncate">{course.title}</span>
          </Link>
        ))}
      </div>
      {syncError && (
        <p role="status" className="mt-2 max-w-full text-center text-xs text-rose-300">
          {syncError}
        </p>
      )}
    </div>
  );
}
