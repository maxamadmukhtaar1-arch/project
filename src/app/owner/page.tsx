"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useRouter } from "next/navigation";
import {
  offlineDb,
  isSupabaseConfigured,
  supabase,
  logOfflineAudit,
} from "@/lib/db";
import {
  Settings,
  Users,
  CreditCard,
  Sparkles,
  Building,
  Phone,
  Mail,
  MapPin,
  FileText,
  Languages,
  RefreshCw,
  LogOut,
  ExternalLink,
  AlertCircle,
  Clock,
  Check,
  Plus,
  Pencil,
  Trash2,
  Home,
  ShoppingBag,
  Scissors,
  DollarSign,
  Copy,
  LifeBuoy,
  TrendingUp,
  Activity,
  ArrowRight,
} from "lucide-react";
import { HelpSupportModal } from "@/components/HelpSupportModal";
import { MobileNav } from "@/components/MobileNav";

export default function OwnerDashboard() {
  const {
    user,
    loading,
    tenant,
    logout,
    refreshSession,
    createAuditLog,
    getSubscriptionAlert,
  } = useAuth();
  const { t, language, setLanguage, isRtl, formatCurrency } = useLanguage();
  const router = useRouter();

  // Redirect if not owner
  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "owner") {
      router.replace("/");
    }
  }, [user, loading, router]);

  // Tab State - Default to Home Dashboard
  const [activeTab, setActiveTab] = useState<"home" | "biz" | "staff" | "sub">(
    "home",
  );
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Metrics for Home Dashboard
  const [homeSales, setHomeSales] = useState<any[]>([]);
  const [homeCustomers, setHomeCustomers] = useState<any[]>([]);
  const [homeDebts, setHomeDebts] = useState<any[]>([]);
  const [homeQueue, setHomeQueue] = useState<any[]>([]);
  const [homeBarberRev, setHomeBarberRev] = useState<any[]>([]);

  // Business config form
  const [bizName, setBizName] = useState("");
  const [bizPhone, setBizPhone] = useState("");
  const [bizEmail, setBizEmail] = useState("");
  const [bizAddr, setBizAddr] = useState("");
  const [receiptNote, setReceiptNote] = useState("");
  const [bizCurrency, setBizCurrency] = useState("USD");
  const [isUpdatingBiz, setIsUpdatingBiz] = useState(false);

  // Staff roster list & form
  const [staffList, setStaffList] = useState<any[]>([]);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPhone, setStaffPhone] = useState("");
  const [staffRole, setStaffRole] = useState<"shop_staff" | "barbershop_staff">(
    "shop_staff",
  );
  const [staffPass, setStaffPass] = useState("staff123");
  const [staffError, setStaffError] = useState("");
  const [isAddingStaff, setIsAddingStaff] = useState(false);

  // Subscription submission form
  const [subAmount, setSubAmount] = useState("");
  const [payMethod, setPayMethod] = useState("mobile_money");
  const [transRef, setTransRef] = useState("");
  const [payDate, setPayDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [subError, setSubError] = useState("");
  const [subSuccess, setSubSuccess] = useState(false);
  const [isSubmittingSub, setIsSubmittingSub] = useState(false);
  const [subHistory, setSubHistory] = useState<any[]>([]);

  // Seed default plan cost
  useEffect(() => {
    if (tenant) {
      setBizName(tenant.name);
      setBizPhone(tenant.phone || "");
      setBizEmail(tenant.email || "");
      setBizAddr(tenant.address || "");
      setReceiptNote(
        tenant.settings?.receipt_note || "Thank you for your business!",
      );
      setBizCurrency(tenant.settings?.currency || "USD");

      const planCost = tenant.type === "shop" ? "14.99" : "9.99";
      setSubAmount(planCost);

      // Default staff role according to business type
      setStaffRole(tenant.type === "shop" ? "shop_staff" : "barbershop_staff");
    }
  }, [tenant]);

  // Load lists & home metrics
  const loadStaffAndSubs = async () => {
    if (!tenant) return;
    try {
      if (isSupabaseConfigured && supabase) {
        const { data: staffData } = await supabase
          .from("profiles")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: subData } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: false });
        const { data: slsData } = await supabase
          .from("sales")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: custData } = await supabase
          .from("customers")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: dbtData } = await supabase
          .from("debts")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: qData } = await supabase
          .from("waiting_list")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: revData } = await supabase
          .from("barber_revenue")
          .select("*")
          .eq("tenant_id", tenant.id);

        setStaffList(staffData?.filter((p) => p.role !== "owner") || []);
        setSubHistory(subData || []);
        setHomeSales(slsData || []);
        setHomeCustomers(custData || []);
        setHomeDebts(dbtData || []);
        setHomeQueue(qData || []);
        setHomeBarberRev(revData || []);
      } else {
        const allProfiles = offlineDb.select(
          "profiles",
          (p) => p.tenant_id === tenant.id && p.role !== "owner",
        );
        const allSubs = offlineDb.select(
          "subscriptions",
          (s) => s.tenant_id === tenant.id,
        );
        setStaffList(allProfiles);
        setSubHistory(
          allSubs.sort((a, b) => b.created_at.localeCompare(a.created_at)),
        );
        setHomeSales(
          offlineDb.select("sales", (s) => s.tenant_id === tenant.id),
        );
        setHomeCustomers(
          offlineDb.select("customers", (c) => c.tenant_id === tenant.id),
        );
        setHomeDebts(
          offlineDb.select("debts", (d) => d.tenant_id === tenant.id),
        );
        setHomeQueue(
          offlineDb.select("waiting_list", (q) => q.tenant_id === tenant.id),
        );
        setHomeBarberRev(
          offlineDb.select("barber_revenue", (r) => r.tenant_id === tenant.id),
        );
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
          currency: bizCurrency,
        },
      };

      if (isSupabaseConfigured && supabase) {
        await supabase.from("tenants").update(updates).eq("id", tenant.id);
      } else {
        offlineDb.update(
          "tenants",
          tenant.id,
          updates,
          user?.id,
          "TENANT_SETTINGS_UPDATED",
          updates,
        );
      }

      await createAuditLog("UPDATE_BUSINESS_INFO", { bizName });
      await refreshSession();
      alert("Business information updated successfully.");
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdatingBiz(false);
    }
  };

  // Add staff user
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError("");
    setIsAddingStaff(true);

    if (!staffName || !staffEmail || !staffPhone) {
      setStaffError("Please enter all required fields.");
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
        password: staffPass, // seed password for simulated offline log
      };

      if (isSupabaseConfigured && supabase) {
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email: staffEmail,
          password: staffPass,
          options: {
            data: {
              name: staffName,
              role: staffRole,
              tenant_id: tenant?.id,
            },
          },
        });
        if (authErr) throw authErr;

        if (authData.user) {
          // Relate properly in profiles table
          await supabase
            .from("profiles")
            .update({ tenant_id: tenant?.id })
            .eq("id", authData.user.id);
        }
      } else {
        offlineDb.insert("profiles", newStaff);
        logOfflineAudit(
          tenant?.id || null,
          user?.id || "unknown",
          "STAFF_ADDED",
          { email: staffEmail },
        );
      }

      await createAuditLog("CREATE_STAFF_ACCOUNT", {
        staffEmail,
        role: staffRole,
      });
      await loadStaffAndSubs();
      setShowAddStaffModal(false);

      // Reset form
      setStaffName("");
      setStaffEmail("");
      setStaffPhone("");
    } catch (err: any) {
      setStaffError(err.message || "Error creating staff member");
    } finally {
      setIsAddingStaff(false);
    }
  };

  // Edit & Delete Staff Handlers
  const [editingStaff, setEditingStaff] = useState<any | null>(null);
  const [showEditStaffModal, setShowEditStaffModal] = useState(false);
  const [editStaffName, setEditStaffName] = useState("");
  const [editStaffEmail, setEditStaffEmail] = useState("");
  const [editStaffPhone, setEditStaffPhone] = useState("");
  const [editStaffRole, setEditStaffRole] = useState<
    "shop_staff" | "barbershop_staff"
  >("shop_staff");

  const openEditStaffModal = (staff: any) => {
    setEditingStaff(staff);
    setEditStaffName(staff.name || "");
    setEditStaffEmail(staff.email || "");
    setEditStaffPhone(staff.phone || "");
    setEditStaffRole(staff.role || "shop_staff");
    setShowEditStaffModal(true);
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    try {
      const updates = {
        name: editStaffName,
        email: editStaffEmail,
        phone: editStaffPhone,
        role: editStaffRole,
      };
      if (isSupabaseConfigured && supabase) {
        await supabase
          .from("profiles")
          .update(updates)
          .eq("id", editingStaff.id);
      } else {
        offlineDb.update(
          "profiles",
          editingStaff.id,
          updates,
          user?.id,
          "STAFF_UPDATED",
          updates,
        );
      }
      await createAuditLog("UPDATE_STAFF_ACCOUNT", {
        id: editingStaff.id,
        name: editStaffName,
      });
      await loadStaffAndSubs();
      setShowEditStaffModal(false);
      setEditingStaff(null);
    } catch (err: any) {
      alert(err.message || "Error updating staff member");
    }
  };

  const handleDeleteStaff = async (staffId: string, staffNameStr: string) => {
    if (
      !window.confirm(
        `Are you sure you want to delete staff member "${staffNameStr}"?`,
      )
    )
      return;
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.from("profiles").delete().eq("id", staffId);
      } else {
        offlineDb.delete("profiles", staffId, user?.id, "STAFF_DELETED", {
          staffId,
        });
      }
      await createAuditLog("DELETE_STAFF_ACCOUNT", {
        staffId,
        name: staffNameStr,
      });
      await loadStaffAndSubs();
    } catch (err: any) {
      alert(err.message || "Error deleting staff member");
    }
  };

  // Submit manual subscription payment reference
  const handleSubmitSub = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubError("");
    setSubSuccess(false);
    setIsSubmittingSub(true);

    if (!transRef || !subAmount) {
      setSubError("Please fill out transaction details");
      setIsSubmittingSub(false);
      return;
    }

    try {
      const newSub = {
        tenant_id: tenant?.id,
        plan_type:
          tenant?.type === "shop" ? "shop_monthly" : "barbershop_monthly",
        amount: parseFloat(subAmount),
        payment_method: payMethod,
        transaction_ref: transRef,
        payment_date: payDate,
        status: "pending",
      };

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from("subscriptions").insert(newSub);
        if (error) throw error;
      } else {
        offlineDb.insert(
          "subscriptions",
          newSub,
          user?.id,
          "SUBSCRIPTION_SUBMITTED",
          { ref: transRef },
        );
      }

      await createAuditLog("SUBMIT_SUBSCRIPTION_REF", { transRef });
      setSubSuccess(true);
      setTransRef("");
      loadStaffAndSubs();
    } catch (err: any) {
      setSubError(err.message || "Error submitting payment reference");
    } finally {
      setIsSubmittingSub(false);
    }
  };

  // Check Expiry State
  const alertInfo = getSubscriptionAlert();
  const isDeactivated = alertInfo?.type === "expired";

  const mobileNavItems = [
    {
      icon: <Home className="w-5 h-5" />,
      label: t("home_dashboard"),
      onClick: () => setActiveTab("home"),
      active: activeTab === "home",
      disabled: isDeactivated,
    },
    {
      icon: <Settings className="w-5 h-5" />,
      label: t("owner_business_info"),
      onClick: () => setActiveTab("biz"),
      active: activeTab === "biz",
      disabled: isDeactivated,
    },
    {
      icon: <Users className="w-5 h-5" />,
      label: t("owner_staff_mgmt"),
      onClick: () => setActiveTab("staff"),
      active: activeTab === "staff",
      disabled: isDeactivated,
    },
    {
      icon: <CreditCard className="w-5 h-5" />,
      label: t("owner_sub_plan"),
      onClick: () => setActiveTab("sub"),
      active: activeTab === "sub",
    },
    {
      icon: <LifeBuoy className="w-5 h-5 text-emerald-400" />,
      label: "Help & Support Center",
      onClick: () => setShowHelpModal(true),
      variant: 'highlight' as const,
    },
  ];

  if (loading || !user || user.role !== "owner") {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
          Loading Owner Dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="bg-slate-900/80 border-b border-slate-800 px-4 md:px-6 py-3 md:py-4 flex justify-between items-center sticky top-0 z-30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="md:hidden">
            <MobileNav
              title={tenant ? tenant.name : "Business Console"}
              subtitle={t("owner_dashboard")}
              items={mobileNavItems}
              headerRight={
                <button
                  onClick={logout}
                  className="glass-btn-danger w-full py-3 text-xs flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t("logout")}</span>
                </button>
              }
            />
          </div>

          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-brand-600 to-emerald-500 flex items-center justify-center shrink-0">
            <Building className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-sm md:text-lg font-extrabold text-white tracking-wider flex items-center gap-1.5">
              <span className="truncate max-w-[140px] sm:max-w-[240px]">
                {tenant ? tenant.name : "Business Console"}
              </span>
              <span className="text-[9px] bg-slate-800 text-brand-400 px-1.5 py-0.5 rounded border border-slate-700 font-bold uppercase shrink-0">
                {tenant?.type === "shop" ? "Shop" : "Barber"}
              </span>
            </h2>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest hidden sm:block">
              {t("owner_dashboard")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <button
            onClick={() => setShowHelpModal(true)}
            className="hidden sm:flex px-3 py-1.5 bg-brand-500/10 border border-brand-500/30 text-brand-400 hover:bg-brand-600 hover:text-white rounded-lg text-xs font-semibold items-center gap-1.5 transition-all"
          >
            <LifeBuoy className="w-4 h-4 text-emerald-400" />
            <span>Help & Support</span>
          </button>

          {/* Main Redirect Button */}
          {!isDeactivated && tenant && (
            <button
              onClick={() =>
                router.push(tenant.type === "shop" ? "/shop" : "/barbershop")
              }
              className="glass-btn text-xs py-2 px-3 sm:px-4 flex items-center gap-1.5"
            >
              <span className="hidden sm:inline">Go to POS/Console</span>
              <span className="sm:hidden">Console</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={logout}
            className="hidden md:flex glass-btn-secondary py-2 text-xs items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>{t("logout")}</span>
          </button>
        </div>
      </header>

      {/* Subscription Warnings and Reminders Banner */}
      {alertInfo && alertInfo.type !== "none" && (
        <div
          className={`px-6 py-3.5 flex items-center gap-3 border-b text-xs font-semibold ${
            alertInfo.type === "expired"
              ? "bg-red-500/10 border-red-500/20 text-red-400"
              : alertInfo.type === "grace"
                ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                : "bg-slate-800/80 border-slate-700/60 text-slate-300"
          }`}
        >
          <AlertCircle className="w-4 h-4 animate-bounce shrink-0" />
          <div className="flex-1">
            {alertInfo.type === "expired" && t("sub_alert_inactive")}
            {alertInfo.type === "grace" &&
              `${t("sub_alert_grace")} (${alertInfo.days} days left in grace period)`}
            {alertInfo.type === "due" && t("sub_alert_due")}
            {alertInfo.type === "warning_3" && t("sub_alert_three_days")}
            {alertInfo.type === "warning_7" && t("sub_alert_seven_days")}
          </div>
          <button
            onClick={() => setActiveTab("sub")}
            className="px-3 py-1 bg-slate-900 border border-slate-700 rounded-lg hover:border-slate-500 text-[10px] uppercase font-bold"
          >
            Renew Now
          </button>
        </div>
      )}

      {/* Main Body GRID */}
      <main className="flex-1 p-3 md:p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 pb-24 md:pb-6">
        {/* Navigation Sidebar */}
        <div className="hidden md:block lg:col-span-3 space-y-2">
          <button
            onClick={() => !isDeactivated && setActiveTab("home")}
            disabled={isDeactivated}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2.5 transition-all ${
              isDeactivated
                ? "opacity-40 cursor-not-allowed"
                : activeTab === "home"
                  ? "bg-brand-600 text-white shadow-lg shadow-brand-600/15"
                  : "text-slate-400 hover:text-white hover:bg-slate-900"
            }`}
          >
            <Home className="w-4.5 h-4.5" />
            <span>{t("home_dashboard")}</span>
          </button>

          <button
            onClick={() => !isDeactivated && setActiveTab("biz")}
            disabled={isDeactivated}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2.5 transition-all ${
              isDeactivated
                ? "opacity-40 cursor-not-allowed"
                : activeTab === "biz"
                  ? "bg-brand-600 text-white shadow-lg shadow-brand-600/15"
                  : "text-slate-400 hover:text-white hover:bg-slate-900"
            }`}
          >
            <Settings className="w-4.5 h-4.5" />
            <span>{t("owner_business_info")}</span>
          </button>

          <button
            onClick={() => !isDeactivated && setActiveTab("staff")}
            disabled={isDeactivated}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2.5 transition-all ${
              isDeactivated
                ? "opacity-40 cursor-not-allowed"
                : activeTab === "staff"
                  ? "bg-brand-600 text-white shadow-lg shadow-brand-600/15"
                  : "text-slate-400 hover:text-white hover:bg-slate-900"
            }`}
          >
            <Users className="w-4.5 h-4.5" />
            <span>{t("owner_staff_mgmt")}</span>
          </button>

          <button
            onClick={() => setActiveTab("sub")}
            className={`w-full text-left px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2.5 transition-all ${
              activeTab === "sub"
                ? "bg-brand-600 text-white shadow-lg shadow-brand-600/15"
                : "text-slate-400 hover:text-white hover:bg-slate-900"
            }`}
          >
            <CreditCard className="w-4.5 h-4.5" />
            <span>{t("owner_sub_plan")}</span>
          </button>

          <button
            onClick={() => setShowHelpModal(true)}
            className="w-full text-left px-4 py-3 rounded-xl font-bold text-xs flex items-center gap-2.5 text-emerald-400 hover:text-emerald-300 hover:bg-slate-900 transition-all border border-emerald-500/20 bg-emerald-500/5 mt-4"
          >
            <LifeBuoy className="w-4.5 h-4.5" />
            <span>Help & Support Center</span>
          </button>
        </div>

        {/* Content panel */}
        <div className="lg:col-span-9">
          {/* TAB HOME: EXECUTIVE OVERVIEW DASHBOARD */}
          {activeTab === "home" && !isDeactivated && (
            <div className="space-y-6">
              {/* Top Banner */}
              <div className="glass-panel p-6 bg-gradient-to-r from-slate-900 via-brand-950/40 to-slate-900 border border-brand-500/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="px-2.5 py-0.5 bg-brand-500/10 text-brand-400 text-[10px] font-bold uppercase rounded-full tracking-widest border border-brand-500/20">
                    {tenant?.type === "shop"
                      ? "Retail & Supermarket Portal"
                      : "Barbershop Enterprise Portal"}
                  </span>
                  <h3 className="text-xl font-extrabold text-white mt-1">
                    Welcome back, {user?.name || "Owner"} 👋
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Here is your real-time executive dashboard overview for{" "}
                    {tenant?.name}.
                  </p>
                </div>

                <button
                  onClick={() =>
                    router.push(
                      tenant?.type === "shop" ? "/shop" : "/barbershop",
                    )
                  }
                  className="glass-btn text-xs py-2.5 px-5 font-semibold flex items-center gap-2 shadow-lg shadow-brand-500/20"
                >
                  <span>
                    Launch{" "}
                    {tenant?.type === "shop" ? "Shop POS" : "Barber Queue"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* 4 Key Statistics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-panel p-5 space-y-2 relative overflow-hidden">
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {t("today_sales")}
                    </span>
                    <div className="p-2 bg-brand-500/10 text-brand-400 rounded-lg">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                  </div>
                  <h4 className="text-2xl font-black text-white">
                    {formatCurrency(
                      homeSales.reduce(
                        (acc, s) => acc + (parseFloat(s.total_amount) || 0),
                        0,
                      ),
                    )}
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    {homeSales.length} transaction(s) today
                  </p>
                </div>

                <div className="glass-panel p-5 space-y-2 relative overflow-hidden">
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {t("today_customers")}
                    </span>
                    <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
                      <Users className="w-5 h-5" />
                    </div>
                  </div>
                  <h4 className="text-2xl font-black text-white">
                    {homeCustomers.length + homeQueue.length}
                  </h4>
                  <p className="text-[10px] text-emerald-400 font-semibold">
                    Active customer ledger
                  </p>
                </div>

                <div className="glass-panel p-5 space-y-2 relative overflow-hidden">
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {t("total_revenue")}
                    </span>
                    <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-lg">
                      <DollarSign className="w-5 h-5" />
                    </div>
                  </div>
                  <h4 className="text-2xl font-black text-cyan-300 font-mono">
                    {formatCurrency(
                      Math.max(0,
                        homeSales.reduce(
                          (acc, s) => acc + (parseFloat(s.total_amount) || 0),
                          0,
                        ) +
                        homeBarberRev.reduce(
                          (acc, r) =>
                            acc + (parseFloat(r.amount_earned) || 0) * 2,
                          0,
                        ) -
                        homeDebts
                          .filter((d) => d.status !== 'paid')
                          .reduce(
                            (acc, d) => acc + (parseFloat(d.remaining_balance) || 0),
                            0,
                          ),
                      ),
                    )}
                  </h4>
                  <p className="text-[10px] text-cyan-500/80 font-semibold">
                    Excluding outstanding debt
                  </p>
                </div>

                <div className="glass-panel p-5 space-y-2 relative overflow-hidden">
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {t("pending_payments")}
                    </span>
                    <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
                      <CreditCard className="w-5 h-5" />
                    </div>
                  </div>
                  <h4 className="text-2xl font-black text-amber-400 font-mono">
                    {formatCurrency(
                      homeDebts.reduce(
                        (acc, d) =>
                          acc + (parseFloat(d.remaining_balance) || 0),
                        0,
                      ),
                    )}
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    {homeDebts.filter((d) => d.status !== "paid").length} open
                    debt account(s)
                  </p>
                </div>
              </div>

              {/* Quick Action Buttons */}
              <div className="glass-panel p-6 space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-400" />
                  {t("quick_actions")}
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    onClick={() =>
                      router.push(
                        tenant?.type === "shop" ? "/shop" : "/barbershop",
                      )
                    }
                    className="p-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-xl text-left transition-all group"
                  >
                    <div className="p-2 bg-brand-600/15 text-brand-400 rounded-lg w-fit mb-2 group-hover:scale-110 transition">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      POS / Queue Console
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Start transactions
                    </p>
                  </button>

                  <button
                    onClick={() => setActiveTab("staff")}
                    className="p-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-xl text-left transition-all group"
                  >
                    <div className="p-2 bg-emerald-600/15 text-emerald-400 rounded-lg w-fit mb-2 group-hover:scale-110 transition">
                      <Users className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-white">Manage Staff</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Roster & Permissions
                    </p>
                  </button>

                  <button
                    onClick={() => setActiveTab("sub")}
                    className="p-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-xl text-left transition-all group"
                  >
                    <div className="p-2 bg-amber-600/15 text-amber-400 rounded-lg w-fit mb-2 group-hover:scale-110 transition">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      Subscription Payment
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Submit reference
                    </p>
                  </button>

                  <button
                    onClick={() => setShowHelpModal(true)}
                    className="p-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-xl text-left transition-all group"
                  >
                    <div className="p-2 bg-cyan-600/15 text-cyan-400 rounded-lg w-fit mb-2 group-hover:scale-110 transition">
                      <LifeBuoy className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      Contact Support
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      0634651940 / Email
                    </p>
                  </button>
                </div>
              </div>

              {/* Recent Activity Feed */}
              <div className="glass-panel p-6 space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  {t("recent_activities")}
                </h4>
                <div className="space-y-3">
                  {homeSales.length === 0 && homeQueue.length === 0 ? (
                    <p className="text-slate-500 text-xs py-4 text-center">
                      No recent activities recorded today.
                    </p>
                  ) : (
                    [...homeSales, ...homeQueue].slice(0, 5).map((act, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl flex justify-between items-center text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-800 text-brand-400 rounded-lg">
                            <Activity className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-bold text-white">
                              {act.customer_name
                                ? `Queue Customer: ${act.customer_name}`
                                : `POS Sale #${act.id.slice(0, 6)}`}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Status:{" "}
                              <span className="text-brand-400 uppercase font-semibold">
                                {act.status || "completed"}
                              </span>
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-slate-400 text-[10px]">
                          {act.created_at
                            ? new Date(act.created_at).toLocaleTimeString()
                            : "Today"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: BUSINESS SETTINGS */}
          {activeTab === "biz" && !isDeactivated && (
            <div className="glass-panel p-6 space-y-6">
              <div>
                <h3 className="text-base font-bold text-white">
                  {t("owner_business_info")}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Configure layout preferences, footer receipts, and metadata.
                </p>
              </div>

              <form onSubmit={handleUpdateBiz} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">
                      {t("sa_business_name")}
                    </label>
                    <input
                      type="text"
                      required
                      value={bizName}
                      onChange={(e) => setBizName(e.target.value)}
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">
                      {t("phone")}
                    </label>
                    <input
                      type="text"
                      value={bizPhone}
                      onChange={(e) => setBizPhone(e.target.value)}
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">
                      {t("email")}
                    </label>
                    <input
                      type="email"
                      required
                      value={bizEmail}
                      onChange={(e) => setBizEmail(e.target.value)}
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">
                      {t("address")}
                    </label>
                    <input
                      type="text"
                      value={bizAddr}
                      onChange={(e) => setBizAddr(e.target.value)}
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs text-slate-300 font-semibold">
                      {t("owner_receipt_note")}
                    </label>
                    <input
                      type="text"
                      value={receiptNote}
                      onChange={(e) => setReceiptNote(e.target.value)}
                      placeholder="e.g. Items cannot be returned after 7 days"
                      className="w-full glass-input text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">
                      {t("select_language")}
                    </label>
                    <div className="flex items-center gap-1.5 mt-1 bg-slate-900 border border-slate-700 p-1 rounded-xl">
                      {(["en", "so", "ar"] as const).map((lang) => (
                        <button
                          type="button"
                          key={lang}
                          onClick={() => setLanguage(lang)}
                          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg ${
                            language === lang
                              ? "bg-brand-600 text-white"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {lang === "en" ? "EN" : lang === "so" ? "SO" : "AR"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-300 font-semibold">
                      Currency
                    </label>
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
                  {isUpdatingBiz ? "Saving..." : t("save_changes")}
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: STAFF LIST */}
          {activeTab === "staff" && !isDeactivated && (
            <div className="glass-panel p-6 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-white">
                    {t("owner_staff_mgmt")}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage user profiles and roles inside your business.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddStaffModal(true)}
                  className="glass-btn text-xs py-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t("owner_add_staff")}</span>
                </button>
              </div>

              <div className="divide-y divide-slate-800/80">
                {staffList.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-xs">
                    No staff profiles configured yet. Click "Add Staff Member"
                    to seed.
                  </div>
                ) : (
                  staffList.map((st) => (
                    <div
                      key={st.id}
                      className="py-3 flex justify-between items-center"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-white flex items-center gap-2">
                          {st.name}
                          <span className="text-[10px] bg-slate-800 text-brand-400 border border-slate-700 px-2 py-0.5 rounded font-mono uppercase font-bold">
                            {st.role}
                          </span>
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {st.email} • {st.phone}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditStaffModal(st)}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border border-slate-700 transition-all"
                          title="Edit Staff"
                        >
                          <Pencil className="w-3.5 h-3.5 text-brand-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteStaff(st.id, st.name)}
                          className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border border-red-500/20 transition-all"
                          title="Delete Staff"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SUBSCRIPTION & BILLING */}
          {activeTab === "sub" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Plan cards */}
              <div className="md:col-span-7 space-y-6">
                <div className="glass-panel p-6 space-y-4">
                  <h3 className="text-base font-bold text-white">
                    Payment Submission Desk
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Submit your payment reference key. Our administrative super
                    admins will review and extend your account database within
                    minutes.
                  </p>

                  <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Current Cost:</span>
                      <span className="font-bold text-brand-400">
                        {tenant?.type === "shop"
                          ? "$14.99/mo (Shop Pro)"
                          : "$9.99/mo (Barbershop Elite)"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">
                        Valid Access Until:
                      </span>
                      <span className="font-mono text-white font-bold">
                        {tenant
                          ? new Date(
                              tenant.subscription_expires_at,
                            ).toLocaleDateString()
                          : "N/A"}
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
                      Payment reference received. Super admin verification
                      pending.
                    </div>
                  )}

                  <form onSubmit={handleSubmitSub} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-slate-300 font-semibold">
                          {t("owner_payment_method")}
                        </label>
                        <select
                          value={payMethod}
                          onChange={(e) => setPayMethod(e.target.value)}
                          className="w-full glass-input text-xs"
                        >
                          <option value="mobile_money">
                            Mobile Money (EVC / Zaad)
                          </option>
                          <option value="cash">Cash / Bank Transfer</option>
                          <option value="card">Credit Card</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs text-slate-300 font-semibold">
                          {t("owner_amount")}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={subAmount}
                          onChange={(e) => setSubAmount(e.target.value)}
                          className="w-full glass-input text-xs"
                        />
                      </div>

                      {/* Highlighted Payment Card for Requirement 2 */}
                      <div className="md:col-span-2 p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-brand-950/60 to-slate-900 border-2 border-brand-500/50 shadow-xl space-y-3 relative overflow-hidden">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-extrabold text-brand-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-emerald-400" />
                            {t("payment_number_heading")}
                          </span>
                          <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-bold uppercase">
                            Official Merchant Number
                          </span>
                        </div>

                        <div className="bg-slate-950/90 border border-slate-700/80 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">
                              EVC Plus / Zaad / Sahal Mobile Money
                            </p>
                            <p className="text-2xl font-mono font-black text-emerald-400">
                              0634651940
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText("0634651940");
                              alert(
                                "Payment number 0634651940 copied to clipboard!",
                              );
                            }}
                            className="w-full sm:w-auto px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-500/20 transition-all"
                          >
                            <Copy className="w-4 h-4" />
                            <span>Copy Number</span>
                          </button>
                        </div>

                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Please send your monthly subscription payment to{" "}
                          <strong>0634651940</strong> first, then enter your
                          transaction reference number below for instant super
                          admin verification.
                        </p>
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs text-slate-300 font-semibold">
                          {t("owner_transaction_ref")} *
                        </label>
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
                        <label className="text-xs text-slate-300 font-semibold">
                          Payment Date
                        </label>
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
                      {isSubmittingSub
                        ? "Submitting..."
                        : t("owner_submit_payment")}
                    </button>
                  </form>
                </div>
              </div>

              {/* Sub history list */}
              <div className="md:col-span-5 space-y-4">
                <div className="glass-panel p-6 space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-1.5">
                    History
                  </h4>

                  <div className="space-y-3 max-h-[380px] overflow-y-auto">
                    {subHistory.length === 0 ? (
                      <p className="text-[10px] text-slate-500 text-center py-4">
                        No previous submissions.
                      </p>
                    ) : (
                      subHistory.map((sh) => (
                        <div
                          key={sh.id}
                          className="p-3 bg-slate-900/60 border border-slate-850 rounded-xl space-y-1"
                        >
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="font-bold text-white font-mono">
                              {sh.transaction_ref}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold uppercase text-[8px] ${
                                sh.status === "approved"
                                  ? "bg-brand-500/10 text-brand-400"
                                  : sh.status === "rejected"
                                    ? "bg-red-500/10 text-red-400"
                                    : "bg-amber-500/10 text-amber-400"
                              }`}
                            >
                              {sh.status}
                            </span>
                          </div>
                          <div className="flex justify-between text-[9px] text-slate-500">
                            <span>{sh.payment_date}</span>
                            <span className="text-white font-bold">
                              {formatCurrency(parseFloat(sh.amount))}
                            </span>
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
              {t("owner_add_staff")}
            </h3>

            {staffError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg">
                {staffError}
              </div>
            )}

            <form onSubmit={handleAddStaff} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  {t("name")} *
                </label>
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
                <label className="text-xs text-slate-300 font-semibold">
                  {t("email")} *
                </label>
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
                <label className="text-xs text-slate-300 font-semibold">
                  {t("phone")} *
                </label>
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
                <label className="text-xs text-slate-300 font-semibold">
                  Staff Password *
                </label>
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
                <label className="text-xs text-slate-300 font-semibold">
                  {t("owner_staff_role")} *
                </label>
                <select
                  value={staffRole}
                  onChange={(e) =>
                    setStaffRole(
                      e.target.value as "shop_staff" | "barbershop_staff",
                    )
                  }
                  className="w-full glass-input text-xs"
                >
                  {tenant?.type === "shop" ? (
                    <option value="shop_staff">Shop Cashier Staff</option>
                  ) : (
                    <option value="barbershop_staff">
                      Barber Stylist Staff
                    </option>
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
                  {isAddingStaff ? "Adding..." : "Save Staff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT STAFF MODAL */}
      {showEditStaffModal && editingStaff && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-8 max-w-md w-full">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Pencil className="w-5 h-5 text-brand-500" />
              Edit Staff Member
            </h3>

            <form onSubmit={handleUpdateStaff} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  {t("name")} *
                </label>
                <input
                  type="text"
                  required
                  value={editStaffName}
                  onChange={(e) => setEditStaffName(e.target.value)}
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  {t("email")} *
                </label>
                <input
                  type="email"
                  required
                  value={editStaffEmail}
                  onChange={(e) => setEditStaffEmail(e.target.value)}
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  {t("phone")} *
                </label>
                <input
                  type="text"
                  required
                  value={editStaffPhone}
                  onChange={(e) => setEditStaffPhone(e.target.value)}
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  {t("owner_staff_role")} *
                </label>
                <select
                  value={editStaffRole}
                  onChange={(e) =>
                    setEditStaffRole(
                      e.target.value as "shop_staff" | "barbershop_staff",
                    )
                  }
                  className="w-full glass-input text-xs"
                >
                  <option value="shop_staff">Shop Cashier Staff</option>
                  <option value="barbershop_staff">Barber Stylist Staff</option>
                </select>
              </div>

              <div className="flex gap-4 border-t border-slate-800/80 pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setShowEditStaffModal(false)}
                  className="glass-btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="glass-btn text-xs">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HELP & SUPPORT MODAL */}
      <HelpSupportModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
      />

      {/* MOBILE BOTTOM ACTION BAR */}
      <div className="mobile-action-bar no-print" role="navigation" aria-label="Mobile navigation">
        {[
          { tab: 'home', label: 'Home', icon: '🏠', disabled: isDeactivated },
          { tab: 'biz', label: 'Business', icon: '⚙️', disabled: isDeactivated },
          { tab: 'staff', label: 'Staff', icon: '👥', disabled: isDeactivated },
          { tab: 'sub', label: 'Billing', icon: '💳', disabled: false },
        ].map((item) => (
          <button
            key={item.tab}
            disabled={item.disabled}
            onClick={() => setActiveTab(item.tab as any)}
            className={`flex-1 flex flex-col items-center gap-1 py-1 rounded-xl text-[10px] font-bold transition-all ${
              item.disabled
                ? 'opacity-40 cursor-not-allowed text-slate-600'
                : activeTab === item.tab
                ? 'text-brand-400 bg-brand-500/10'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <span className="text-lg leading-none">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
