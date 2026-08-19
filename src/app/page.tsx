'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'next/navigation';
import {
  Shield, Key, Mail, Sparkles, Languages, Check, ArrowRight,
  BarChart3, Users, ShoppingCart, Scissors
} from 'lucide-react';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { t, language, setLanguage, isRtl } = useLanguage();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Redirect logged-in users immediately
  useEffect(() => {
    if (user) {
      if (user.role === 'super_admin') router.replace('/super-admin');
      else if (user.role === 'owner') router.replace('/owner');
      else if (user.role === 'shop_staff') router.replace('/shop');
      else if (user.role === 'barbershop_staff') router.replace('/barbershop');
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        const cleanEmail = email.trim().toLowerCase();
        if (cleanEmail === 'admin@gmail.com') {
          router.replace('/super-admin');
        }
      } else {
        setErrorMsg(res.error || t('invalid_credentials'));
      }
    } catch (err: any) {
      setErrorMsg(err?.message || t('invalid_credentials'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const features = [
    {
      icon: <ShoppingCart className="w-5 h-5" />,
      color: 'text-brand-400',
      bg: 'bg-brand-500/10',
      title: language === 'ar' ? 'نقطة البيع والمبيعات' : language === 'so' ? 'Iibka & Lacag Qaadashada' : 'POS & Sales',
      desc: language === 'ar' ? 'سجّل المبيعات بسرعة، أصدر الإيصالات وتتبع المدفوعات.' : language === 'so' ? 'Diiwaan iibka si degdeg ah, soo saari reseet oo la socodsii lacag bixinta.' : 'Record sales instantly, print receipts and track every payment.',
    },
    {
      icon: <Users className="w-5 h-5" />,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      title: language === 'ar' ? 'إدارة العملاء والديون' : language === 'so' ? 'Macaamiisha & Deynta' : 'Customers & Debt',
      desc: language === 'ar' ? 'تتبع حسابات العملاء وأرصدة الديون وسجلات الدفع.' : language === 'so' ? 'La socodsii xisaabaadka macaamiisha, deynta iyo lacag bixinta.' : 'Track customer accounts, debt balances and payment history.',
    },
    {
      icon: <Scissors className="w-5 h-5" />,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10',
      title: language === 'ar' ? 'إدارة الحلاقين والخدمات' : language === 'so' ? 'Timojireyaasha & Adeegyada' : 'Barbershop & Services',
      desc: language === 'ar' ? 'قائمة الانتظار الحية، تقسيم العمولات وتقارير الأرباح.' : language === 'so' ? 'Saf suugid nool, kala qaybinta komishan iyo warbixinta dakhliga.' : 'Live queue, commission splits and daily earnings reports.',
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      title: language === 'ar' ? 'التقارير والأداء' : language === 'so' ? 'Warbixinta & Waxqabadka' : 'Reports & Performance',
      desc: language === 'ar' ? 'تقارير الأعمال في الوقت الفعلي، الإيرادات والإحصائيات.' : language === 'so' ? 'Warbixinta ganacsiga ee xaaladda dhabta, dakhliga iyo xogta.' : 'Real-time business reports, revenue tracking and analytics.',
    },
  ];

  return (
    <div
      className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-900 flex flex-col"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Top Bar */}
      <nav className="w-full px-4 md:px-8 py-4 flex justify-between items-center border-b border-slate-800/60">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-brand-500/20 shrink-0">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-widest text-white uppercase">NIDAAM</h1>
            <p className="text-[9px] text-brand-400 uppercase tracking-widest font-semibold hidden sm:block">
              {t('platform_tagline')}
            </p>
          </div>
        </div>

        {/* Language Switcher */}
        <div className="flex items-center gap-1 bg-slate-800/80 border border-slate-700/80 rounded-xl p-1">
          <Languages className="w-3.5 h-3.5 text-slate-400 ml-2 hidden sm:block" />
          {(['en', 'so', 'ar'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => setLanguage(lang)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-150 ${
                language === lang
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {lang === 'en' ? 'EN' : lang === 'so' ? 'SO' : 'AR'}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 md:py-12">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

          {/* Left Side – Marketing */}
          <div className="lg:col-span-7 space-y-8 animate-fade-in">
            {/* Headline */}
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/25 text-brand-400 text-xs font-bold uppercase rounded-full tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                {language === 'ar' ? 'منصة الأعمال الذكية' : language === 'so' ? 'Barnaamijka Ganacsiga Casriga Ah' : 'Smart Business Platform'}
              </span>

              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
                {language === 'ar' ? (
                  <>
                    إدارة أعمالك{' '}
                    <span className="bg-gradient-to-r from-brand-400 to-emerald-400 bg-clip-text text-transparent">
                      بذكاء وسهولة
                    </span>
                  </>
                ) : language === 'so' ? (
                  <>
                    Maamul Ganacsigaaga{' '}
                    <span className="bg-gradient-to-r from-brand-400 to-emerald-400 bg-clip-text text-transparent">
                      Si Caqli-Gal Ah
                    </span>
                  </>
                ) : (
                  <>
                    Smart Business{' '}
                    <span className="bg-gradient-to-r from-brand-400 to-emerald-400 bg-clip-text text-transparent">
                      Management Made Simple
                    </span>
                  </>
                )}
              </h2>

              <p className="text-slate-400 max-w-lg leading-relaxed text-sm md:text-base">
                {language === 'ar'
                  ? 'نظام NIDAAM يمكّنك من إدارة مبيعاتك، عملائك، موظفيك، خدماتك، مخزونك وأداء أعمالك من منصة واحدة متكاملة.'
                  : language === 'so'
                  ? 'NIDAAM waxay kuu ogolaanaysaa maamulka iibkaaga, macaamiishaada, shaqaalahaada, adeegyadaada, kaydkaaga iyo waxqabadka ganacsigaaga hal meeshaa.'
                  : 'Manage your sales, customers, staff, services, inventory and business performance from one modern platform.'}
              </p>
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {features.map((f, i) => (
                <div
                  key={i}
                  className="glass-panel p-4 flex gap-3 items-start hover:border-slate-600/60 transition-all duration-200"
                >
                  <div className={`p-2 rounded-lg ${f.bg} ${f.color} shrink-0 mt-0.5`}>
                    {f.icon}
                  </div>
                  <div>
                    <p className={`text-xs font-bold uppercase tracking-wide ${f.color} mb-1`}>
                      {f.title}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap gap-4 text-xs text-slate-500">
              {[
                { icon: <Check className="w-3 h-3 text-emerald-500" />, text: language === 'ar' ? 'تشفير البيانات' : language === 'so' ? 'Xogta Aaminsan' : 'Secure Data' },
                { icon: <Check className="w-3 h-3 text-emerald-500" />, text: language === 'ar' ? 'يعمل على الجوال' : language === 'so' ? 'Telefoonka Shaqeeya' : 'Mobile Ready' },
                { icon: <Check className="w-3 h-3 text-emerald-500" />, text: language === 'ar' ? 'دعم متعدد اللغات' : language === 'so' ? 'Luuqaddo Badan' : 'Multi-language' },
                { icon: <Check className="w-3 h-3 text-emerald-500" />, text: language === 'ar' ? 'عملاء متعددون' : language === 'so' ? 'Ganacsiyo Badan' : 'Multi-tenant' },
              ].map((b, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  {b.icon}
                  {b.text}
                </span>
              ))}
            </div>
          </div>

          {/* Right Side – Login Form */}
          <div className="lg:col-span-5 w-full animate-slide-up">
            <div className="glass-panel p-6 sm:p-8 shadow-2xl relative overflow-hidden">
              {/* Decorative glows */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

              {/* Form header */}
              <div className="text-center mb-7 relative">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-brand-500/20 mx-auto mb-4">
                  <Shield className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-2xl font-extrabold text-white">{t('login_title')}</h3>
                <p className="text-xs text-slate-400 mt-1.5">{t('login_subtitle')}</p>
              </div>

              {/* Error */}
              {errorMsg && (
                <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping shrink-0" />
                  {errorMsg}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4 relative">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                    {t('email')}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@business.com"
                      className="glass-input pl-11"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                    {language === 'ar' ? 'كلمة المرور' : language === 'so' ? 'Erayga Sirta' : 'Password'}
                  </label>
                  <div className="relative">
                    <Key className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="glass-input pl-11"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  id="login-btn"
                  className="glass-btn w-full mt-6 py-3.5 font-bold text-base"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  ) : (
                    <>
                      <span>{t('login_btn')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Footer */}
              <div className="mt-7 pt-5 border-t border-slate-700/40 text-center">
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {language === 'ar'
                    ? '🔒 للموظفين المصرح لهم فقط. NIDAAM – نظام إدارة أعمال آمن.'
                    : language === 'so'
                    ? '🔒 Shaqaalaha u oggolaada kaliya. NIDAAM – Nidaamka Maamulka Ganacsiga.'
                    : '🔒 Authorized personnel only. NIDAAM – Smart Business Management.'}
                </p>
              </div>
            </div>

            {/* Help text below card */}
            <p className="text-center text-xs text-slate-600 mt-4">
              {language === 'ar' ? 'هل تحتاج مساعدة؟ تواصل مع المسؤول' : language === 'so' ? 'Caawimaad ma u baahan tahay? La xidhiidh maamulaha' : 'Need help? Contact your system administrator.'}
            </p>
          </div>

        </div>
      </div>

      {/* Footer */}
      <footer className="w-full py-4 px-6 border-t border-slate-800/40 text-center">
        <p className="text-[11px] text-slate-600">
          © {new Date().getFullYear()} <span className="font-bold text-slate-500">NIDAAM</span> — Smart Business Management Made Simple
        </p>
      </footer>
    </div>
  );
}
