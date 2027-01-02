'use client';

import { ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Footer } from '@/components/layout/Footer';
import { Navigation } from '@/components/layout/Navigation';
import { OnboardingTrackModal } from '@/components/onboarding/OnboardingTrackModal';
import { useAuthStore } from '@/store/authStore';

function isPublicRoute(pathname: string) {
  return pathname === '/auth'
    || pathname.startsWith('/auth/')
    || pathname === '/'
    || pathname === '/about'
    || pathname === '/faq'
    || pathname === '/privacy'
    || pathname === '/terms'
    || pathname === '/courses'
    || pathname.startsWith('/courses/');
}

function AccessLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090B]" aria-label="Loading">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-indigo-400" />
    </main>
  );
}

export function AppAccess({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const currentUser = useAuthStore(state => state.currentUser);
  const initialized = useAuthStore(state => state.initialized);
  const publicRoute = isPublicRoute(pathname);
  const authRoute = pathname === '/auth' || pathname.startsWith('/auth/');
  const adminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const lessonRoute = pathname.startsWith('/learn/');

  useEffect(() => {
    if (!initialized || currentUser || publicRoute) return;
    const next = `${window.location.pathname}${window.location.search}`;
    router.replace(`/auth/login?next=${encodeURIComponent(next)}`);
  }, [currentUser, initialized, pathname, publicRoute, router]);

  if (authRoute) {
    return <div className="min-h-screen">{children}</div>;
  }

  if (publicRoute) {
    return (
      <>
        <Navigation />
        <OnboardingTrackModal />
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">{children}</div>
        <Footer />
      </>
    );
  }

  if (!initialized || !currentUser) {
    return <AccessLoading />;
  }

  if (adminRoute) {
    return <>{children}</>;
  }

  if (lessonRoute) {
    return (
      <>
        <Navigation />
        <OnboardingTrackModal />
        {children}
      </>
    );
  }

  return (
    <>
      <Navigation />
      <OnboardingTrackModal />
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">{children}</div>
      <Footer />
    </>
  );
}
