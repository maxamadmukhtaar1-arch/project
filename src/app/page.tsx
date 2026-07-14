'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'next/navigation';
import { Shield, Key, Mail, Sparkles, Languages, Check, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const { user, login, logout } = useAuth();
  const { t, language, setLanguage, isRtl } = useLanguage();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If user is already logged in, redirect them immediately to their dashboard
  useEffect(() => {
    if (user) {
      if (user.role === 'super_admin') {
        router.push('/super-admin');
      } else if (user.role === 'owner') {
        router.push('/owner');
      } else if (user.role === 'shop_staff') {
        router.push('/shop');
      } else if (user.role === 'barbershop_staff') {
        router.push('/barbershop');
      }
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const success = await login(email, password);
      if (!success) {
        setErrorMsg(t('invalid_credentials'));
      }
    } catch (err) {
      setErrorMsg(t('invalid_credentials'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePreseedLogin = async (preSeedEmail: string, preSeedPass: string) => {
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const success = await login(preSeedEmail, preSeedPass);
      if (!success) {
        setErrorMsg(t('invalid_credentials'));
      }
    } catch (err) {
      setErrorMsg(t('invalid_credentials'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const demoAccounts = [
    { email: 'admin@gmail.com', pass: 'admin123', label: t('role_super_admin'), desc: 'Manage all tenants & payments' },
    { email: 'owner1@gmail.com', pass: 'owner123', label: `${t('role_owner')} (Shop)`, desc: 'POS billing, sales reports, & settings' },
    { email: 'owner2@gmail.com', pass: 'owner123', label: `${t('role_owner')} (Barber)`, desc: 'Queue flow, staff split, & revenue' },
    { email: 'cashier@gmail.com', pass: 'staff123', label: t('role_shop_staff'), desc: 'Checkout customers & manage debt' },
    { email: 'barber@gmail.com', pass: 'staff123', label: t('role_barbershop_staff'), desc: 'Track queue & complete haircuts' },
    { email: 'expired@gmail.com', pass: 'owner123', label: 'Expired Owner Account', desc: 'Demo deactivation / grace period alert' }
  ];

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-900 flex flex-col items-center justify-center p-4 md:p-8">
      
      {/* Top Header & Localization */}
      <div className="w-full max-w-6xl flex justify-between items-center mb-8 no-print">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wider text-white">NIDAAM</h1>
            <p className="text-[10px] text-brand-500 uppercase tracking-widest font-semibold">{t('platform_tagline')}</p>
          </div>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/80 rounded-xl p-1 shadow-md">
          <Languages className="w-4 h-4 text-slate-400 mx-2" />
          {(['en', 'so', 'ar'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => setLanguage(lang)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 ${
                language === lang
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {lang === 'en' ? 'EN' : lang === 'so' ? 'SO' : 'AR'}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid */}
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Product Intro & Demo Credentials */}
        <div className="lg:col-span-7 flex flex-col justify-center h-full space-y-6">
          <div className="space-y-3">
            <span className="px-3 py-1 bg-brand-500/10 border border-brand-500/30 text-brand-500 text-xs font-bold uppercase rounded-full tracking-widest inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              SaaS Engine 2.0 Ready
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              {language === 'ar' ? (
                <>
                  منصة رقمية متكاملة <br/>
                  <span className="bg-gradient-to-r from-brand-400 to-emerald-500 bg-clip-text text-transparent">
                    لإدارة الأعمال التجارية
                  </span>
                </>
              ) : language === 'so' ? (
                <>
                  Maamul Dhamaystiran oo <br/>
                  <span className="bg-gradient-to-r from-brand-400 to-emerald-500 bg-clip-text text-transparent">
                    Ganacsigaaga Casriga ah
                  </span>
                </>
              ) : (
                <>
                  Enterprise Business <br/>
                  <span className="bg-gradient-to-r from-brand-400 to-emerald-500 bg-clip-text text-transparent">
                    Management Platform
                  </span>
                </>
              )}
            </h2>
            <p className="text-slate-400 max-w-lg leading-relaxed text-sm md:text-base">
              A comprehensive multi-tenant management portal configured for retail outlets, supermarkets, and service barbershops. Toggle translation options in Somali, English, and Arabic.
            </p>
          </div>

          {/* Seed accounts cards */}
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-6 space-y-4 shadow-xl backdrop-blur-md">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
              <Check className="w-4 h-4 text-brand-500" />
              {t('demo_users_helper')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {demoAccounts.map((account, idx) => (
                <button
                  key={idx}
                  onClick={() => handlePreseedLogin(account.email, account.pass)}
                  className="flex flex-col text-left p-3.5 bg-slate-900/60 border border-slate-800 hover:border-brand-500/60 rounded-xl transition-all duration-200 group active:scale-[0.98]"
                >
                  <div className="flex justify-between items-center w-full mb-1">
                    <span className="text-xs font-bold text-slate-200 group-hover:text-brand-400 transition-colors">
                      {account.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-brand-400 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <span className="text-[11px] text-slate-500 group-hover:text-slate-400 transition-colors">
                    {account.email} / {account.pass}
                  </span>
                  <p className="text-[10px] text-slate-600 mt-2 line-clamp-1 italic">
                    {account.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Secure Login Form */}
        <div className="lg:col-span-5 w-full">
          <div className="glass-panel p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-brand-500/5 rounded-full blur-2xl"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl"></div>

            <div className="text-center mb-6">
              <h3 className="text-2xl font-extrabold text-white">{t('login_title')}</h3>
              <p className="text-xs text-slate-400 mt-1.5">{t('login_subtitle')}</p>
            </div>

            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  {t('email')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@business.com"
                    className="w-full glass-input pl-11"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  Password
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full glass-input pl-11"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full glass-btn mt-6 py-3 font-semibold relative overflow-hidden"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
                ) : (
                  <>
                    <span>{t('login_btn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-700/40 text-center">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                Authorized Personnel Only • No Public Sign-up
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
