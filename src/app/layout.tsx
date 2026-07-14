import React from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ThemeWrapper } from '@/components/ThemeWrapper';
import './globals.css';

export const metadata = {
  title: 'NIDAAM - Professional SaaS Management Platform',
  description: 'Enterprise multi-tenant management platform for shops and barbershops with POS billing, commission splits, and debt tracking.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ThemeWrapper>{children}</ThemeWrapper>
      </AuthProvider>
    </LanguageProvider>
  );
}
