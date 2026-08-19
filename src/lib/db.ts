import { createClient } from '@supabase/supabase-js';

// Detect Supabase environment variables
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Real Supabase Client
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// =========================================================================
// OFFLINE LOCALSTORAGE DATABASE ENGINE (SIMULATED DUAL-MODE FALLBACK)
// =========================================================================

// Seed initial database state in localStorage if it doesn't exist
const getStoredTable = (tableName: string): any[] => {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(`nidaam_db_${tableName}`);
  return data ? JSON.parse(data) : [];
};

const setStoredTable = (tableName: string, data: any[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`nidaam_db_${tableName}`, JSON.stringify(data));
};

// Seed initial tenants and profiles to match required credentials
export const seedOfflineDatabase = () => {
  if (typeof window === 'undefined') return;

  const currentTenants = getStoredTable('tenants');
  const currentProfiles = getStoredTable('profiles');

  if (currentTenants.length === 0) {
    const defaultTenants = [
      {
        id: 'tenant-shop-id-111',
        name: 'Al-Baraka Supermarket',
        type: 'shop',
        status: 'active',
        owner_id: 'owner-shop-user-id',
        phone: '+252 61 555 1122',
        email: 'baraka@gmail.com',
        address: 'Maka Al-Mukarama Street, Mogadishu',
        subscription_plan: 'shop_monthly',
        subscription_expires_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days remaining
        settings: { language: 'so', receipt_note: 'Waad ku mahadsantahay iibsashadaada!', currency: 'USD' },
        created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'tenant-barber-id-222',
        name: 'Golden Scissors Barbershop',
        type: 'barbershop',
        status: 'active',
        owner_id: 'owner-barber-user-id',
        phone: '+252 61 777 9900',
        email: 'golden@gmail.com',
        address: 'Hodan District, Mogadishu',
        subscription_plan: 'barbershop_monthly',
        subscription_expires_at: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(), // 4 days remaining (triggers 7-day alert soon)
        settings: { language: 'en', receipt_note: 'Thank you for your visit!', currency: 'USD' },
        created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'tenant-shop-expired-333',
        name: 'Somali Electronics Store',
        type: 'shop',
        status: 'inactive', // Deactivated
        owner_id: 'owner-expired-user-id',
        phone: '+252 61 888 1234',
        email: 'somali_el@gmail.com',
        address: 'Waberi, Mogadishu',
        subscription_plan: 'shop_monthly',
        subscription_expires_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), // Expired (past grace period)
        settings: { language: 'en', receipt_note: 'Thank you!', currency: 'USD' },
        created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    setStoredTable('tenants', defaultTenants);
  }

  if (currentProfiles.length === 0) {
    const defaultProfiles = [
      // 1. Super Admin
      {
        id: 'super-admin-user-id',
        tenant_id: null,
        email: 'admin@gmail.com',
        role: 'super_admin',
        name: 'Nidaam Admin',
        phone: '+252 61 111 2233',
        password: 'admin123', // Simulated login password check
        created_at: new Date().toISOString()
      },
      // 2. Shop Tenant Owner
      {
        id: 'owner-shop-user-id',
        tenant_id: 'tenant-shop-id-111',
        email: 'owner1@gmail.com',
        role: 'owner',
        name: 'Mohamed Ali',
        phone: '+252 61 555 1122',
        password: 'owner123',
        created_at: new Date().toISOString()
      },
      // 3. Barbershop Tenant Owner
      {
        id: 'owner-barber-user-id',
        tenant_id: 'tenant-barber-id-222',
        email: 'owner2@gmail.com',
        role: 'owner',
        name: 'Ahmed Yasin',
        phone: '+252 61 777 9900',
        password: 'owner123',
        created_at: new Date().toISOString()
      },
      // 4. Shop Cashier Staff
      {
        id: 'staff-shop-user-id',
        tenant_id: 'tenant-shop-id-111',
        email: 'cashier@gmail.com',
        role: 'shop_staff',
        name: 'Halima Warsame',
        phone: '+252 61 555 3344',
        password: 'staff123',
        created_at: new Date().toISOString()
      },
      // 5. Barber Staff
      {
        id: 'staff-barber-user-id',
        tenant_id: 'tenant-barber-id-222',
        email: 'barber@gmail.com',
        role: 'barbershop_staff',
        name: 'Yonis Omar',
        phone: '+252 61 777 4455',
        password: 'staff123',
        created_at: new Date().toISOString()
      },
      // 6. Expired Shop Owner
      {
        id: 'owner-expired-user-id',
        tenant_id: 'tenant-shop-expired-333',
        email: 'expired@gmail.com',
        role: 'owner',
        name: 'Guled Hassan',
        phone: '+252 61 888 1234',
        password: 'owner123',
        created_at: new Date().toISOString()
      }
    ];
    setStoredTable('profiles', defaultProfiles);

    // Seed services for barbershop
    const defaultServices = [
      { id: 'srv-1', tenant_id: 'tenant-barber-id-222', name: 'Haircut (Normal)', price: 5.00 },
      { id: 'srv-2', tenant_id: 'tenant-barber-id-222', name: 'Shaving & Beard Grooming', price: 3.00 },
      { id: 'srv-3', tenant_id: 'tenant-barber-id-222', name: 'Hair Coloring', price: 10.00 },
      { id: 'srv-4', tenant_id: 'tenant-barber-id-222', name: 'Facial Treatment & Scrub', price: 8.00 }
    ];
    setStoredTable('services', defaultServices);

    // Seed customers for shop
    const defaultCustomers = [
      { id: 'cust-1', tenant_id: 'tenant-shop-id-111', name: 'Abdi Farah', phone: '0615559988', debt_balance: 45.00 },
      { id: 'cust-2', tenant_id: 'tenant-shop-id-111', name: 'Fartun Said', phone: '0612224455', debt_balance: 0.00 },
      { id: 'cust-3', tenant_id: 'tenant-shop-id-111', name: 'Dahir Duale', phone: '0613338811', debt_balance: 120.00 }
    ];
    setStoredTable('customers', defaultCustomers);

    // Seed debts for shop
    const defaultDebts = [
      {
        id: 'debt-rec-1',
        tenant_id: 'tenant-shop-id-111',
        customer_id: 'cust-1',
        amount_owed: 45.00,
        remaining_balance: 45.00,
        payments: [],
        status: 'unpaid',
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'debt-rec-2',
        tenant_id: 'tenant-shop-id-111',
        customer_id: 'cust-3',
        amount_owed: 150.00,
        remaining_balance: 120.00,
        payments: [
          { amount: 30.00, date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), ref: 'PAY-4412', method: 'mobile_money' }
        ],
        status: 'partially_paid',
        created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    setStoredTable('debts', defaultDebts);

    // Seed sales history for reports
    const defaultSales = [
      {
        id: 'sale-1',
        tenant_id: 'tenant-shop-id-111',
        customer_id: 'cust-2',
        items: [{ name: 'Rice 5kg', price: 8.50, qty: 1 }, { name: 'Cooking Oil 3L', price: 6.50, qty: 2 }],
        total_amount: 21.50,
        payment_method: 'mobile_money',
        transaction_ref: 'EVC-8899',
        created_by: 'staff-shop-user-id',
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'sale-2',
        tenant_id: 'tenant-shop-id-111',
        customer_id: 'cust-1',
        items: [{ name: 'Flour 10kg', price: 15.00, qty: 3 }],
        total_amount: 45.00,
        payment_method: 'debt',
        transaction_ref: '',
        created_by: 'staff-shop-user-id',
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    setStoredTable('sales', defaultSales);

    // Seed waiting list queue for barbershop
    const defaultQueue = [
      {
        id: 'queue-1',
        tenant_id: 'tenant-barber-id-222',
        customer_name: 'Farhan Nur',
        queue_number: 1,
        arrival_time: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
        service_id: 'srv-1',
        barber_id: 'staff-barber-user-id',
        status: 'completed'
      },
      {
        id: 'queue-2',
        tenant_id: 'tenant-barber-id-222',
        customer_name: 'Guled Ali',
        queue_number: 2,
        arrival_time: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        service_id: 'srv-2',
        barber_id: 'staff-barber-user-id',
        status: 'serving'
      },
      {
        id: 'queue-3',
        tenant_id: 'tenant-barber-id-222',
        customer_name: 'Kadar Bile',
        queue_number: 3,
        arrival_time: new Date().toISOString(),
        service_id: 'srv-1',
        barber_id: null,
        status: 'waiting'
      }
    ];
    setStoredTable('waiting_list', defaultQueue);

    // Seed audit logs
    const defaultAuditLogs = [
      {
        id: 'audit-1',
        tenant_id: 'tenant-shop-id-111',
        user_id: 'super-admin-user-id',
        action: 'TENANT_PROVISIONED',
        details: { message: 'Al-Baraka Supermarket tenant profile successfully provisioned' },
        created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    setStoredTable('audit_logs', defaultAuditLogs);
  }
};

// Log and save audit operations locally
export const logOfflineAudit = (tenantId: string | null, userId: string, action: string, details: any) => {
  const logs = getStoredTable('audit_logs');
  const newLog = {
    id: `audit-${Math.random().toString(36).substr(2, 9)}`,
    tenant_id: tenantId,
    user_id: userId,
    action,
    details,
    created_at: new Date().toISOString()
  };
  setStoredTable('audit_logs', [newLog, ...logs]);
};

// Offline Data Access Layer wrapping LocalStorage operations
export const offlineDb = {
  // Query tables with filters
  select: (tableName: string, filterFn?: (row: any) => boolean) => {
    let rows = getStoredTable(tableName);
    if (filterFn) {
      rows = rows.filter(filterFn);
    }
    return rows;
  },

  // Retrieve single record by ID
  selectById: (tableName: string, id: string) => {
    const rows = getStoredTable(tableName);
    return rows.find((r) => r.id === id) || null;
  },

  // Insert a new record
  insert: (tableName: string, record: any, userId?: string, logAction?: string, logDetails?: any) => {
    const rows = getStoredTable(tableName);
    const newRecord = {
      id: record.id || `${tableName.substring(0, 4)}-${Math.random().toString(36).substr(2, 9)}`,
      created_at: new Date().toISOString(),
      ...record
    };
    rows.push(newRecord);
    setStoredTable(tableName, rows);

    if (userId && logAction) {
      logOfflineAudit(record.tenant_id || null, userId, logAction, logDetails || { id: newRecord.id });
    }
    return newRecord;
  },

  // Update a record
  update: (tableName: string, id: string, updates: any, userId?: string, logAction?: string, logDetails?: any) => {
    const rows = getStoredTable(tableName);
    let updatedRecord = null;
    const updatedRows = rows.map((row) => {
      if (row.id === id) {
        updatedRecord = { ...row, ...updates };
        return updatedRecord;
      }
      return row;
    });

    setStoredTable(tableName, updatedRows);

    if (userId && logAction && updatedRecord) {
      const tenantId = (updatedRecord as any).tenant_id || (updatedRecord as any).id; // for tenant update
      logOfflineAudit(tenantId, userId, logAction, logDetails || { id, updates });
    }

    return updatedRecord;
  },

  // Delete a record
  delete: (tableName: string, id: string, userId?: string, logAction?: string, logDetails?: any) => {
    const rows = getStoredTable(tableName);
    const recordToDelete = rows.find((r) => r.id === id);
    const filteredRows = rows.filter((r) => r.id !== id);
    setStoredTable(tableName, filteredRows);

    if (userId && logAction && recordToDelete) {
      logOfflineAudit(recordToDelete.tenant_id || null, userId, logAction, logDetails || { id });
    }
    return true;
  }
};
