import type { Metadata } from 'next';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: 'دكان مصمم - DokanMosmm | أفضل منصة لتحميل الملفات التصميمية',
  description: 'دكان مصمم هو أول منصة عربية لتحميل الملفات التصميمية من مواقع متعددة بأفضل الأسعار. صور، فيكتور، فيديوهات وملفات صوتية من Shutterstock وغيرها.',
  keywords: 'تصميم, صور, فيكتور, تحميل, shutterstock, freepik, مصمم, ملفات تصميمية',
  authors: [{ name: 'DokanMosmm Team' }],
  openGraph: {
    title: 'دكان مصمم - DokanMosmm',
    description: 'أفضل منصة عربية لتحميل الملفات التصميمية',
    url: 'https://dmosmm.com',
    siteName: 'دكان مصمم',
    locale: 'ar_SA',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'دكان مصمم - DokanMosmm',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'دكان مصمم - DokanMosmm',
    description: 'أفضل منصة عربية لتحميل الملفات التصميمية',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
  },
};

import SessionProvider from '@/components/providers/SessionProvider';
import { ThemeProvider } from '@/contexts/ThemeContext';
import PriceAlertsInitializer from '@/components/system/PriceAlertsInitializer';
import ConsoleSilencer from '@/components/utils/ConsoleSilencer';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale} dir="rtl" className="scroll-smooth">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0ea5e9" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="font-arabic bg-white dark:bg-gray-900 text-accent-900 dark:text-gray-100 antialiased transition-colors duration-300">
        {/* Silences browser console logs unless explicitly enabled via env */}
        <ConsoleSilencer />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            <SessionProvider>
              <PriceAlertsInitializer />
              <div className="min-h-screen flex flex-col">
                {children}
              </div>
            </SessionProvider>
          </ThemeProvider>
        </NextIntlClientProvider>

        {/* Analytics Scripts (no console logging) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Google Analytics or other analytics code can go here.
              // Ensure it does not emit console logs in production.
            `,
          }}
        />
      </body>
    </html>
  );
}
