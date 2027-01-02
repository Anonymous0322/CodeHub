'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/authStore';
import { useI18n } from '@/components/ui/providers';
import { getPostAuthDestination } from '@/lib/postAuthDestination';
import { OAuthButtons } from '@/components/auth/OAuthButtons';

const RegisterSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

type RegisterFormValues = z.infer<typeof RegisterSchema>;

export function RegisterForm() {
  const router = useRouter();
  const { t, tr } = useI18n();
  const { register: registerUser, resendConfirmation } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const localizedSchema = RegisterSchema.extend({
    name: z
      .string()
      .min(
        2,
        tr(
          "Ism kamida 2 ta belgidan iborat bo'lishi kerak",
          'Имя должно содержать не менее 2 символов',
          'Name must contain at least 2 characters'
        )
      ),
    email: z
      .string()
      .email(
        tr(
          "Email manzilni to'g'ri kiriting",
          'Введите корректный адрес электронной почты',
          'Enter a valid email address'
        )
      ),
    password: z
      .string()
      .min(
        6,
        tr(
          "Parol kamida 6 ta belgidan iborat bo'lishi kerak",
          'Пароль должен содержать не менее 6 символов',
          'Password must contain at least 6 characters'
        )
      ),
  });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(localizedSchema),
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setConfirmationEmail(null);

    const res = await registerUser(data.name, data.email, data.password);
    setLoading(false);

    if (res.success) {
      const currentUser = useAuthStore.getState().currentUser;
      if (currentUser?.email.toLowerCase() === data.email.trim().toLowerCase()) {
        const defaultDestination =
          currentUser.role === 'creator' || currentUser.role === 'admin' ? '/admin' : '/courses';
        router.push(getPostAuthDestination(defaultDestination));
      } else {
        setSuccessMsg(
          tr(
            'Hisob yaratildi. Emailingizni tasdiqlang.',
            'Аккаунт создан. Подтвердите адрес электронной почты.',
            'Account created. Please confirm your email address.'
          )
        );
        setConfirmationEmail(data.email);
      }
    } else {
      const message =
        res.message ||
        tr(
          'Röyxatdan ötişda xatolik yuz berdi.',
          'Не удалось зарегистрироваться.',
          'Registration failed.'
        );
      setErrorMsg(message);
      if (message.includes('Tasdiqlash xatlarini yuborish limiti')) {
        setConfirmationEmail(data.email);
      }
    }
  };

  const handleResendConfirmation = async () => {
    if (!confirmationEmail) return;
    setResending(true);
    setErrorMsg(null);
    const result = await resendConfirmation(confirmationEmail);
    setResending(false);
    if (result.success) {
      setSuccessMsg(
        tr(
          'Tasdiqlaş xati emailingizga qayta yuborildi.',
          'Письмо с подтверждением отправлено повторно.',
          'The confirmation email has been resent.'
        )
      );
    } else {
      setErrorMsg(result.message);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-md">
        <h2 className="mb-6 text-center text-2xl font-bold text-white">{t('registerFormTitle')}</h2>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-500/30 bg-red-500/15 p-3 text-center text-xs font-medium text-red-300"
          >
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/15 p-3 text-center text-xs font-medium text-emerald-300"
          >
            {successMsg}
          </div>
        )}
        {confirmationEmail && (
          <button
            type="button"
            onClick={handleResendConfirmation}
            disabled={resending}
            className="mb-4 w-full text-center text-xs text-indigo-300 transition-colors hover:text-blue-200 disabled:opacity-50"
          >
            {resending
              ? tr('Xat yuborilmoqda...', 'Отправка письма...', 'Sending email...')
              : tr(
                  'Tasdiqlaş xatini qayta yuboriş',
                  'Отправить письмо повторно',
                  'Resend confirmation email'
                )}
          </button>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="register-name" className="mb-1 block text-sm text-slate-300">
              {tr('Ism', 'Имя', 'Name')}
            </label>
            <input
              {...register('name')}
              id="register-name"
              type="text"
              autoComplete="name"
              placeholder={tr('Ismingizni kiriting', 'Введите имя', 'Enter your name')}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'register-name-error' : undefined}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-indigo-400/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.name && (
              <p id="register-name-error" className="mt-1 text-xs text-rose-300">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-email" className="mb-1 block text-sm text-slate-300">
              {tr('Email', 'Электронная почта', 'Email')}
            </label>
            <input
              {...register('email')}
              id="register-email"
              type="email"
              placeholder={tr('Email manzilingizni kiriting', 'Введите email', 'Enter your email')}
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-indigo-400/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.email && (
              <p id="register-email-error" className="mt-1 text-xs text-rose-300">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="register-password" className="mb-1 block text-sm text-slate-300">
              {tr('Parol', 'Пароль', 'Password')}
            </label>
            <div className="relative">
              <input
                {...register('password')}
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder={tr(
                  'Kamida 6 ta belgi',
                  'Не менее 6 символов',
                  'At least 6 characters'
                )}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'register-password-error' : undefined}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 pr-12 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-indigo-400/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword
                    ? tr('Parolni yashirish', 'Скрыть пароль', 'Hide password')
                    : tr("Parolni ko'rsatish", 'Показать пароль', 'Show password')
                }
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-3 flex items-center text-slate-400 transition-colors hover:text-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                {showPassword ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7-.4 1.1-1.3 2.4-2.5 3.5M6.2 6.2C3.8 7.8 2.6 10 2.5 12c.5 1.2 1.7 3 4.2 4.9A9.5 9.5 0 0012 19c1 0 2-.2 2.9-.5"
                    />
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"
                    />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                )}
              </button>
            </div>
            {errors.password && (
              <p id="register-password-error" className="mt-1 text-xs text-rose-300">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full gap-2 !bg-gradient-to-r !from-indigo-500 !to-blue-500 !shadow-lg !shadow-indigo-500/20 disabled:cursor-wait disabled:opacity-70"
          >
            {loading && (
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            )}
            {loading ? t('submittingRegister') : t('submitRegister')}
          </Button>
        </form>
        <OAuthButtons />
      </div>
    </div>
  );
}
