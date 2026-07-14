-- =========================================================================
-- NIDAAM MULTI-TENANT SAAS DATABASE SCHEMA
-- =========================================================================
-- This script sets up the multi-tenant architecture, roles, schema, 
-- audit logging, and Row Level Security (RLS) policies.
-- 
-- Run this script in the Supabase SQL Editor.
-- =========================================================================

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TENANTS TABLE
CREATE TABLE IF NOT EXISTS public.tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('shop', 'barbershop')),
    status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'inactive', 'suspended')) DEFAULT 'pending',
    owner_id UUID, -- References auth.users, resolved after tenant & owner creation
    phone TEXT,
    email TEXT,
    address TEXT,
    logo_url TEXT,
    subscription_plan TEXT NOT NULL CHECK (subscription_plan IN ('shop_monthly', 'barbershop_monthly', 'free_trial')) DEFAULT 'free_trial',
    subscription_expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '30 days'),
    settings JSONB NOT NULL DEFAULT '{"language": "en", "receipt_note": "Thank you for your business!", "currency": "USD"}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Index for tenant type lookup
CREATE INDEX IF NOT EXISTS idx_tenants_type ON public.tenants(type);
CREATE INDEX IF NOT EXISTS idx_tenants_status ON public.tenants(status);

-- 2. PROFILES TABLE (Extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE, -- NULL for super_admin
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'owner', 'shop_staff', 'barbershop_staff')),
    name TEXT NOT NULL,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Index for tenant and role lookup
CREATE INDEX IF NOT EXISTS idx_profiles_tenant_id ON public.profiles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- Now we can add the FK constraint on tenants.owner_id referencing profiles.id (or auth.users.id)
-- Note: Set to cascade or set null as required.
ALTER TABLE public.tenants 
ADD CONSTRAINT fk_tenants_owner 
FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- 3. CUSTOMERS TABLE
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    debt_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    -- Keep customer phone unique within the tenant
    UNIQUE (tenant_id, phone)
);

CREATE INDEX IF NOT EXISTS idx_customers_tenant ON public.customers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(tenant_id, phone);

-- 4. SALES TABLE (Shop Management Transactions)
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    items JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of {name, price, quantity, total}
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'mobile_money', 'card', 'debt')),
    transaction_ref TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sales_tenant ON public.sales(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales(created_at);

-- 5. DEBTS TABLE (Shop Debt tracking)
CREATE TABLE IF NOT EXISTS public.debts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    amount_owed NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    remaining_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payments JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of {amount, date, ref, method}
    status TEXT NOT NULL CHECK (status IN ('unpaid', 'partially_paid', 'paid')) DEFAULT 'unpaid',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_debts_tenant ON public.debts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_debts_customer ON public.debts(customer_id);

-- 6. SERVICES TABLE (Barbershop Services)
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, name)
);

CREATE INDEX IF NOT EXISTS idx_services_tenant ON public.services(tenant_id);

-- 7. BARBER REVENUE TABLE (Barbershop Staff commissions/earnings)
CREATE TABLE IF NOT EXISTS public.barber_revenue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    barber_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
    amount_earned NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_barber_rev_tenant ON public.barber_revenue(tenant_id);
CREATE INDEX IF NOT EXISTS idx_barber_rev_barber ON public.barber_revenue(barber_id);
CREATE INDEX IF NOT EXISTS idx_barber_rev_date ON public.barber_revenue(date);

-- 8. WAITING LIST TABLE (Barbershop queue)
CREATE TABLE IF NOT EXISTS public.waiting_list (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    queue_number INTEGER NOT NULL,
    arrival_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
    barber_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status TEXT NOT NULL CHECK (status IN ('waiting', 'serving', 'completed', 'cancelled')) DEFAULT 'waiting',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_waiting_tenant ON public.waiting_list(tenant_id);
CREATE INDEX IF NOT EXISTS idx_waiting_status ON public.waiting_list(status);

-- 9. SUBSCRIPTIONS TABLE (Billing and reference checks)
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    plan_type TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    payment_method TEXT NOT NULL,
    transaction_ref TEXT NOT NULL UNIQUE,
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
    notes TEXT,
    verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_ref ON public.subscriptions(transaction_ref);
CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant ON public.subscriptions(tenant_id);

-- 10. AUDIT LOGS TABLE (Platform Security Logs)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE, -- Can be NULL for super admin settings changes
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON public.audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);

