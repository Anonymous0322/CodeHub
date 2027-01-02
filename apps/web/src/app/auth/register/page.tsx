'use client';

import Link from 'next/link';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { useI18n } from '@/components/ui/providers';

export default function RegisterPage() {
  const { t } = useI18n();

  return (
    <div className="relative flex min-h-[calc(100vh-68px)] items-center justify-center overflow-hidden bg-[#09090B] px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(79,70,229,0.18),transparent_58%)]"
      />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/10 font-mono text-sm font-bold text-indigo-300"
          >
            &lt;/&gt;
          </Link>
          <h1 className="font-[Space_Grotesk] text-3xl font-semibold text-white">
            {t('registerTitle')}
          </h1>
          <p className="mt-2 text-sm text-slate-400">{t('registerSubtitle')}</p>
        </div>
        <RegisterForm />
        <p className="mt-6 text-center text-sm text-slate-500">
          {t('registerAlready')}{' '}
          <Link
            href="/auth/login"
            className="text-indigo-300 transition-colors hover:text-blue-200"
          >
            {t('registerSignIn')}
          </Link>
        </p>
      </div>
    </div>
  );
}
