'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'next/navigation';
import { offlineDb, isSupabaseConfigured, supabase, logOfflineAudit } from '@/lib/db';
import {
  Settings, Users, CreditCard, Sparkles, Building, Phone, Mail, MapPin,
  FileText, Languages, RefreshCw, LogOut, ExternalLink, AlertCircle, Clock, Check, Plus
} from 'lucide-react';

export default function OwnerDashboard() {
  const { user, tenant, logout, refreshSession, createAuditLog, getSubscriptionAlert } = useAuth();
  const { t, language, setLanguage, isRtl, formatCurrency } = useLanguage();
  const router = useRouter();

  // Redirect if not owner
  useEffect(() => {
    if (user && user.role !== 'owner') {
      router.push('/');
    }
  }, [user, router]);

  // Tab State
  const [activeTab, setActiveTab] = useState<'biz' | 'staff' | 'sub'>('biz');

  // Business config form
  const [bizName, setBizName] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [bizEmail, setBizEmail] = useState('');
  const [bizAddr, setBizAddr] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [bizCurrency, setBizCurrency] = useState('USD');
  const [isUpdatingBiz, setIsUpdatingBiz] = useState(false);

  // Staff roster list & form
  const [staffList, setStaffList] = useState<any[]>([]);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffRole, setStaffRole] = useState<'shop_staff' | 'barbershop_staff'>('shop_staff');
  const [staffPass, setStaffPass] = useState('staff123');
  const [staffError, setStaffError] = useState('');
  const [isAddingStaff, setIsAddingStaff] = useState(false);

  // Subscription submission form
  const [subAmount, setSubAmount] = useState('');
  const [payMethod, setPayMethod] = useState('mobile_money');
  const [transRef, setTransRef] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [subError, setSubError] = useState('');
  const [subSuccess, setSubSuccess] = useState(false);
  const [isSubmittingSub, setIsSubmittingSub] = useState(false);
  const [subHistory, setSubHistory] = useState<any[]>([]);

  // Seed default plan cost
  useEffect(() => {
    if (tenant) {
      setBizName(tenant.name);
      setBizPhone(tenant.phone || '');
      setBizEmail(tenant.email || '');
      setBizAddr(tenant.address || '');
      setReceiptNote(tenant.settings?.receipt_note || 'Thank you for your business!');
      setBizCurrency(tenant.settings?.currency || 'USD');
      
      const planCost = tenant.type === 'shop' ? '14.99' : '9.99';
      setSubAmount(planCost);
      
      // Default staff role according to business type
      setStaffRole(tenant.type === 'shop' ? 'shop_staff' : 'barbershop_staff');
    }
  }, [tenant]);

  // Load lists
  const loadStaffAndSubs = async () => {
    if (!tenant) return;
    try {
      if (isSupabaseConfigured && supabase) {
        const { data: staffData } = await supabase.from('profiles').select('*').eq('tenant_id', tenant.id);
        const { data: subData } = await supabase.from('subscriptions').select('*').eq('tenant_id', tenant.id).order('created_at', { ascending: false });
        
        setStaffList(staffData?.filter((p) => p.role !== 'owner') || []);
        setSubHistory(subData || []);
      } else {
        const allProfiles = offlineDb.select('profiles', (p) => p.tenant_id === tenant.id && p.role !== 'owner');
        const allSubs = offlineDb.select('subscriptions', (s) => s.tenant_id === tenant.id);
        setStaffList(allProfiles);
        setSubHistory(allSubs.sort((a, b) => b.created_at.localeCompare(a.created_at)));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadStaffAndSubs();
  }, [tenant]);

  // Update business info settings
  const handleUpdateBiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setIsUpdatingBiz(true);
    try {
      const updates = {
        name: bizName,
        phone: bizPhone,
        email: bizEmail,
        address: bizAddr,
        settings: {
          language,
          receipt_note: receiptNote,
          currency: bizCurrency
        }
      };

      if (isSupabaseConfigured && supabase) {
        await supabase.from('tenants').update(updates).eq('id', tenant.id);
      } else {
        offlineDb.update('tenants', tenant.id, updates, user?.id, 'TENANT_SETTINGS_UPDATED', updates);
      }

      await createAuditLog('UPDATE_BUSINESS_INFO', { bizName });
      await refreshSession();
      alert('Business information updated successfully.');
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdatingBiz(false);
    }
  };

  // Add staff user
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError('');
    setIsAddingStaff(true);

    if (!staffName || !staffEmail || !staffPhone) {
      setStaffError('Please enter all required fields.');
      setIsAddingStaff(false);
      return;
    }

    try {
      const staffId = `staff-${Math.random().toString(36).substr(2, 9)}`;
      const newStaff = {
        id: staffId,
        tenant_id: tenant?.id,
        email: staffEmail,
        role: staffRole,
        name: staffName,
        phone: staffPhone,
        password: staffPass // seed password for simulated offline log
      };

      if (isSupabaseConfigured && supabase) {
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email: staffEmail,
          password: staffPass,
          options: {
            data: {
              name: staffName,
              role: staffRole,
              tenant_id: tenant?.id
            }
          }
        });
        if (authErr) throw authErr;
        
        if (authData.user) {
          // Relate properly in profiles table
          await supabase.from('profiles').update({ tenant_id: tenant?.id }).eq('id', authData.user.id);
        }
      } else {
        offlineDb.insert('profiles', newStaff);
        logOfflineAudit(tenant?.id || null, user?.id || 'unknown', 'STAFF_ADDED', { email: staffEmail });
      }

      await createAuditLog('CREATE_STAFF_ACCOUNT', { staffEmail, role: staffRole });
      await loadStaffAndSubs();
      setShowAddStaffModal(false);
      
      // Reset form
      setStaffName('');
      setStaffEmail('');
      setStaffPhone('');
    } catch (err: any) {
      setStaffError(err.message || 'Error creating staff member');
    } finally {
      setIsAddingStaff(false);
    }
  };

  // Submit manual subscription payment reference
  const handleSubmitSub = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubError('');
    setSubSuccess(false);
    setIsSubmittingSub(true);

    if (!transRef || !subAmount) {
      setSubError('Please fill out transaction details');
      setIsSubmittingSub(false);
      return;
    }

    try {
      const newSub = {
        tenant_id: tenant?.id,
        plan_type: tenant?.type === 'shop' ? 'shop_monthly' : 'barbershop_monthly',
        amount: parseFloat(subAmount),
        payment_method: payMethod,
        transaction_ref: transRef,
        payment_date: payDate,
        status: 'pending'
      };

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('subscriptions').insert(newSub);
        if (error) throw error;
      } else {
        offlineDb.insert('subscriptions', newSub, user?.id, 'SUBSCRIPTION_SUBMITTED', { ref: transRef });
      }

      await createAuditLog('SUBMIT_SUBSCRIPTION_REF', { transRef });
      setSubSuccess(true);
      setTransRef('');
      loadStaffAndSubs();
    } catch (err: any) {
      setSubError(err.message || 'Error submitting payment reference');
    } finally {
      setIsSubmittingSub(false);
    }
  };

  // Check Expiry State
  const alertInfo = getSubscriptionAlert();
  const isDeactivated = alertInfo?.type === 'expired';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="bg-slate-900/80 border-b border-slate-800 px-6 py-4 flex justify-between items-center sticky top-0 z-30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-brand-600 to-emerald-500 flex items-center justify-center">
            <Building className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white tracking-wider flex items-center gap-1.5">
              {tenant ? tenant.name : 'Business Console'}
              <span className="text-[9px] bg-slate-800 text-brand-400 px-2 py-0.5 rounded border border-slate-700 font-bold uppercase">
                {tenant?.type === 'shop' ? 'Shop POS' : 'Barber'}
              </span>
            </h2>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest">{t('owner_dashboard')}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Main Redirect Button */}
          {!isDeactivated && tenant && (
            <button
              onClick={() => router.push(tenant.type === 'shop' ? '/shop' : '/barbershop')}
              className="glass-btn text-xs py-2 px-4 flex items-center gap-1.5"
            >
              <span>Go to POS/Console</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          <button onClick={logout} className="glass-btn-secondary py-2 text-xs flex items-center gap-1.5">
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </header>

      {/* Subscription Warnings and Reminders Banner */}
      {alertInfo && alertInfo.type !== 'none' && (
        <div className={`px-6 py-3.5 flex items-center gap-3 border-b text-xs font-semibold ${
          alertInfo.type === 'expired' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
          alertInfo.type === 'grace' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
          'bg-slate-800/80 border-slate-700/60 text-slate-300'
        }`}>
          <AlertCircle className="w-4 h-4 animate-bounce shrink-0" />
          <div className="flex-1">
            {alertInfo.type === 'expired' && t('sub_alert_inactive')}
            {alertInfo.type === 'grace' && `${t('sub_alert_grace')} (${alertInfo.days} days left in grace period)`}
            {alertInfo.type === 'due' && t('sub_alert_due')}
            {alertInfo.type === 'warning_3' && t('sub_alert_three_days')}
            {alertInfo.type === 'warning_7' && t('sub_alert_seven_days')}
          </div>
          <button
            onClick={() => setActiveTab('sub')}
            className="px-3 py-1 bg-slate-900 border border-slate-700 rounded-lg hover:border-slate-500 text-[10px] uppercase font-bold"
          >
            Renew Now
          </button>
        </div>
      )}

      {/* Main Body GRID */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Navigation Sidebar */}
        <div className="lg:col-span-3 space-y-2">
          <button
            onClick={() => !isDeactivated && setActiveTab('biz')}
            disabled={isDeactivated}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2.5 transition-all ${
              isDeactivated ? 'opacity-40 cursor-not-allowed' :
              activeTab === 'biz' ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/15' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Settings className="w-4.5 h-4.5" />
            <span>{t('owner_business_info')}</span>
          </button>

          <button
            onClick={() => !isDeactivated && setActiveTab('staff')}
            disabled={isDeactivated}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2.5 transition-all ${
              isDeactivated ? 'opacity-40 cursor-not-allowed' :
              activeTab === 'staff' ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/15' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Users className="w-4.5 h-4.5" />
            <span>{t('owner_staff_mgmt')}</span>
          </button>

          <button
            onClick={() => setActiveTab('sub')}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2.5 transition-all ${
              activeTab === 'sub' ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/15' : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <CreditCard className="w-4.5 h-4.5" />
            <span>{t('owner_sub_plan')}</span>
          </button>
        </div>

        {/* Content panel */}
        <div className="lg:col-span-9">
          
          {/* TAB 1: BUSINESS SETTINGS */}
          {activeTab === 'biz' && !isDeactivated && (
            <div className="glass-panel p-6 space-y-6">
              <div>
                <h3 className="text-base font-bold text-white">{t('owner_business_info')}</h3>
                <p className="text-xs text-slate-400 mt-1">Configure layout preferences, footer receipts, and metadata.</p>
              </div>

              <form onSubmit={handleUpdateBiz} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('sa_business_name')}</label>
                    <input
                      type="text"
                      required
                      value={bizName}
                      onChange={(e) => setBizName(e.target.value)}
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('phone')}</label>
                    <input
                      type="text"
                      value={bizPhone}
                      onChange={(e) => setBizPhone(e.target.value)}
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('email')}</label>
                    <input
                      type="email"
                      required
                      value={bizEmail}
                      onChange={(e) => setBizEmail(e.target.value)}
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('address')}</label>
                    <input
                      type="text"
                      value={bizAddr}
                      onChange={(e) => setBizAddr(e.target.value)}
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs text-slate-300 font-semibold">{t('owner_receipt_note')}</label>
                    <input
                      type="text"
                      value={receiptNote}
                      onChange={(e) => setReceiptNote(e.target.value)}
                      placeholder="e.g. Items cannot be returned after 7 days"
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('select_language')}</label>
                    <div className="flex items-center gap-1.5 mt-1 bg-slate-900 border border-slate-700 p-1 rounded-xl">
                      {(['en', 'so', 'ar'] as const).map((lang) => (
                        <button
                          type="button"
                          key={lang}
                          onClick={() => setLanguage(lang)}
                          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg ${
                            language === lang ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {lang === 'en' ? 'EN' : lang === 'so' ? 'SO' : 'AR'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">Currency</label>
                    <select
                      value={bizCurrency}
                      onChange={(e) => setBizCurrency(e.target.value)}
                      className="w-full glass-input text-xs mt-1"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="SOS">SOS (Sh.So.)</option>
                      <option value="AED">AED (د.إ)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingBiz}
                  className="glass-btn text-xs py-2 px-5 mt-4"
                >
                  {isUpdatingBiz ? 'Saving...' : t('save_changes')}
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: STAFF LIST */}
          {activeTab === 'staff' && !isDeactivated && (
            <div className="glass-panel p-6 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-white">{t('owner_staff_mgmt')}</h3>
                  <p className="text-xs text-slate-400 mt-1">Manage user profiles and roles inside your business.</p>
                </div>
                <button
                  onClick={() => setShowAddStaffModal(true)}
                  className="glass-btn text-xs py-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('owner_add_staff')}</span>
                </button>
              </div>

              <div className="divide-y divide-slate-800/80">
                {staffList.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-xs">
                    No staff profiles configured yet. Click "Add Staff Member" to seed.
                  </div>
                ) : (
                  staffList.map((st) => (
                    <div key={st.id} className="py-3 flex justify-between items-center">
                      <div>
                        <h4 className="text-xs font-bold text-white">{st.name}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">{st.email} • {st.phone}</p>
                      </div>
                      <span className="text-[10px] bg-slate-800 text-brand-400 border border-slate-700 px-2 py-0.5 rounded font-mono uppercase font-bold">
                        {st.role}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SUBSCRIPTION & BILLING */}
          {activeTab === 'sub' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* Plan cards */}
              <div className="md:col-span-7 space-y-6">
                <div className="glass-panel p-6 space-y-4">
                  <h3 className="text-base font-bold text-white">Payment Submission Desk</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Submit your payment reference key. Our administrative super admins will review and extend your account database within minutes.
                  </p>

                  <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Current Cost:</span>
                      <span className="font-bold text-brand-400">
                        {tenant?.type === 'shop' ? '$14.99/mo (Shop Pro)' : '$9.99/mo (Barbershop Elite)'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Valid Access Until:</span>
                      <span className="font-mono text-white font-bold">
                        {tenant ? new Date(tenant.subscription_expires_at).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                  </div>

                  {subError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg">
                      {subError}
                    </div>
                  )}

                  {subSuccess && (
                    <div className="p-3 bg-brand-500/10 border border-brand-500/25 text-brand-400 text-xs font-semibold rounded-lg flex items-center gap-1">
                      <Check className="w-4 h-4" />
                      Payment reference received. Super admin verification pending.
                    </div>
                  )}

                  <form onSubmit={handleSubmitSub} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      <div className="space-y-1">
                        <label className="text-xs text-slate-300 font-semibold">{t('owner_payment_method')}</label>
                        <select
                          value={payMethod}
                          onChange={(e) => setPayMethod(e.target.value)}
                          className="w-full glass-input text-xs"
                        >
                          <option value="mobile_money">Mobile Money (EVC / Zaad)</option>
                          <option value="cash">Cash / Bank Transfer</option>
                          <option value="card">Credit Card</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs text-slate-300 font-semibold">{t('owner_amount')}</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={subAmount}
                          onChange={(e) => setSubAmount(e.target.value)}
                          className="w-full glass-input text-xs"
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs text-slate-300 font-semibold">{t('owner_transaction_ref')} *</label>
                        <input
                          type="text"
                          required
                          value={transRef}
                          onChange={(e) => setTransRef(e.target.value)}
                          placeholder="e.g. TXN-11224455"
                          className="w-full glass-input text-xs font-mono"
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs text-slate-300 font-semibold">Payment Date</label>
                        <input
                          type="date"
                          value={payDate}
                          onChange={(e) => setPayDate(e.target.value)}
                          className="w-full glass-input text-xs"
                        />
                      </div>

                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingSub}
                      className="w-full glass-btn text-xs"
                    >
                      {isSubmittingSub ? 'Submitting...' : t('owner_submit_payment')}
                    </button>
                  </form>
                </div>
              </div>

              {/* Sub history list */}
              <div className="md:col-span-5 space-y-4">
                <div className="glass-panel p-6 space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-1.5">History</h4>
                  
                  <div className="space-y-3 max-h-[380px] overflow-y-auto">
                    {subHistory.length === 0 ? (
                      <p className="text-[10px] text-slate-500 text-center py-4">No previous submissions.</p>
                    ) : (
                      subHistory.map((sh) => (
                        <div key={sh.id} className="p-3 bg-slate-900/60 border border-slate-850 rounded-xl space-y-1">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="font-bold text-white font-mono">{sh.transaction_ref}</span>
                            <span className={`px-1.5 py-0.5 rounded font-bold uppercase text-[8px] ${
                              sh.status === 'approved' ? 'bg-brand-500/10 text-brand-400' :
                              sh.status === 'rejected' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'
                            }`}>
                              {sh.status}
                            </span>
                          </div>
                          <div className="flex justify-between text-[9px] text-slate-500">
                            <span>{sh.payment_date}</span>
                            <span className="text-white font-bold">{formatCurrency(parseFloat(sh.amount))}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>

      </main>

      {/* ADD STAFF MODAL */}
      {showAddStaffModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-8 max-w-md w-full">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-brand-500" />
              {t('owner_add_staff')}
            </h3>

            {staffError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg">
                {staffError}
              </div>
            )}

            <form onSubmit={handleAddStaff} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">{t('name')} *</label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Employee Name"
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">{t('email')} *</label>
                <input
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="staff@business.com"
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">{t('phone')} *</label>
                <input
                  type="text"
                  required
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  placeholder="+252..."
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">Staff Password *</label>
                <input
                  type="password"
                  required
                  value={staffPass}
                  onChange={(e) => setStaffPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">{t('owner_staff_role')} *</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as 'shop_staff' | 'barbershop_staff')}
                  className="w-full glass-input text-xs"
                >
                  {tenant?.type === 'shop' ? (
                    <option value="shop_staff">Shop Cashier Staff</option>
                  ) : (
                    <option value="barbershop_staff">Barber Stylist Staff</option>
                  )}
                </select>
              </div>

              <div className="flex gap-4 border-t border-slate-800/80 pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  className="glass-btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingStaff}
                  className="glass-btn text-xs"
                >
                  {isAddingStaff ? 'Adding...' : 'Save Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
