'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { offlineDb, isSupabaseConfigured, supabase, seedOfflineDatabase, logOfflineAudit } from '@/lib/db';

export type UserRole = 'super_admin' | 'owner' | 'shop_staff' | 'barbershop_staff';
export type TenantStatus = 'pending' | 'active' | 'inactive' | 'suspended';

export interface UserProfile {
  id: string;
  tenant_id: string | null;
  email: string;
  role: UserRole;
  name: string;
  phone?: string;
  created_at: string;
}

export interface TenantInfo {
  id: string;
  name: string;
  type: 'shop' | 'barbershop';
  status: TenantStatus;
  owner_id: string;
  phone?: string;
  email?: string;
  address?: string;
  logo_url?: string;
  subscription_plan: 'shop_monthly' | 'barbershop_monthly' | 'free_trial';
  subscription_expires_at: string;
  settings: {
    language: string;
    receipt_note: string;
    currency: string;
  };
}

interface AuthContextProps {
  user: UserProfile | null;
  tenant: TenantInfo | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  refreshSession: () => Promise<void>;
  createAuditLog: (action: string, details: any) => Promise<void>;
  getSubscriptionAlert: () => { type: 'none' | 'warning_7' | 'warning_3' | 'due' | 'grace' | 'expired'; days: number } | null;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize and seed database if offline mode is running
  useEffect(() => {
    if (!isSupabaseConfigured) {
      seedOfflineDatabase();
    }
    checkSession();
  }, []);

  const checkSession = async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user) {
          // Fetch profile
          const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profileData) {
            setUser(profileData as UserProfile);

            // Fetch tenant
            if (profileData.tenant_id) {
              const { data: tenantData } = await supabase
                .from('tenants')
                .select('*')
                .eq('id', profileData.tenant_id)
                .single();
              setTenant(tenantData as TenantInfo);
            }
          }
        }
      } else {
        // Offline Session Check from localStorage
        const storedUserId = localStorage.getItem('nidaam_session_user_id');
        if (storedUserId) {
          const profile = offlineDb.selectById('profiles', storedUserId) as UserProfile | null;
          if (profile) {
            setUser(profile);
            if (profile.tenant_id) {
              const tenantData = offlineDb.selectById('tenants', profile.tenant_id) as TenantInfo | null;
              setTenant(tenantData);
            }
          }
        }
      }
    } catch (e) {
      console.error('Session validation error:', e);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user) {
          await checkSession();
          return true;
        }
      } else {
        // Offline Authentication Simulation
        const profiles = offlineDb.select('profiles') as any[];
        const match = profiles.find((p) => p.email.toLowerCase() === email.toLowerCase() && p.password === password);
        if (match) {
          localStorage.setItem('nidaam_session_user_id', match.id);
          setUser({
            id: match.id,
            tenant_id: match.tenant_id,
            email: match.email,
            role: match.role,
            name: match.name,
            phone: match.phone,
            created_at: match.created_at
          });

          if (match.tenant_id) {
            const tenantData = offlineDb.selectById('tenants', match.tenant_id) as TenantInfo | null;
            setTenant(tenantData);
          } else {
            setTenant(null);
          }

          logOfflineAudit(match.tenant_id, match.id, 'USER_LOGIN', { email });
          return true;
        }
      }
      return false;
    } catch (e) {
      console.error('Login error:', e);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setLoading(true);
    if (isSupabaseConfigured && supabase) {
      supabase.auth.signOut().then(() => {
        setUser(null);
        setTenant(null);
        setLoading(false);
      });
    } else {
      if (user) {
        logOfflineAudit(user.tenant_id, user.id, 'USER_LOGOUT', { email: user.email });
      }
      localStorage.removeItem('nidaam_session_user_id');
      setUser(null);
      setTenant(null);
      setLoading(false);
    }
  };

  const refreshSession = async () => {
    await checkSession();
  };

  const createAuditLog = async (action: string, details: any) => {
    if (!user) return;
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.from('audit_logs').insert({
          tenant_id: user.tenant_id,
          user_id: user.id,
          action,
          details
        });
      } else {
        logOfflineAudit(user.tenant_id, user.id, action, details);
      }
    } catch (e) {
      console.error('Audit log failed:', e);
    }
  };

  // Subscription logic based on expiry date and 7-day grace period
  const getSubscriptionAlert = () => {
    if (!tenant || user?.role === 'super_admin') return null;

    const expiresAt = new Date(tenant.subscription_expires_at);
    const now = new Date();
    const msDiff = expiresAt.getTime() - now.getTime();
    const daysDiff = Math.ceil(msDiff / (1000 * 60 * 60 * 24));

    // Account status hard block
    if (tenant.status === 'suspended') {
      return { type: 'expired' as const, days: daysDiff };
    }

    if (daysDiff < -7) {
      return { type: 'expired' as const, days: daysDiff };
    }
    if (daysDiff < 0) {
      return { type: 'grace' as const, days: 7 + daysDiff };
    }
    if (daysDiff === 0) {
      return { type: 'due' as const, days: 0 };
    }
    if (daysDiff <= 3) {
      return { type: 'warning_3' as const, days: daysDiff };
    }
    if (daysDiff <= 7) {
      return { type: 'warning_7' as const, days: daysDiff };
    }

    return { type: 'none' as const, days: daysDiff };
  };

  return (
    <AuthContext.Provider value={{ user, tenant, loading, login, logout, refreshSession, createAuditLog, getSubscriptionAlert }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
