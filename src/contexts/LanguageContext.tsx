'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'so' | 'ar';

interface Translations {
  [key: string]: {
    [lang in Language]: string;
  };
}

export const translations: Translations = {
  // Navigation & Branding
  platform_name: { en: 'NIDAAM', so: 'NIDAAM', ar: 'نظام' },
  platform_tagline: { en: 'Enterprise SaaS Management Platform', so: 'Madasha Maamulka Ganacsiga SaaS', ar: 'منصة إدارة الأعمال السحابية' },
  logout: { en: 'Logout', so: 'Ka Bax', ar: 'تسجيل الخروج' },
  settings: { en: 'Settings', so: 'Habeenno', ar: 'الإعدادات' },
  dashboard: { en: 'Dashboard', so: 'Koobka Hawlaha', ar: 'لوحة التحكم' },
  loading: { en: 'Loading...', so: 'Waa la rarayaa...', ar: 'جاري التحميل...' },
  save_changes: { en: 'Save Changes', so: 'Save Geli Isbedelada', ar: 'حفظ التغييرات' },
  actions: { en: 'Actions', so: 'Hawlaha', ar: 'الإجراءات' },
  status: { en: 'Status', so: 'Heerka', ar: 'الحالة' },
  created_at: { en: 'Created Date', so: 'Taariikhda la Abuuray', ar: 'تاريخ الإنشاء' },
  phone: { en: 'Phone Number', so: 'Lambarka Tel', ar: 'رقم الهاتف' },
  email: { en: 'Email Address', so: 'Iimaylka', ar: 'البريد الإلكتروني' },
  address: { en: 'Address', so: 'Ciwaanka', ar: 'العنوان' },
  name: { en: 'Name', so: 'Magaca', ar: 'الاسم' },
  owner: { en: 'Owner', so: 'Mulkiilaha', ar: 'المالك' },
  staff: { en: 'Staff', so: 'Shaqaalaha', ar: 'الموظفين' },
  active: { en: 'Active', so: 'Firfircoon', ar: 'نشط' },
  suspended: { en: 'Suspended', so: 'La Hakiyey', ar: 'موقوف' },
  inactive: { en: 'Inactive', so: 'Aan Firfircoonayn', ar: 'غير نشط' },
  pending: { en: 'Pending', so: 'Sugaya', ar: 'معلق' },

  // Auth Page
  login_title: { en: 'Welcome to NIDAAM', so: 'Ku Soo Dhowow NIDAAM', ar: 'مرحباً بك في نظام' },
  login_subtitle: { en: 'Sign in to access your business panel', so: 'Geli iimaylkaaga si aad u hesho dashboardkaaga', ar: 'سجل الدخول للوصول إلى لوحة التحكم الخاصة بك' },
  login_btn: { en: 'Sign In', so: 'Gali', ar: 'تسجيل الدخول' },
  invalid_credentials: { en: 'Invalid email or password', so: 'Iimayl ama eray-sir ah oo khaldan', ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
  role_super_admin: { en: 'Super Admin', so: 'Maamulaha Guud', ar: 'المدير العام' },
  role_owner: { en: 'Business Owner', so: 'Mulkiilaha Ganacsiga', ar: 'مالك العمل' },
  role_shop_staff: { en: 'Shop Cashier', so: 'Kashiyerka Dukaanka', ar: 'كاشير المحل' },
  role_barbershop_staff: { en: 'Barber Staff', so: 'Shaqaalaha Timo-jaraha', ar: 'حلاق' },

  // Super Admin
  sa_title: { en: 'Super Admin Control Center', so: 'Xarunta Maamulka Guud', ar: 'مركز تحكم المدير العام' },
  sa_tenants_tab: { en: 'Tenant Businesses', so: 'Ganacsiyada Diiwaangashan', ar: 'إدارة الشركات المستأجرة' },
  sa_subscriptions_tab: { en: 'Payment Verifications', so: 'Xaqiijinta Lacagaha', ar: 'التحقق من الدفعات' },
  sa_audit_tab: { en: 'Security Audit Logs', so: 'Log-yada Amniga', ar: 'سجلات عمليات الأمان' },
  sa_create_tenant: { en: 'Register New Tenant', so: 'Diiwaangeli Ganacsi Cusub', ar: 'تسجيل شركة جديدة' },
  sa_business_name: { en: 'Business Name', so: 'Magaca Ganacsiga', ar: 'اسم الشركة' },
  sa_business_type: { en: 'Business Type', so: 'Nooca Ganacsiga', ar: 'نوع العمل' },
  sa_select_type: { en: 'Select Type', so: 'Dooro Nooca', ar: 'اختر النوع' },
  sa_owner_name: { en: 'Owner Name', so: 'Magaca Mulkiilaha', ar: 'اسم المالك' },
  sa_owner_email: { en: 'Owner Email', so: 'Iimaylka Mulkiilaha', ar: 'البريد الإلكتروني للمالك' },
  sa_owner_password: { en: 'Initial Password', so: 'Erayga-Sirta ee Hore', ar: 'كلمة المرور الأولية' },
  sa_owner_phone: { en: 'Owner Phone', so: 'Tel-ka Mulkiilaha', ar: 'هاتف المالك' },
  sa_location: { en: 'Location/Address', so: 'Goobta/Ciwaanka', ar: 'الموقع/العنوان' },
  sa_creating: { en: 'Creating Tenant...', so: 'Abuuraya Ganacsiga...', ar: 'جاري إنشاء الشركة...' },
  sa_total_tenants: { en: 'Total Tenants', so: 'Ganacsiyada Guud', ar: 'إجمالي الشركات' },
  sa_pending_verifications: { en: 'Pending Verification', so: 'Lacago Sugaya Xaqiijin', ar: 'دفعات معلقة للتحقق' },
  sa_total_sales_value: { en: 'Aggregated Sales Value', so: 'Wadarta Iibka Guud', ar: 'إجمالي قيمة المبيعات' },
  sa_actions_activate: { en: 'Activate', so: 'Daar', ar: 'تنشيط' },
  sa_actions_deactivate: { en: 'Deactivate', so: 'Demi', ar: 'إلغاء التنشيط' },
  sa_actions_suspend: { en: 'Suspend', so: 'Haki', ar: 'إيقاف مؤقت' },
  sa_actions_delete: { en: 'Delete', so: 'Tir', ar: 'حذف' },
  sa_confirm_delete: { en: 'Are you sure you want to delete this tenant? This action is permanent and deletes all data.', so: 'Ma hubtaa inaad rabto inaad tirtirto ganacsigan? Tallaabadan waa mid joogto ah oo tirtiraysa dhammaan xogta.', ar: 'هل أنت متأكد من حذف هذه الشركة؟ هذا الإجراء نهائي وسيحذف جميع البيانات.' },
  sa_sub_requests: { en: 'Manual Subscription Requests', so: 'Codsiyada Cusboonaysiinta Lacagaha', ar: 'طلبات الاشتراك اليدوية' },
  sa_sub_approve: { en: 'Approve Payment', so: 'Anba-qaad Lacagta', ar: 'موافقة على الدفع' },
  sa_sub_reject: { en: 'Reject Payment', so: 'Diid Lacagta', ar: 'رفض الدفع' },
  sa_audit_action: { en: 'Action Performed', so: 'Tallaabada la Qaaday', ar: 'العملية المنفذة' },
  sa_audit_user: { en: 'User', so: 'Isticmaalaha', ar: 'المستخدم' },
  sa_audit_details: { en: 'Details', so: 'Faahfaahinta', ar: 'التفاصيل' },
  sa_audit_date: { en: 'Timestamp', so: 'Waqtiga', ar: 'الوقت والتاريخ' },

  // Owner Dashboard
  owner_dashboard: { en: 'Owner Dashboard', so: 'Dashboardka Mulkiilaha', ar: 'لوحة التحكم للمالك' },
  owner_business_info: { en: 'Business Configuration', so: 'Habaynta Ganacsiga', ar: 'إعدادات الشركة' },
  owner_staff_mgmt: { en: 'Staff Management', so: 'Maamulka Shaqaalaha', ar: 'إدارة الموظفين' },
  owner_add_staff: { en: 'Add Staff Member', so: 'Kudar Shaqaale Cusub', ar: 'إضافة موظف جديد' },
  owner_staff_role: { en: 'Staff Role', so: 'Kaalinta Shaqaalaha', ar: 'دور الموظف' },
  owner_sub_plan: { en: 'Subscription Status', so: 'Xaaladda Diiwaangelinta', ar: 'حالة الاشتراك' },
  owner_select_plan: { en: 'Select Plan & Submit Payment', so: 'Dooro Qorshaha & Gudbi Lacagta', ar: 'اختر الخطة وقدم الدفعة' },
  owner_days_remaining: { en: 'Days Remaining', so: 'Maalmood ee Haray', ar: 'الأيام المتبقية' },
  owner_subscription_expired: { en: 'Subscription Expired', so: 'Diiwaangelintii Way Dhacday', ar: 'انتهت صلاحية الاشتراك' },
  owner_payment_method: { en: 'Payment Method', so: 'Qaabka Lacag Bixinta', ar: 'طريقة الدفع' },
  owner_amount: { en: 'Amount ($)', so: 'Cadadka ($)', ar: 'المبلغ ($)' },
  owner_transaction_ref: { en: 'Transaction Reference No.', so: 'Lambarka Xaqiijinta Lacagta', ar: 'رقم مرجع المعاملة' },
  owner_submit_payment: { en: 'Submit Payment Reference', so: 'Gudbi Xaqiijinta Lacagta', ar: 'إرسال مرجع الدفعة' },
  owner_receipt_settings: { en: 'Receipt Printing Settings', so: 'Habaynta Iibka & Rasiidhada', ar: 'إعدادات طباعة الإيصالات' },
  owner_receipt_note: { en: 'Receipt Footer Note', so: 'Qoraalka Hoose ee Rasiidhka', ar: 'ملاحظة أسفل الإيصال' },

  // Shop Dashboard (POS)
  shop_pos: { en: 'Point of Sale (POS)', so: 'POS - Nidaamka Iibka', ar: 'نقطة البيع (POS)' },
  shop_customers: { en: 'Customer Database', so: 'Macaamiisha', ar: 'قاعدة بيانات العملاء' },
  shop_debts: { en: 'Debt Ledger', so: 'Diiwaanka Deynta', ar: 'دفتر الديون' },
  shop_reports: { en: 'Sales Reports', so: 'Warbixinta Iibka', ar: 'تقارير المبيعات' },
  shop_search_customer: { en: 'Search Customer (Name or Phone)', so: 'Raadi Macmiil (Magac ama Tel)', ar: 'البحث عن عميل (الاسم أو الهاتف)' },
  shop_create_customer: { en: 'Create New Customer', so: 'Abuur Macmiil Cusub', ar: 'إنشاء عميل جديد' },
  shop_checkout: { en: 'Checkout POS', so: 'Iibso', ar: 'إتمام البيع' },
  shop_item_name: { en: 'Item Name', so: 'Magaca Alaabta', ar: 'اسم السلعة/الخدمة' },
  shop_price: { en: 'Price', so: 'Qiimaha', ar: 'السعر' },
  shop_qty: { en: 'Quantity', so: 'Tirada', ar: 'الكمية' },
  shop_add_item: { en: 'Add Item to Cart', so: 'Ku dar Alaabta', ar: 'إضافة إلى السلة' },
  shop_cart_total: { en: 'Total Amount Due', so: 'Wadarta Lacagta Iibka', ar: 'إجمالي المبلغ المستحق' },
  shop_record_sale: { en: 'Complete Transaction', so: 'Dhamaystir Iibka', ar: 'إتمام المعاملة' },
  shop_print_receipt: { en: 'Generate PDF Receipt', so: 'Soo saar Rasiidh PDF', ar: 'إنشاء إيصال PDF' },
  shop_debt_recorded: { en: 'Remaining Debt', so: 'Deynta Hadhay', ar: 'الدين المتبقي' },
  shop_pay_debt: { en: 'Record Debt Payment', so: 'Bixi Qayb ka mid ah Deynta', ar: 'تسجيل دفع دين' },
  shop_amount_paid: { en: 'Amount Paid ($)', so: 'Lacagta la Bixiyey ($)', ar: 'المبلغ المدفوع ($)' },
  shop_debt_history: { en: 'Payment History', so: 'Taariikhda Bixinta', ar: 'سجل الدفعات' },

  // Barbershop Dashboard
  barber_queue: { en: 'Waiting Queue', so: 'Safarka Sugitaanka', ar: 'طابور الانتظار' },
  barber_services: { en: 'Services Menu', so: 'Adeegyada', ar: 'قائمة الخدمات' },
  barber_staff_rev: { en: 'Barber Commissions', so: 'Dakhliga Timo-jarayaasha', ar: 'عمولات الحلاقين' },
  barber_queue_add: { en: 'Add Customer to Queue', so: 'Ku dar Macmiil Safka', ar: 'إضافة عميل إلى الطابور' },
  barber_customer_name: { en: 'Customer Name', so: 'Magaca Macmiilka', ar: 'اسم العميل' },
  barber_queue_num: { en: 'Queue No.', so: 'Lambarka Safka', ar: 'رقم الطابور' },
  barber_arrival_time: { en: 'Arrival', so: 'Waqtiga Iridda', ar: 'وقت الوصول' },
  barber_select_barber: { en: 'Assign Barber', so: 'U Qoondee Timo-jare', ar: 'تعيين الحلاق' },
  barber_select_service: { en: 'Select Service', so: 'Adeega la Qabanayo', ar: 'اختر الخدمة' },
  barber_status_waiting: { en: 'Waiting', so: 'Sugaya', ar: 'ينتظر' },
  barber_status_serving: { en: 'Serving', so: 'La Jrayo', ar: 'قيد الخدمة' },
  barber_status_completed: { en: 'Completed', so: 'Dhamaaday', ar: 'مكتمل' },
  barber_status_cancelled: { en: 'Cancelled', so: 'La Buriyey', ar: 'ملغي' },
  barber_action_serve: { en: 'Start Service', so: 'Ka Bilow', ar: 'بدء الخدمة' },
  barber_action_complete: { en: 'Complete Service', so: 'Dhameey', ar: 'إكمال الخدمة' },
  barber_action_cancel: { en: 'Cancel Queue', so: 'Ka Saar Safka', ar: 'إلغاء' },
  barber_today_rev: { en: "Today's Total Revenue", so: 'Dakhliga Maanta ee Guud', ar: 'إجمالي دخل اليوم' },
  barber_rev_by_barber: { en: 'Earnings by Staff', so: 'Dakhliga Timo-jare kasta', ar: 'أرباح الموظفين' },
  barber_monthly_rev: { en: 'Monthly Sales Revenue', so: 'Dakhliga Iibka ee Bisha', ar: 'الإيرادات الشهرية' },
  barber_performance: { en: 'Barber Performance Indicators', so: 'Tilmaamayaasha Hawl-qabadka', ar: 'مؤشرات أداء الحلاقين' },
  barber_add_service: { en: 'Create New Service', so: 'Kudar Adeeg Cusub', ar: 'إنشاء خدمة جديدة' },
  barber_commission: { en: 'Barber Split/Commission ($)', so: 'Kallinta Timo-jaraha ($)', ar: 'عمولة الحلاق ($)' },

  // Billing Plans Details
  plan_shop_title: { en: 'Shop Management Pro', so: 'Dukaamada Pro', ar: 'إدارة المحلات برو' },
  plan_barber_title: { en: 'Barbershop Management Elite', so: 'Timo-jarayaasha Elite', ar: 'إدارة الصالونات إيليت' },
  plan_shop_price: { en: '$14.99 / month', so: '$14.99 bishii', ar: '$14.99 / شهرياً' },
  plan_barber_price: { en: '$9.99 / month', so: '$9.99 bishii', ar: '$9.99 / شهرياً' },
  plan_trial_title: { en: '30-Day Free Trial', so: '30 Maalmood Oo Bilaash Ah', ar: 'تجربة مجانية لمدة ٣٠ يوماً' },

  // Alerts, Subscriptions, Warnings
  sub_alert_warning: { en: 'Subscription Warning', so: 'Digniin Diiwaangelin', ar: 'تحذير انتهاء الاشتراك' },
  sub_alert_seven_days: { en: 'Your subscription will expire in 7 days. Please renew to avoid service interruption.', so: 'Diiwaangelintaada waxay ku dhacaysaa 7 maalmood gudahood. Fadlan bixi lacagta.', ar: 'سينتهي اشتراكك خلال ٧ أيام. يرجى التجديد لتجنب انقطاع الخدمة.' },
  sub_alert_three_days: { en: 'Your subscription will expire in 3 days. Action required immediately.', so: 'Diiwaangelintaada waxay ku dhacaysaa 3 maalmood gudahood. Fadlan bixi lacagta hadda.', ar: 'سينتهي اشتراكك خلال ٣ أيام. يرجى سداد الاشتراك الآن.' },
  sub_alert_due: { en: 'Your subscription is due today. Entering a 7-day grace period.', so: 'Maanta waa maalintii diiwaangelintaadu dhici lahayd. Waxaad ku jirtaa 7 casho oo dheeraad ah.', ar: 'اليوم تاريخ استحقاق اشتراكك. تبدأ الآن فترة السماح لمدة ٧ أيام.' },
  sub_alert_grace: { en: 'Account in grace period. Please submit transaction details.', so: 'Koontadu waxay ku jirtaa waqti dheeraad ah. Fadlan gudbi lacag bixinta.', ar: 'الحساب في فترة السماح. يرجى تقديم تفاصيل الدفعة لتجنب الإغلاق.' },
  sub_alert_inactive: { en: 'Your account has been deactivated due to non-payment. Your business data remains safe.', so: 'Koontadaada waa la demiyey sababo la xiriira lacag la\'aan. Xogtaada waa ammaan.', ar: 'تم إلغاء تنشيط حسابك لعدم السداد. بياناتك محفوظة بأمان.' },

  // Language settings
  lang_en: { en: 'English', so: 'English', ar: 'English' },
  lang_so: { en: 'Somali', so: 'Soomaali', ar: 'Soomaali' },
  lang_ar: { en: 'Arabic', so: 'Arabic', ar: 'العربية' },
  select_language: { en: 'System Language', so: 'Luuqadda Nidaamka', ar: 'لغة النظام' },

  // Help & Support & Home Dashboard Translations
  help_support: { en: 'Help & Support Center', so: 'Xarunta Taageerada & Caawinta', ar: 'مركز الدعم والمساعدة' },
  send_complaint: { en: 'Send Complaint', so: 'Gudbi Cabasho', ar: 'إرسال شكوى' },
  send_suggestion: { en: 'Send Suggestion', so: 'Gudbi Talo', ar: 'إرسال اقتراح' },
  send_feedback: { en: 'Send Feedback', so: 'Gudbi Arti-bixin', ar: 'إرسال ملاحظات' },
  report_problem: { en: 'Report Problem', so: 'Warbixin Dhibaatada', ar: 'الإبلاغ عن مشكلة' },
  immediate_assistance: { en: 'Need Immediate Assistance?', so: 'Ma U Baahan Tahay Caawimo Degdeg Ah?', ar: 'هل تحتاج إلى مساعدة فورية؟' },
  call_support: { en: 'Call: 0634651940', so: 'Wac: 0634651940', ar: 'اتصل: 0634651940' },
  email_support: { en: 'Email: nidaambusinesssystem@gmail.com', so: 'Iimayl: nidaambusinesssystem@gmail.com', ar: 'البريد: nidaambusinesssystem@gmail.com' },
  contact_support: { en: 'Contact Support', so: 'La Xiriir Taageerada', ar: 'تواصل مع الدعم' },
  payment_number_heading: { en: 'Send Subscription Payment To', so: 'U Dir Lacagta Diiwaangelinta', ar: 'إرسال مبلغ الاشتراك إلى' },
  home_dashboard: { en: 'Home Dashboard', so: 'Dabaysha Hore (Home)', ar: 'الرئيسية' },
  today_sales: { en: "Today's Sales", so: 'Iibka Maanta', ar: 'مبيعات اليوم' },
  today_customers: { en: "Today's Customers", so: 'Macaamiisha Maanta', ar: 'عملاء اليوم' },
  total_revenue: { en: 'Held Funds', so: 'Lacagta Hadda Gacanta Ku Jirta', ar: 'الأموال المحتجزة' },
  pending_payments: { en: 'Pending Payments', so: 'Lacagaha Sugaya', ar: 'المبالغ المعلقة' },
  recent_activities: { en: 'Recent Activities', so: 'Hawlihii Ugu Dambeeyay', ar: 'الأنشطة الأخيرة' },
  quick_actions: { en: 'Quick Action Buttons', so: 'Tallaabooyinka Degdegga Ah', ar: 'الإجراءات السريعة' },
  reset_password: { en: 'Reset Password', so: 'Erayga-Sirta Cusboonaysii', ar: 'إعادة ضبط كلمة المرور' },
  my_assigned_jobs: { en: 'My Assigned Customers', so: 'Macaamiisha la Igu Qoondeeyay', ar: 'مهامي وعملائي المخصصين' },
};

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  isRtl: boolean;
  formatCurrency: (amount: number) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  // Load language preference from localStorage on mount
  useEffect(() => {
    const savedLang = localStorage.getItem('nidaam_lang') as Language;
    if (savedLang && ['en', 'so', 'ar'].includes(savedLang)) {
      setLanguageState(savedLang);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('nidaam_lang', lang);
  };

  const t = (key: string): string => {
    if (!translations[key]) return key;
    return translations[key][language] || translations[key]['en'] || key;
  };

  const isRtl = language === 'ar';

  const formatCurrency = (amount: number) => {
    // Basic currency formatting
    const safeAmount = isNaN(amount) ? 0 : amount;
    return new Intl.NumberFormat(language === 'ar' ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(safeAmount);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRtl, formatCurrency }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
