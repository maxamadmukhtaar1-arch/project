# NIDAAM — PROFESSIONAL MULTI-TENANT SAAS BUSINESS MANAGEMENT PLATFORM

NIDAAM is a robust, production-ready, commercial SaaS web application built with **React / Next.js**, **TypeScript**, **Tailwind CSS**, and **Supabase (PostgreSQL, Auth, and RLS)**. It offers two distinct business management systems:
1. **Shop Management System**: POS billing checkout, customer registry, debt ledgers, and printable PDF invoice templates.
2. **Barbershop Management System**: Real-time customer queue (waiting list), services configuration, and commission revenue splits.

---

## Technical Stack & Architecture

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, Lucide React (Icons).
- **Backend Database**: Supabase PostgreSQL, Supabase Auth.
- **Data Access Engine**: Dual-mode data proxy (`src/lib/db.ts`). If environment variables are omitted, it automatically falls back to an offline-first stateful emulation layer using browser `localStorage`. This allows instant evaluation, local testing, and user-flow validation out of the box with zero database configuration.
- **Multilingual localization**: Built-in dynamic support for **English**, **Somali**, and **Arabic (RTL layout auto-alignment)**.

---

## Pre-seeded Credentials (for Local Evaluation)

Launch the platform and log in using any of the following pre-seeded credentials:

| User Type | Email Address | Password | Function / Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@gmail.com` | `admin123` | Control panel, tenant creation, subscription approvals, audit logs |
| **Shop Owner** | `owner1@gmail.com` | `owner123` | Shop dashboard, cashier management, POS reporting, settings |
| **Barber Owner** | `owner2@gmail.com` | `owner123` | Barbershop dashboard, queue monitoring, commissions summary |
| **Shop Staff** | `cashier@gmail.com` | `staff123` | Fast checkout, register walk-in, debt payments |
| **Barber Staff** | `barber@gmail.com` | `staff123` | Barber queue start/complete service splits |
| **Expired Owner**| `expired@gmail.com` | `owner123` | Demo subscription lockout and deactivation |

---

## Production Setup & Database Deployment

To connect NIDAAM to your live Supabase project, execute the following steps:

### 1. Database Migrations Setup
1. Open your **Supabase Dashboard**.
2. Select your project and navigate to the **SQL Editor** in the left sidebar.
3. Open a new query window.
4. Copy the complete SQL contents from `supabase/migrations/20260713000000_schema.sql`.
5. Click **Run** to execute the script. This compiles all tables, indices, triggers, stored procedures, and enables Row Level Security (RLS) policies.

### 2. Environment Variables Configuration
Create a `.env.local` file in the root folder of the Next.js project and populate it with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project-reference-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.your-supabase-anon-key-string
```

### 3. Local Installation & Development
Install Node.js and NPM, then run these commands in the root directory:

```bash
# Install dependencies
npm install

# Start Next.js hot-reload development server
npm run dev

# Compile and optimize production build bundles
npm run build
```

---

## Platform Security & Tenant Isolation

- **Row Level Security (RLS)**: Enforced via PostgreSQL rules. The query engine isolates records automatically by appending:
  `WHERE tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid())`
- **Super Admin access bypass**: RLS policies explicitly check `profiles.role = 'super_admin'` to authorize aggregate multi-tenant audits.
- **Deactivation Rules**: Active subscriptions check expiry timestamps. After the 7-day grace period, the business console locks dashboard actions dynamically, forcing subscription payment references submissions, while keeping records intact.
