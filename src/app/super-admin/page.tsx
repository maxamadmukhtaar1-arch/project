'use client';

import React, { useState, useEffect } from 'react';
import { useAuth, TenantStatus } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'next/navigation';
import { offlineDb, isSupabaseConfigured, supabase } from '@/lib/db';
import {
  Building2, Users, Receipt, ShieldAlert, Plus, LogOut, CheckCircle2,
  XCircle, AlertTriangle, Trash2, Eye, Calendar, DollarSign, RefreshCw, Languages, Search
} from 'lucide-react';

export default function SuperAdminDashboard() {
  const { user, logout, createAuditLog } = useAuth();
  const { t, language, setLanguage, isRtl, formatCurrency } = useLanguage();
  const router = useRouter();

  // Redirect if not super admin
  useEffect(() => {
    if (user && user.role !== 'super_admin') {
      router.push('/');
    }
  }, [user, router]);

  // Tab State
  const [activeTab, setActiveTab] = useState<'tenants' | 'subscriptions' | 'audits'>('tenants');

  // Database lists
  const [tenants, setTenants] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Search states
  const [tenantSearch, setTenantSearch] = useState('');

  // Form states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newBizName, setNewBizName] = useState('');
  const [newBizType, setNewBizType] = useState<'shop' | 'barbershop'>('shop');
  const [newBizPhone, setNewBizPhone] = useState('');
  const [newBizEmail, setNewBizEmail] = useState('');
  const [newBizAddr, setNewBizAddr] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerPass, setNewOwnerPass] = useState('owner123');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Drilldown / Inspection state
  const [inspectedTenant, setInspectedTenant] = useState<any | null>(null);
  const [inspectedData, setInspectedData] = useState<any>({
    customers: [],
    sales: [],
    debts: [],
    services: [],
    barberRevenue: [],
    waitingList: []
  });

  // Load Data
  const loadData = async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data: tenantData } = await supabase.from('tenants').select('*');
        const { data: profileData } = await supabase.from('profiles').select('*');
        const { data: subData } = await supabase.from('subscriptions').select('*').order('created_at', { ascending: false });
        const { data: auditData } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false });

        setTenants(tenantData || []);
        setProfiles(profileData || []);
        setSubscriptions(subData || []);
        setAuditLogs(auditData || []);
      } catch (err) {
        console.error('Supabase load error:', err);
      }
    } else {
      // Offline LocalStorage DB queries
      setTenants(offlineDb.select('tenants'));
      setProfiles(offlineDb.select('profiles'));
      setSubscriptions(offlineDb.select('subscriptions').sort((a, b) => b.created_at.localeCompare(a.created_at)));
      setAuditLogs(offlineDb.select('audit_logs').sort((a, b) => b.created_at.localeCompare(a.created_at)));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Drilldown inspection of a tenant's internal database
  const handleInspectTenant = (tenant: any) => {
    setInspectedTenant(tenant);
    if (isSupabaseConfigured && supabase) {
      // Fetch related records from Supabase
      Promise.all([
        supabase.from('customers').select('*').eq('tenant_id', tenant.id),
        supabase.from('sales').select('*').eq('tenant_id', tenant.id),
        supabase.from('debts').select('*').eq('tenant_id', tenant.id),
        supabase.from('services').select('*').eq('tenant_id', tenant.id),
        supabase.from('barber_revenue').select('*').eq('tenant_id', tenant.id),
        supabase.from('waiting_list').select('*').eq('tenant_id', tenant.id)
      ]).then(([custs, sls, dbts, srvs, revs, queues]) => {
        setInspectedData({
          customers: custs.data || [],
          sales: sls.data || [],
          debts: dbts.data || [],
          services: srvs.data || [],
          barberRevenue: revs.data || [],
          waitingList: queues.data || []
        });
      });
    } else {
      // LocalStorage drilldown checks
      setInspectedData({
        customers: offlineDb.select('customers', (c) => c.tenant_id === tenant.id),
        sales: offlineDb.select('sales', (s) => s.tenant_id === tenant.id),
        debts: offlineDb.select('debts', (d) => d.tenant_id === tenant.id),
        services: offlineDb.select('services', (s) => s.tenant_id === tenant.id),
        barberRevenue: offlineDb.select('barber_revenue', (r) => r.tenant_id === tenant.id),
        waitingList: offlineDb.select('waiting_list', (q) => q.tenant_id === tenant.id)
      });
    }
  };

  // Create Tenant (including provision of owner user credentials)
  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    if (!newBizName || !newOwnerName || !newOwnerEmail || !newBizEmail) {
      setFormError('Please fill out all required fields');
      setIsSubmitting(false);
      return;
    }

    try {
      const tenantId = `tenant-${Math.random().toString(36).substr(2, 9)}`;
      const ownerId = `owner-${Math.random().toString(36).substr(2, 9)}`;

      const newTenant = {
        id: tenantId,
        name: newBizName,
        type: newBizType,
        status: 'active', // Default directly to active on admin seed setup
        owner_id: ownerId,
        phone: newBizPhone,
        email: newBizEmail,
        address: newBizAddr,
        subscription_plan: newBizType === 'shop' ? 'shop_monthly' : 'barbershop_monthly',
        subscription_expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        settings: { language: 'en', receipt_note: 'Thank you!', currency: 'USD' }
      };

      const newProfile = {
        id: ownerId,
        tenant_id: tenantId,
        email: newOwnerEmail,
        role: 'owner',
        name: newOwnerName,
        phone: newOwnerPhone,
        password: newOwnerPass // Seed password for simulation
      };

      if (isSupabaseConfigured && supabase) {
        // 1. Create client auth user and insert profile via API/triggers
        // In a live system, admins provision via supabase.auth.signUp or a dedicated edge function
        const { data: signupData, error: signupError } = await supabase.auth.signUp({
          email: newOwnerEmail,
          password: newOwnerPass,
          options: {
            data: {
              name: newOwnerName,
              role: 'owner',
              tenant_id: tenantId
            }
          }
        });
        if (signupError) throw signupError;

        if (signupData.user) {
          const authOwnerId = signupData.user.id;
          const liveTenant = { ...newTenant, id: undefined, owner_id: authOwnerId };

          const { data: tenantResult, error: tenantErr } = await supabase
            .from('tenants')
            .insert(liveTenant)
            .select()
            .single();

          if (tenantErr) throw tenantErr;

          // Link profile correctly
          await supabase.from('profiles').update({ tenant_id: tenantResult.id }).eq('id', authOwnerId);
        }
      } else {
        // Offline database writes
        offlineDb.insert('tenants', newTenant, user?.id || 'admin', 'TENANT_CREATED', { name: newBizName });
        offlineDb.insert('profiles', newProfile);
      }

      await createAuditLog('TENANT_PROVISIONED', { name: newBizName, owner: newOwnerEmail });
      await loadData();
      setShowCreateModal(false);

      // Reset form
      setNewBizName('');
      setNewBizPhone('');
      setNewBizEmail('');
      setNewBizAddr('');
      setNewOwnerName('');
      setNewOwnerEmail('');
      setNewOwnerPhone('');
    } catch (err: any) {
      setFormError(err.message || 'Error provisioning tenant');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Change tenant status (activate, deactivate, suspend)
  const handleUpdateStatus = async (tenantId: string, status: TenantStatus) => {
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.from('tenants').update({ status }).eq('id', tenantId);
      } else {
        offlineDb.update('tenants', tenantId, { status }, user?.id, 'TENANT_STATUS_UPDATED', { status });
      }
      await createAuditLog('TENANT_STATUS_CHANGE', { tenantId, status });
      loadData();
      if (inspectedTenant && inspectedTenant.id === tenantId) {
        setInspectedTenant({ ...inspectedTenant, status });
      }
    } catch (e) {
      console.error('Failed status update:', e);
    }
  };

  // Delete Tenant
  const handleDeleteTenant = async (tenantId: string) => {
    if (!window.confirm(t('sa_confirm_delete'))) return;

    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.from('tenants').delete().eq('id', tenantId);
      } else {
        offlineDb.delete('tenants', tenantId, user?.id, 'TENANT_DELETED', { tenantId });
      }
      await createAuditLog('TENANT_DELETED', { tenantId });
      loadData();
      setInspectedTenant(null);
    } catch (e) {
      console.error('Delete failed:', e);
    }
  };

  // Approve payment subscription request
  const handleApproveSub = async (sub: any) => {
    try {
      if (isSupabaseConfigured && supabase) {
        // Call postgres helper function defined in database migrations
        const { error } = await supabase.rpc('approve_tenant_subscription', {
          sub_id: sub.id,
          admin_id: user?.id,
          extend_days: 30
        });
        if (error) throw error;
      } else {
        // Emulate local updates
        offlineDb.update('subscriptions', sub.id, { status: 'approved', verified_by: user?.id });
        const targetTenant = offlineDb.selectById('tenants', sub.tenant_id);
        if (targetTenant) {
          const currentExpiry = new Date(targetTenant.subscription_expires_at).getTime();
          const baseTime = currentExpiry > Date.now() ? currentExpiry : Date.now();
          const newExpiry = new Date(baseTime + 30 * 24 * 60 * 60 * 1000).toISOString();

          offlineDb.update('tenants', sub.tenant_id, {
            status: 'active',
            subscription_plan: sub.plan_type,
            subscription_expires_at: newExpiry
          }, user?.id, 'SUBSCRIPTION_APPROVED', { subId: sub.id, newExpiry });
        }
      }
      await createAuditLog('APPROVE_PAYMENT', { transactionRef: sub.transaction_ref });
      loadData();
    } catch (e) {
      console.error('Approve failed:', e);
    }
  };

  // Reject payment subscription request
  const handleRejectSub = async (subId: string, refNum: string) => {
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.from('subscriptions').update({ status: 'rejected', verified_by: user?.id }).eq('id', subId);
      } else {
        offlineDb.update('subscriptions', subId, { status: 'rejected', verified_by: user?.id }, user?.id, 'SUBSCRIPTION_REJECTED', { subId });
      }
      await createAuditLog('REJECT_PAYMENT', { subId, refNum });
      loadData();
    } catch (e) {
      console.error('Reject failed:', e);
    }
  };

  // Global calculations
  const totalActiveSalesVal = tenants.reduce((acc, t) => acc + (t.type === 'shop' ? 14.99 : 9.99), 0);
  const pendingSubs = subscriptions.filter((s) => s.status === 'pending');
  const filteredTenants = tenants.filter((t) =>
    t.name.toLowerCase().includes(tenantSearch.toLowerCase()) ||
    t.email?.toLowerCase().includes(tenantSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Navbar header */}
      <header className="bg-slate-900/80 border-b border-slate-800 px-6 py-4 flex justify-between items-center sticky top-0 z-30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-brand-600 to-emerald-500 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white tracking-wider flex items-center gap-1.5">
              NIDAAM
              <span className="text-[10px] bg-brand-500/20 text-brand-400 px-2 py-0.5 rounded-full font-bold uppercase">
                {t('role_super_admin')}
              </span>
            </h2>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest">{t('platform_tagline')}</p>
          </div>
        </div>

        {/* Action center */}
        <div className="flex items-center gap-4">
          {/* Lang Selector */}
          <div className="flex items-center gap-1 bg-slate-800/80 rounded-lg p-0.5 border border-slate-700">
            {(['en', 'so', 'ar'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`px-2.5 py-1 text-[10px] font-bold rounded ${
                  language === lang ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>

          <button onClick={logout} className="glass-btn-secondary py-2 text-xs flex items-center gap-1.5">
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </header>

      {/* Main panel body */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Navigation Tabs + Overall Stat Blocks */}
        <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-panel p-5 flex items-center gap-4 relative overflow-hidden">
            <div className="p-3 bg-brand-500/10 rounded-xl text-brand-500">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{t('sa_total_tenants')}</p>
              <h4 className="text-2xl font-black text-white mt-1">{tenants.length}</h4>
            </div>
          </div>

          <div className="glass-panel p-5 flex items-center gap-4 relative overflow-hidden">
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{t('sa_pending_verifications')}</p>
              <h4 className="text-2xl font-black text-white mt-1">{pendingSubs.length}</h4>
            </div>
          </div>

          <div className="glass-panel p-5 flex items-center gap-4 relative overflow-hidden">
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{t('sa_total_sales_value')}</p>
              <h4 className="text-2xl font-black text-white mt-1">{formatCurrency(totalActiveSalesVal)}/mo</h4>
            </div>
          </div>
        </div>

        {/* Navigation Tab Bar */}
        <div className="lg:col-span-12 flex border-b border-slate-800">
          <button
            onClick={() => setActiveTab('tenants')}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === 'tenants' ? 'text-brand-400 border-b-2 border-brand-500' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t('sa_tenants_tab')}
          </button>
          <button
            onClick={() => setActiveTab('subscriptions')}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === 'subscriptions' ? 'text-brand-400 border-b-2 border-brand-500' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t('sa_subscriptions_tab')} ({pendingSubs.length})
          </button>
          <button
            onClick={() => setActiveTab('audits')}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === 'audits' ? 'text-brand-400 border-b-2 border-brand-500' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t('sa_audit_tab')}
          </button>
        </div>

        {/* Tab content area */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* TAB 1: TENANTS */}
          {activeTab === 'tenants' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center gap-4">
                {/* Search */}
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={tenantSearch}
                    onChange={(e) => setTenantSearch(e.target.value)}
                    placeholder="Search businesses..."
                    className="w-full glass-input pl-10 py-2 text-xs"
                  />
                </div>
                {/* Create Button */}
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="glass-btn text-xs py-2 px-4 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('sa_create_tenant')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredTenants.map((tItem) => {
                  const ownerProf = profiles.find((p) => p.id === tItem.owner_id || p.tenant_id === tItem.id && p.role === 'owner');
                  return (
                    <div
                      key={tItem.id}
                      className={`glass-panel-interactive p-5 flex flex-col justify-between ${
                        inspectedTenant?.id === tItem.id ? 'border-brand-500 ring-1 ring-brand-500' : ''
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            tItem.type === 'shop' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-pink-500/10 text-pink-400 border border-pink-500/20'
                          }`}>
                            {tItem.type === 'shop' ? 'Shop POS' : 'Barbershop'}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                            tItem.status === 'active' ? 'bg-brand-500/10 text-brand-400' :
                            tItem.status === 'suspended' ? 'bg-red-500/10 text-red-400' : 'bg-slate-500/10 text-slate-400'
                          }`}>
                            {tItem.status}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-white mb-1">{tItem.name}</h4>
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {ownerProf ? `${ownerProf.name} (${ownerProf.email})` : 'No Owner Profile'}
                        </p>
                      </div>

                      <div className="border-t border-slate-800/80 mt-4 pt-3.5 flex justify-between items-center gap-2">
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Expires: {new Date(tItem.subscription_expires_at).toLocaleDateString()}
                        </span>
                        
                        <button
                          onClick={() => handleInspectTenant(tItem)}
                          className="glass-btn-secondary text-[11px] py-1.5 px-3 flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: SUBSCRIPTION REQUESTS */}
          {activeTab === 'subscriptions' && (
            <div className="glass-panel p-6 space-y-4">
              <h3 className="text-base font-bold text-white mb-2">{t('sa_sub_requests')}</h3>
              {subscriptions.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  No payment verification requests recorded.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {subscriptions.map((sub) => {
                    const subTenant = tenants.find((tn) => tn.id === sub.tenant_id);
                    return (
                      <div key={sub.id} className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-xs font-bold text-white">
                              {subTenant ? subTenant.name : 'Unknown Business'}
                            </span>
                            <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                              sub.status === 'pending' ? 'bg-amber-500/10 text-amber-400' :
                              sub.status === 'approved' ? 'bg-brand-500/10 text-brand-400' : 'bg-red-500/10 text-red-400'
                            }`}>
                              {sub.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400">
                            Plan: <span className="text-slate-200 font-medium">{sub.plan_type}</span> • Reference: <span className="text-slate-200 font-mono font-bold select-all">{sub.transaction_ref}</span>
                          </p>
                          <p className="text-[10px] text-slate-500 mt-1">
                            Date: {sub.payment_date} • Submitted: {new Date(sub.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-black text-white font-mono bg-slate-800 px-3 py-1 rounded">
                            {formatCurrency(parseFloat(sub.amount))}
                          </span>
                          {sub.status === 'pending' && (
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => handleApproveSub(sub)}
                                className="p-1.5 bg-brand-600/15 border border-brand-500/30 text-brand-400 hover:bg-brand-600 hover:text-white rounded-lg transition-all"
                                title={t('sa_sub_approve')}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleRejectSub(sub.id, sub.transaction_ref)}
                                className="p-1.5 bg-red-600/15 border border-red-500/30 text-red-400 hover:bg-red-600 hover:text-white rounded-lg transition-all"
                                title={t('sa_sub_reject')}
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AUDITS */}
          {activeTab === 'audits' && (
            <div className="glass-panel p-6 space-y-4">
              <h3 className="text-base font-bold text-white mb-2">{t('sa_audit_tab')}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px] font-bold">
                      <th className="py-3 px-2">{t('sa_audit_date')}</th>
                      <th className="py-3 px-2">{t('sa_audit_action')}</th>
                      <th className="py-3 px-2">Business Tenant</th>
                      <th className="py-3 px-2">{t('sa_audit_details')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => {
                      const logTenant = tenants.find((tN) => tN.id === log.tenant_id);
                      return (
                        <tr key={log.id} className="border-b border-slate-800/60 hover:bg-slate-900/30 text-slate-300">
                          <td className="py-2.5 px-2 text-slate-500 font-mono text-[10px]">
                            {new Date(log.created_at).toLocaleTimeString()} {new Date(log.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 px-2 font-bold text-white">
                            <span className="bg-slate-800 px-2 py-0.5 rounded text-[10px]">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-brand-400 font-semibold">
                            {logTenant ? logTenant.name : 'System-Wide'}
                          </td>
                          <td className="py-2.5 px-2 font-mono text-[10px] text-slate-400 max-w-[200px] truncate" title={JSON.stringify(log.details)}>
                            {JSON.stringify(log.details)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* Right Side: Inspection / Drilldown Dashboard */}
        <div className="lg:col-span-4">
          <div className="glass-panel p-6 sticky top-24 space-y-6">
            {inspectedTenant ? (
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-black text-white">{inspectedTenant.name}</h3>
                    <button
                      onClick={() => setInspectedTenant(null)}
                      className="text-xs text-slate-500 hover:text-slate-300"
                    >
                      Clear
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{inspectedTenant.address}</p>
                </div>

                {/* Sub status details */}
                <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Plan Type:</span>
                    <span className="font-bold text-white">{inspectedTenant.subscription_plan}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Status:</span>
                    <span className="font-bold text-brand-400 uppercase">{inspectedTenant.status}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Expires:</span>
                    <span className="font-bold text-white">
                      {new Date(inspectedTenant.subscription_expires_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Action Center for Status */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Administrative Override</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {inspectedTenant.status !== 'active' ? (
                      <button
                        onClick={() => handleUpdateStatus(inspectedTenant.id, 'active')}
                        className="py-2 text-[10px] font-bold bg-brand-600 text-white rounded-lg hover:bg-brand-500 transition"
                      >
                        Activate Business
                      </button>
                    ) : (
                      <button
                        onClick={() => handleUpdateStatus(inspectedTenant.id, 'suspended')}
                        className="py-2 text-[10px] font-bold bg-amber-600/20 border border-amber-600/40 text-amber-400 rounded-lg hover:bg-amber-600 hover:text-white transition"
                      >
                        Suspend Business
                      </button>
                    )}
                    <button
                      onClick={() => handleUpdateStatus(inspectedTenant.id, 'inactive')}
                      className="py-2 text-[10px] font-bold bg-slate-800 text-slate-400 rounded-lg hover:bg-slate-700 hover:text-white transition"
                    >
                      Deactivate
                    </button>
                  </div>
                  
                  <button
                    onClick={() => handleDeleteTenant(inspectedTenant.id)}
                    className="w-full py-2.5 text-[10px] font-bold bg-red-600/10 border border-red-500/20 hover:bg-red-600 hover:text-white text-red-400 rounded-lg transition mt-2 flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete All Tenant Records
                  </button>
                </div>

                {/* Inspection Data Fields (Shop vs Barbershop) */}
                <div className="border-t border-slate-800/80 pt-4 space-y-3.5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Real-time Inspection Data ({inspectedTenant.type === 'shop' ? 'Shop POS' : 'Barber'})
                  </h4>
                  
                  {inspectedTenant.type === 'shop' ? (
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl">
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Customers</span>
                        <p className="text-lg font-black text-white mt-0.5">{inspectedData.customers.length}</p>
                      </div>
                      <div className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl">
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Total Sales</span>
                        <p className="text-lg font-black text-white mt-0.5">{inspectedData.sales.length}</p>
                      </div>
                      <div className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl col-span-2">
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Outstanding Debts</span>
                        <p className="text-base font-black text-red-400 mt-0.5">
                          {formatCurrency(
                            inspectedData.debts.reduce((acc: number, d: any) => acc + parseFloat(d.remaining_balance), 0)
                          )}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl">
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Queue Size</span>
                        <p className="text-lg font-black text-white mt-0.5">{inspectedData.waitingList.length}</p>
                      </div>
                      <div className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl">
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Services</span>
                        <p className="text-lg font-black text-white mt-0.5">{inspectedData.services.length}</p>
                      </div>
                      <div className="p-3 bg-slate-900/40 border border-slate-800 rounded-xl col-span-2">
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Barber Revenue</span>
                        <p className="text-base font-black text-emerald-400 mt-0.5">
                          {formatCurrency(
                            inspectedData.barberRevenue.reduce((acc: number, r: any) => acc + parseFloat(r.amount_earned), 0)
                          )}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-16 text-slate-500 space-y-2">
                <ShieldAlert className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
                <p className="text-xs">No business selected for inspection.</p>
                <p className="text-[10px] text-slate-600 max-w-[180px] mx-auto">
                  Click the "Inspect" button on any business tenant card to perform real-time data reviews.
                </p>
              </div>
            )}
          </div>
        </div>

      </main>

      {/* CREATE TENANT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-8 max-w-2xl w-full relative overflow-y-auto max-h-[90vh]">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Building2 className="w-6 h-6 text-brand-500" />
              {t('sa_create_tenant')}
            </h3>

            {formError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold rounded-lg">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateTenant} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Biz details */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-1.5">Business Information</h4>
                  
                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('sa_business_name')} *</label>
                    <input
                      type="text"
                      required
                      value={newBizName}
                      onChange={(e) => setNewBizName(e.target.value)}
                      placeholder="e.g. Al-Madina Supermarket"
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('sa_business_type')} *</label>
                    <select
                      value={newBizType}
                      onChange={(e) => setNewBizType(e.target.value as 'shop' | 'barbershop')}
                      className="w-full glass-input text-xs"
                    >
                      <option value="shop">Shop Management POS</option>
                      <option value="barbershop">Barbershop Queue Platform</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('phone')}</label>
                    <input
                      type="text"
                      value={newBizPhone}
                      onChange={(e) => setNewBizPhone(e.target.value)}
                      placeholder="+252 61..."
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('email')} *</label>
                    <input
                      type="email"
                      required
                      value={newBizEmail}
                      onChange={(e) => setNewBizEmail(e.target.value)}
                      placeholder="biz@domain.com"
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('sa_location')}</label>
                    <input
                      type="text"
                      value={newBizAddr}
                      onChange={(e) => setNewBizAddr(e.target.value)}
                      placeholder="Street, City"
                      className="w-full glass-input text-xs"
                    />
                  </div>
                </div>

                {/* Owner info details */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-1.5">Owner / Administrator</h4>
                  
                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('sa_owner_name')} *</label>
                    <input
                      type="text"
                      required
                      value={newOwnerName}
                      onChange={(e) => setNewOwnerName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('sa_owner_email')} *</label>
                    <input
                      type="email"
                      required
                      value={newOwnerEmail}
                      onChange={(e) => setNewOwnerEmail(e.target.value)}
                      placeholder="owner@domain.com"
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">{t('sa_owner_password')} *</label>
                    <input
                      type="password"
                      required
                      value={newOwnerPass}
                      onChange={(e) => setNewOwnerPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">Owner Mobile</label>
                    <input
                      type="text"
                      value={newOwnerPhone}
                      onChange={(e) => setNewOwnerPhone(e.target.value)}
                      placeholder="+252 61..."
                      className="w-full glass-input text-xs"
                    />
                  </div>
                </div>

              </div>

              <div className="flex gap-4 border-t border-slate-800/80 pt-6 justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="glass-btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="glass-btn text-xs px-6"
                >
                  {isSubmitting ? t('sa_creating') : 'Provision Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