-- =========================================================================
-- DATABASE FUNCTIONS & TRIGGERS
-- =========================================================================

-- Trigger function to automatically handle creation of profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role, tenant_id)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'name', 'User'),
    COALESCE(new.raw_user_meta_data->>'role', 'shop_staff'),
    (new.raw_user_meta_data->>'tenant_id')::uuid
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind trigger to auth.users (Supabase native auth table)
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- Function to update tenant subscription expiry dates upon subscription approval
CREATE OR REPLACE FUNCTION public.approve_tenant_subscription(
    sub_id UUID,
    admin_id UUID,
    extend_days INTEGER
) RETURNS VOID AS $$
DECLARE
    t_id UUID;
    p_type TEXT;
BEGIN
    -- 1. Mark subscription as approved
    UPDATE public.subscriptions
    SET status = 'approved',
        verified_by = admin_id
    WHERE id = sub_id
    RETURNING tenant_id, plan_type INTO t_id, p_type;

    -- 2. Update tenant status to active, update plan details and extend expiry date
    UPDATE public.tenants
    SET status = 'active',
        subscription_plan = p_type,
        subscription_expires_at = GREATEST(subscription_expires_at, now()) + (extend_days || ' days')::interval
    WHERE id = t_id;

    -- 3. Log Audit
    INSERT INTO public.audit_logs (tenant_id, user_id, action, details)
    VALUES (
        t_id,
        admin_id,
        'APPROVE_SUBSCRIPTION',
        jsonb_build_object('subscription_id', sub_id, 'extended_days', extend_days, 'plan_type', p_type)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================

-- Enable RLS on all tables
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barber_revenue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waiting_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper Function to check if current user is super_admin
CREATE OR REPLACE FUNCTION public.is_super_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id AND role = 'super_admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 1. TENANTS POLICIES
CREATE POLICY tenant_super_admin_all ON public.tenants
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY tenant_owner_read ON public.tenants
    FOR SELECT USING (
        owner_id = auth.uid() OR
        id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );

CREATE POLICY tenant_owner_update ON public.tenants
    FOR UPDATE USING (owner_id = auth.uid());


-- 2. PROFILES POLICIES
CREATE POLICY profile_super_admin_all ON public.profiles
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY profile_tenant_isolation ON public.profiles
    FOR ALL USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );

CREATE POLICY profile_self_read ON public.profiles
    FOR SELECT USING (id = auth.uid());


-- 3. CUSTOMERS POLICIES
CREATE POLICY customer_super_admin_all ON public.customers
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY customer_tenant_isolation ON public.customers
    FOR ALL USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );


-- 4. SALES POLICIES
CREATE POLICY sales_super_admin_all ON public.sales
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY sales_tenant_isolation ON public.sales
    FOR ALL USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );


-- 5. DEBTS POLICIES
CREATE POLICY debts_super_admin_all ON public.debts
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY debts_tenant_isolation ON public.debts
    FOR ALL USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );


-- 6. SERVICES POLICIES
CREATE POLICY services_super_admin_all ON public.services
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY services_tenant_isolation ON public.services
    FOR ALL USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );


-- 7. BARBER REVENUE POLICIES
CREATE POLICY revenue_super_admin_all ON public.barber_revenue
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY revenue_tenant_isolation ON public.barber_revenue
    FOR ALL USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );


-- 8. WAITING LIST POLICIES
CREATE POLICY waiting_super_admin_all ON public.waiting_list
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY waiting_tenant_isolation ON public.waiting_list
    FOR ALL USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );


-- 9. SUBSCRIPTIONS POLICIES
CREATE POLICY subscription_super_admin_all ON public.subscriptions
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY subscription_tenant_isolation ON public.subscriptions
    FOR ALL USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );


-- 10. AUDIT LOGS POLICIES
CREATE POLICY audit_super_admin_all ON public.audit_logs
    FOR ALL USING (public.is_super_admin(auth.uid()));

CREATE POLICY audit_tenant_isolation ON public.audit_logs
    FOR SELECT USING (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );

CREATE POLICY audit_tenant_insert ON public.audit_logs
    FOR INSERT WITH CHECK (
        tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    );
