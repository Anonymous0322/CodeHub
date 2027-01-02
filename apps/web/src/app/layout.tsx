import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppAccess } from '@/components/auth/AppAccess';
import { SeasonProvider } from '@/components/effects/SeasonProvider';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { Providers } from '@/components/ui/providers';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'CodeHub — Learn to Code. Build Your Future.',
    template: '%s — CodeHub',
  },
  applicationName: 'CodeHub',
  description: 'Master programming from zero to hero. Interactive lessons, real-time code practice, and progress tracking.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://codehub-uz.vercel.app'),
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-96x96.png', type: 'image/png', sizes: '96x96' },
    ],
    apple: [{ url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' }],
  },
  manifest: '/site.webmanifest',
};

const themeInitScript = `
(function(){
  document.documentElement.classList.add('dark');
  try {
    var saved = localStorage.getItem('codehub-theme');
    var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    if (saved === 'light' || (!saved && prefersLight)) {
      document.documentElement.classList.add('theme-light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.remove('theme-light');
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-bg-primary text-text-primary antialiased">
        <Providers>
          <SeasonProvider>
            <AppAccess>{children}</AppAccess>
            <CommandPalette />
          </SeasonProvider>
        </Providers>
      </body>
    </html>
  );
}
