import React from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ThemeWrapper } from '@/components/ThemeWrapper';
import './globals.css';

export const metadata = {
  title: 'NIDAAM – Smart Business Management Made Simple',
  description:
    'NIDAAM is a modern business management platform that helps businesses manage sales, customers, staff, services, inventory and business performance easily.',
  applicationName: 'NIDAAM',
  keywords: [
    'business management',
    'POS system',
    'barbershop management',
    'shop management',
    'Somaliland business',
    'SaaS',
    'sales tracking',
    'staff management',
  ],
  authors: [{ name: 'NIDAAM' }],
  creator: 'NIDAAM',
  publisher: 'NIDAAM',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    title: 'NIDAAM – Smart Business Management Made Simple',
    description:
      'Manage your sales, customers, staff, services, inventory and business performance from one modern platform.',
    siteName: 'NIDAAM',
  },
  twitter: {
    card: 'summary',
    title: 'NIDAAM – Smart Business Management Made Simple',
    description:
      'Manage your sales, customers, staff, services, inventory and business performance from one modern platform.',
  },
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  manifest: '/manifest.json',
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#6366f1',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="NIDAAM" />
        <link rel="apple-touch-icon" href="/favicon.svg" />
      </head>
      <body>
        <LanguageProvider>
          <AuthProvider>
            <ThemeWrapper>{children}</ThemeWrapper>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
