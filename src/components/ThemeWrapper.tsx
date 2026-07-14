'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export const ThemeWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isRtl, language } = useLanguage();
  const { loading } = useAuth();

  return (
    <html lang={language} dir={isRtl ? 'rtl' : 'ltr'} className="dark">
      <body className={`bg-slate-900 text-slate-100 min-h-screen antialiased select-none font-sans overflow-x-hidden ${isRtl ? 'font-arabic' : ''}`}>
        {loading ? (
          <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center gap-4 z-50">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-slate-800 border-t-brand-500 animate-spin"></div>
              <Loader2 className="w-6 h-6 text-brand-500 animate-pulse absolute" />
            </div>
            <div className="text-slate-400 font-medium tracking-wide text-sm">
              {language === 'ar' ? 'جاري تحميل النظام...' : language === 'so' ? 'Nidaamka ayaa la rarayaa...' : 'Initializing System...'}
            </div>
          </div>
        ) : (
          children
        )}
      </body>
    </html>
  );
};
export default ThemeWrapper;
