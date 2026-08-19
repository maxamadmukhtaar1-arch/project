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
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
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

  // Initialize session and auth listener
  useEffect(() => {
    if (!isSupabaseConfigured) {
      seedOfflineDatabase();
    }
    checkSession();

    if (isSupabaseConfigured && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          if (session?.user) {
            checkSession();
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setTenant(null);
          setLoading(false);
        }
      });
      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  const checkSession = async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr) {
          console.error('Supabase getSession error:', sessionErr);
        }

        if (session && session.user) {
          const userId = session.user.id;
          const userEmail = (session.user.email || '').toLowerCase().trim();
          const isSuperAdminEmail = userEmail === 'admin@gmail.com';

          // 1. Try finding profile by auth UUID
          let profileData: any = null;
          try {
            const { data: byId, error: byIdErr } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', userId)
              .maybeSingle();

            if (byIdErr) {
              console.error('Error fetching profile by ID:', byIdErr);
            }
            profileData = byId;
          } catch (e) {
            console.error('Exception fetching profile by ID:', e);
          }

          // 2. If not found by UUID, try finding profile by email
          if (!profileData && userEmail) {
            try {
              const { data: byEmail, error: byEmailErr } = await supabase
                .from('profiles')
                .select('*')
                .ilike('email', userEmail)
                .maybeSingle();

              if (byEmailErr) {
                console.error('Error fetching profile by email:', byEmailErr);
              }

              if (byEmail) {
                // Link profile ID to Supabase auth UUID
                const { data: updated, error: updateErr } = await supabase
                  .from('profiles')
                  .update({ id: userId })
                  .eq('id', byEmail.id)
                  .select('*')
                  .maybeSingle();

                if (updateErr) {
                  console.error('Error updating profile ID:', updateErr);
                }

                profileData = updated || { ...byEmail, id: userId };
              }
            } catch (e) {
              console.error('Exception linking profile by email:', e);
            }
          }

          // 3. If profile still not found, create/upsert profile
          if (!profileData && userEmail) {
            const newProfileObj = {
              id: userId,
              tenant_id: null,
              email: userEmail,
              role: isSuperAdminEmail ? ('super_admin' as const) : ('owner' as const),
              name: isSuperAdminEmail ? 'Nidaam Admin' : (session.user.user_metadata?.name || userEmail.split('@')[0]),
              created_at: new Date().toISOString()
            };

            try {
              const { data: inserted, error: insertErr } = await supabase
                .from('profiles')
                .upsert(newProfileObj)
                .select('*')
                .maybeSingle();

              if (inserted && !insertErr) {
                profileData = inserted;
              } else {
                if (insertErr) console.error('Error upserting profile:', insertErr);
                profileData = newProfileObj;
              }
            } catch (e) {
              console.error('Exception creating profile for session:', e);
              profileData = newProfileObj;
            }
          }

          // 4. Deterministic fallback for admin@gmail.com (super_admin)
          if (!profileData && isSuperAdminEmail) {
            profileData = {
              id: userId,
              tenant_id: null,
              email: 'admin@gmail.com',
              role: 'super_admin',
              name: 'Nidaam Admin',
              created_at: new Date().toISOString()
            };
          }

          if (profileData) {
            // Ensure admin@gmail.com is ALWAYS super_admin with null tenant_id allowed
            if (isSuperAdminEmail) {
              profileData.role = 'super_admin';
            }

            setUser(profileData as UserProfile);

            // Fetch tenant ONLY if profile has tenant_id (super_admin has tenant_id = null which is expected)
            if (profileData.tenant_id) {
              try {
                const { data: tenantData, error: tenantErr } = await supabase
                  .from('tenants')
                  .select('*')
                  .eq('id', profileData.tenant_id)
                  .maybeSingle();

                if (tenantErr) console.error('Error fetching tenant:', tenantErr);

                if (tenantData) {
                  setTenant(tenantData as TenantInfo);
                } else {
                  setTenant(null);
                }
              } catch (e) {
                console.error('Exception fetching tenant:', e);
                setTenant(null);
              }
            } else {
              setTenant(null);
            }
          } else {
            setUser(null);
            setTenant(null);
          }
        } else {
          setUser(null);
          setTenant(null);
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

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: password,
        });

        if (error) {
          console.error('Supabase signIn error:', error);
          return { success: false, error: error.message };
        }

        if (data.user) {
          await checkSession();
          return { success: true };
        }
      } else {
        // Offline Authentication Simulation
        const profiles = offlineDb.select('profiles') as any[];
        const match = profiles.find((p) => p.email.toLowerCase() === cleanEmail && p.password === password);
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

          logOfflineAudit(match.tenant_id, match.id, 'USER_LOGIN', { email: cleanEmail });
          return { success: true };
        }
      }
      return { success: false, error: 'Invalid email or password' };
    } catch (e: any) {
      console.error('Login error:', e);
      return { success: false, error: e?.message || 'Login failed' };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      if (user) {
        logOfflineAudit(user.tenant_id, user.id, 'USER_LOGOUT', { email: user.email });
      }
    } catch (e) {
      console.error('Logout audit error:', e);
    }

    if (typeof window !== 'undefined') {
      localStorage.removeItem('nidaam_session_user_id');
      sessionStorage.clear();
    }

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.error('Supabase signOut error:', e);
      }
    }

    setUser(null);
    setTenant(null);
    setLoading(false);

    if (typeof window !== 'undefined') {
      window.location.href = '/';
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
