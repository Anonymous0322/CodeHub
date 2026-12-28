'use client';

import { useEffect, useState } from 'react';
import { HeroSection } from '@/components/page/HeroSection';
import { PathMatcherSection } from '@/components/page/PathMatcherSection';
import { InteractivePathShowcase } from '@/components/page/InteractivePathShowcase';
import { BentoGuaranteeSection } from '@/components/page/BentoGuaranteeSection';
import { ProjectsPreviewSection } from '@/components/page/ProjectsPreviewSection';
import { BeginnerFaqCta } from '@/components/page/BeginnerFaqCta';
import { LanguageCards } from '@/components/page/LanguageCards';
import { StatsSection } from '@/components/page/StatsSection';
import { useI18n } from '@/components/providers';
import { useCourseStore } from '@/store/courseStore';
import { getSupabase } from '@/lib/supabase';

export default function HomePage() {
  const { t, tr, language } = useI18n();
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [membersLive, setMembersLive] = useState(false);
  const [memberCountError, setMemberCountError] = useState('');
  const courses = useCourseStore(state => state.courses).filter(course => course.isActive);

  useEffect(() => {
    let cancelled = false;
    let receivedRealtimeUpdate = false;
    const supabase = getSupabase();
    const channel = supabase
      .channel('public:project-members')
      .on('broadcast', { event: 'member_count_updated' }, ({ payload }) => {
        const count = Number(payload?.count);
        if (!Number.isSafeInteger(count) || count < 0) return;
        receivedRealtimeUpdate = true;
        setMemberCount(count);
        setMemberCountError('');
      })
      .subscribe(status => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED') {
          setMembersLive(true);
          setMemberCountError('');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setMembersLive(false);
          setMemberCountError(tr('Realtime ulanişida xatolik.', 'Ошибка подключения к обновлениям в реальном времени.', 'Realtime connection failed.'));
        } else if (status === 'CLOSED') {
          setMembersLive(false);
        }
      });

    void Promise.resolve(supabase.rpc('get_project_member_count')).then(({ data, error }) => {
      if (error) throw error;
      const count = Number(data);
      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error('Supabase loyiha a’zolari sonini noto‘g‘ri qaytardi.');
      }
      if (!cancelled && !receivedRealtimeUpdate) setMemberCount(count);
    }).catch(() => {
      if (cancelled) return;
      setMemberCountError(tr('A’zolar sonini yuklab bölmadi.', 'Не удалось загрузить число участников.', 'Could not load the member count.'));
    });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [tr]);

  const localizedCourses = courses.map(course => ({
    label: course.translations?.[language]?.title || course.title,
    desc: course.translations?.[language]?.description || course.description,
    iconPath: course.iconUrl || `/images/logos/${course.languageCode}.svg`,
    slug: course.slug,
  }));

  const stats = [
    { label: t('statsCourses'), value: String(courses.length), icon: 'courses' },
    { label: t('statsLessons'), value: String(courses.reduce((count, course) => count + (course.levels?.length || 0), 0)), icon: 'lessons' },
    {
      label: t('statsMembers'),
      value: memberCount === null ? '—' : String(memberCount),
      icon: 'learners',
      statusLabel: membersLive ? tr('Jonli', 'В реальном времени', 'Live') : tr('Ulanmoqda…', 'Подключение…', 'Connecting…'),
      statusError: memberCountError,
    },
  ];

  return (
    <div className="bg-[#050711]">
      {/* 1. Hero with continuously rotating 3D Orbital Sphere */}
      <HeroSection ctaLink="/projects" />

      {/* 2. Codecademy-style Interactive Goal-Based Path Matcher */}
      <PathMatcherSection />

      {/* 3. Live Courses Grid from Supabase */}
      <section id="languages" className="gsap-reveal relative border-b border-white/[0.08] bg-[#080d1d] py-12 sm:py-16">
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-neon-cyan">{t('basics')}</p>
              <h2 className="font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl">{t('choose')}</h2>
            </div>
            <a href="/courses" className="hidden text-xs font-semibold text-neon-cyan transition-colors hover:underline sm:block">
              {t('viewAll')} →
            </a>
          </div>
          <LanguageCards languages={localizedCourses} />
        </div>
      </section>

      {/* 4. Interactive Zero-to-Developer 4-Stage Learning Roadmap */}
      <InteractivePathShowcase courseCount={courses.length} />

      {/* 5. Boot.dev-style Asymmetric Bento Guarantee Grid */}
      <BentoGuaranteeSection />

      {/* 6. Scrimba-style Real Projects You Actually Build */}
      <ProjectsPreviewSection />

      {/* 7. Live Supabase Platform Statistics */}
      <section className="gsap-reveal border-b border-white/[0.08] bg-[#080d1d] py-12 sm:py-16">
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
          <h2 className="mb-8 text-center font-[Space_Grotesk] text-2xl font-bold text-white sm:text-3xl gradient-text">
            {t('byTheNumbers')}
          </h2>
          <StatsSection stats={stats} />
        </div>
      </section>

      {/* 8. Beginner FAQ Accordion + High-Impact Conversion CTA */}
      <BeginnerFaqCta />
    </div>
  );
}
