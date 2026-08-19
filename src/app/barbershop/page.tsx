"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useRouter } from "next/navigation";
import { offlineDb, isSupabaseConfigured, supabase } from "@/lib/db";
import {
  Users,
  Scissors,
  BarChart3,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  Play,
  XCircle,
  ArrowLeft,
  DollarSign,
  Sparkles,
  TrendingUp,
  Pencil,
  LifeBuoy,
} from "lucide-react";
import { HelpSupportModal } from "@/components/HelpSupportModal";
import { MobileNav } from "@/components/MobileNav";

export default function BarbershopManagement() {
  const { user, loading, tenant, logout, getSubscriptionAlert } = useAuth();
  const { t, language, isRtl, formatCurrency } = useLanguage();
  const router = useRouter();

  // Redirect if unauthorized
  useEffect(() => {
    if (loading) return;
    if (!user || (user.role !== "owner" && user.role !== "barbershop_staff")) {
      router.replace("/");
    }
  }, [user, loading, router]);

  // Tab State
  const [activeTab, setActiveTab] = useState<
    "queue" | "services" | "revenue" | "reports"
  >("queue");
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Database lists
  const [waitingList, setWaitingList] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [barberRevenue, setBarberRevenue] = useState<any[]>([]);
  const [barbersList, setBarbersList] = useState<any[]>([]);

  // Queue form state
  const [custName, setCustName] = useState("");
  const [selectedBarberId, setSelectedBarberId] = useState("");
  const [selectedSrvId, setSelectedSrvId] = useState("");
  const [queueError, setQueueError] = useState("");

  // Service form state
  const [srvName, setSrvName] = useState("");
  const [srvPrice, setSrvPrice] = useState("");
  const [srvError, setSrvError] = useState("");

  // Expiry check
  const alertInfo = getSubscriptionAlert();
  const isDeactivated = alertInfo?.type === "expired";

  // Role-Based Data Isolation (Requirement 6 & Requirement 7)
  const isStaffBarber = user?.role === "barbershop_staff";

  // Strict Data Filtering: Staff members only see their own assigned customers, earnings, and reports
  const filteredQueue = isStaffBarber
    ? waitingList.filter((q) => q.barber_id === user?.id)
    : waitingList;

  const filteredBarberRevenue = isStaffBarber
    ? barberRevenue.filter((r) => r.barber_id === user?.id)
    : barberRevenue;

  const filteredBarbersList = isStaffBarber
    ? barbersList.filter((b) => b.id === user?.id)
    : barbersList;

  const activeQueue = filteredQueue.filter(
    (q) => q.status === "waiting" || q.status === "serving",
  );
  const todayRevenueVal = isStaffBarber
    ? filteredBarberRevenue.reduce(
        (acc, r) => acc + parseFloat(r.amount_earned),
        0,
      )
    : filteredBarberRevenue.reduce(
        (acc, r) => acc + parseFloat(r.amount_earned) * 2,
        0,
      );

  // Load Database data
  const loadBarberData = async () => {
    if (!tenant) return;
    try {
      if (isSupabaseConfigured && supabase) {
        const { data: qData } = await supabase
          .from("waiting_list")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: sData } = await supabase
          .from("services")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: revData } = await supabase
          .from("barber_revenue")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: staffData } = await supabase
          .from("profiles")
          .select("*")
          .eq("tenant_id", tenant.id)
          .eq("role", "barbershop_staff");

        setWaitingList(qData || []);
        setServices(sData || []);
        setBarberRevenue(revData || []);
        setBarbersList(staffData || []);
      } else {
        setWaitingList(
          offlineDb.select("waiting_list", (q) => q.tenant_id === tenant.id),
        );
        setServices(
          offlineDb.select("services", (s) => s.tenant_id === tenant.id),
        );
        setBarberRevenue(
          offlineDb.select("barber_revenue", (r) => r.tenant_id === tenant.id),
        );
        setBarbersList(
          offlineDb.select(
            "profiles",
            (p) => p.tenant_id === tenant.id && p.role === "barbershop_staff",
          ),
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadBarberData();
  }, [tenant]);

  // Seed form dropdown selections once loaded
  useEffect(() => {
    if (barbersList.length > 0 && !selectedBarberId) {
      setSelectedBarberId(barbersList[0].id);
    }
    if (services.length > 0 && !selectedSrvId) {
      setSelectedSrvId(services[0].id);
    }
  }, [barbersList, services]);

  // Add customer to Queue
  const handleAddToQueue = async (e: React.FormEvent) => {
    e.preventDefault();
    setQueueError("");

    if (!custName || !selectedSrvId) {
      setQueueError("Please enter customer name and select a service.");
      return;
    }

    try {
      const activeQueue = waitingList.filter(
        (q) => q.status === "waiting" || q.status === "serving",
      );
      const queueNumber = activeQueue.length + 1;

      const newQueueItem = {
        tenant_id: tenant?.id,
        customer_name: custName,
        queue_number: queueNumber,
        service_id: selectedSrvId,
        barber_id: selectedBarberId || null,
        status: "waiting",
      };

      if (isSupabaseConfigured && supabase) {
        await supabase.from("waiting_list").insert(newQueueItem);
      } else {
        offlineDb.insert(
          "waiting_list",
          newQueueItem,
          user?.id,
          "QUEUE_CUSTOMER_ADDED",
          { name: custName },
        );
      }

      setCustName("");
      loadBarberData();
    } catch (err: any) {
      setQueueError(err.message || "Error joining waiting list.");
    }
  };

  // Transition queue status: 'waiting' -> 'serving'
  const handleStartServe = async (queueId: string) => {
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase
          .from("waiting_list")
          .update({ status: "serving" })
          .eq("id", queueId);
      } else {
        offlineDb.update(
          "waiting_list",
          queueId,
          { status: "serving" },
          user?.id,
          "QUEUE_STATUS_SERVE",
          { queueId },
        );
      }
      loadBarberData();
    } catch (e) {
      console.error(e);
    }
  };

  // Transition queue status: 'serving' -> 'completed' (logs revenue splitting!)
  const handleCompleteServe = async (qItem: any) => {
    if (!qItem.barber_id || !qItem.service_id) {
      alert("A barber and service must be assigned to complete the session.");
      return;
    }

    const srv = services.find((s) => s.id === qItem.service_id);
    const servicePrice = srv ? parseFloat(srv.price) : 0.0;

    // Commission split simulation: 50% split default
    const commissionVal = servicePrice * 0.5;

    try {
      if (isSupabaseConfigured && supabase) {
        await supabase
          .from("waiting_list")
          .update({ status: "completed" })
          .eq("id", qItem.id);
        await supabase.from("barber_revenue").insert({
          tenant_id: tenant?.id,
          barber_id: qItem.barber_id,
          service_id: qItem.service_id,
          amount_earned: commissionVal,
          date: new Date().toISOString().split("T")[0],
        });
      } else {
        offlineDb.update(
          "waiting_list",
          qItem.id,
          { status: "completed" },
          user?.id,
          "QUEUE_STATUS_COMPLETE",
          { queueId: qItem.id },
        );
        offlineDb.insert(
          "barber_revenue",
          {
            tenant_id: tenant?.id,
            barber_id: qItem.barber_id,
            service_id: qItem.service_id,
            amount_earned: commissionVal,
            date: new Date().toISOString().split("T")[0],
          },
          user?.id,
          "REVENUE_SPLIT_RECORDED",
          { amount: commissionVal },
        );
      }
      loadBarberData();
    } catch (e) {
      console.error(e);
    }
  };

  // Transition queue status: cancel queue item
  const handleCancelQueue = async (queueId: string) => {
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase
          .from("waiting_list")
          .update({ status: "cancelled" })
          .eq("id", queueId);
      } else {
        offlineDb.update(
          "waiting_list",
          queueId,
          { status: "cancelled" },
          user?.id,
          "QUEUE_STATUS_CANCEL",
          { queueId },
        );
      }
      loadBarberData();
    } catch (e) {
      console.error(e);
    }
  };

  // Add Service
  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSrvError("");

    if (!srvName || !srvPrice || parseFloat(srvPrice) <= 0) {
      setSrvError("Please enter service name and price.");
      return;
    }

    try {
      const newSrv = {
        tenant_id: tenant?.id,
        name: srvName,
        price: parseFloat(srvPrice),
      };

      if (isSupabaseConfigured && supabase) {
        await supabase.from("services").insert(newSrv);
      } else {
        offlineDb.insert("services", newSrv, user?.id, "SERVICE_CREATED", {
          name: srvName,
        });
      }

      setSrvName("");
      setSrvPrice("");
      loadBarberData();
    } catch (err: any) {
      setSrvError(err.message || "Error creating service.");
    }
  };

  // Edit & Delete Service Handlers
  const [editingService, setEditingService] = useState<any | null>(null);
  const [showEditSrvModal, setShowEditSrvModal] = useState(false);
  const [editSrvName, setEditSrvName] = useState("");
  const [editSrvPrice, setEditSrvPrice] = useState("");

  const openEditSrvModal = (srv: any) => {
    setEditingService(srv);
    setEditSrvName(srv.name || "");
    setEditSrvPrice(srv.price ? String(srv.price) : "");
    setShowEditSrvModal(true);
  };

  const handleUpdateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    try {
      const updates = {
        name: editSrvName,
        price: parseFloat(editSrvPrice),
      };
      if (isSupabaseConfigured && supabase) {
        await supabase
          .from("services")
          .update(updates)
          .eq("id", editingService.id);
      } else {
        offlineDb.update(
          "services",
          editingService.id,
          updates,
          user?.id,
          "SERVICE_UPDATED",
          updates,
        );
      }
      await loadBarberData();
      setShowEditSrvModal(false);
      setEditingService(null);
    } catch (err: any) {
      alert(err.message || "Error updating service.");
    }
  };

  const handleDeleteService = async (
    serviceId: string,
    serviceName: string,
  ) => {
    if (
      !window.confirm(
        `Are you sure you want to delete service "${serviceName}"?`,
      )
    )
      return;
    try {
      if (isSupabaseConfigured && supabase) {
        await supabase.from("services").delete().eq("id", serviceId);
      } else {
        offlineDb.delete("services", serviceId, user?.id, "SERVICE_DELETED", {
          serviceId,
        });
      }
      await loadBarberData();
    } catch (err: any) {
      alert(err.message || "Error deleting service.");
    }
  };

  const mobileNavItems = [
    {
      icon: <Clock className="w-5 h-5" />,
      label: "Waiting Queue",
      onClick: () => setActiveTab("queue"),
      active: activeTab === "queue",
      disabled: isDeactivated,
    },
    {
      icon: <Scissors className="w-5 h-5" />,
      label: "Services Menu",
      onClick: () => setActiveTab("services"),
      active: activeTab === "services",
      disabled: isDeactivated,
    },
    {
      icon: <DollarSign className="w-5 h-5" />,
      label: "Barber Commissions",
      onClick: () => setActiveTab("revenue"),
      active: activeTab === "revenue",
      disabled: isDeactivated,
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      label: "Reports",
      onClick: () => setActiveTab("reports"),
      active: activeTab === "reports",
      disabled: isDeactivated,
    },
    {
      icon: <LifeBuoy className="w-5 h-5 text-emerald-400" />,
      label: "Help & Support Center",
      onClick: () => setShowHelpModal(true),
      variant: 'highlight' as const,
    },
  ];

  if (loading || !user || (user.role !== "owner" && user.role !== "barbershop_staff")) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
          Loading Barber Console...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header bar */}
      <header className="bg-slate-900/80 border-b border-slate-800 px-4 md:px-6 py-3 md:py-4 flex justify-between items-center sticky top-0 z-30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="md:hidden">
            <MobileNav
              title={tenant ? tenant.name : "Barber Console"}
              subtitle={t("barber_queue")}
              items={mobileNavItems}
              headerRight={
                <button
                  onClick={logout}
                  className="glass-btn-danger w-full py-3 text-xs flex items-center justify-center gap-2"
                >
                  <span>{t("logout")}</span>
                </button>
              }
            />
          </div>

          <button
            onClick={() =>
              user?.role === "owner" ? router.push("/owner") : null
            }
            disabled={user?.role !== "owner"}
            className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition disabled:opacity-40"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-sm md:text-base font-extrabold text-white tracking-wider flex items-center gap-1.5">
              <span className="truncate max-w-[130px] sm:max-w-[200px]">
                {tenant ? tenant.name : "Barber Console"}
              </span>
              <span className="text-[9px] bg-slate-800 text-brand-400 px-2 py-0.5 rounded font-mono uppercase font-bold shrink-0">
                QUEUE
              </span>
            </h2>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest hidden sm:block">
              {t("barber_queue")}
            </p>
          </div>
        </div>

        {/* Tab selection */}
        <div className="hidden md:flex bg-slate-800/80 border border-slate-700/80 rounded-xl p-1 shadow-md gap-1">
          <button
            onClick={() => !isDeactivated && setActiveTab("queue")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "queue"
                ? "bg-brand-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Waiting Queue
          </button>
          <button
            onClick={() => !isDeactivated && setActiveTab("services")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "services"
                ? "bg-brand-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Services Menu
          </button>
          <button
            onClick={() => !isDeactivated && setActiveTab("revenue")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "revenue"
                ? "bg-brand-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Barber Commissions
          </button>
          <button
            onClick={() => !isDeactivated && setActiveTab("reports")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "reports"
                ? "bg-brand-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Reports
          </button>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <button
            onClick={() => setShowHelpModal(true)}
            className="hidden sm:flex px-3 py-1.5 bg-brand-500/10 border border-brand-500/30 text-brand-400 hover:bg-brand-600 hover:text-white rounded-lg text-xs font-semibold items-center gap-1.5 transition-all"
          >
            <LifeBuoy className="w-4 h-4 text-emerald-400" />
            <span>Help & Support</span>
          </button>

          <button
            onClick={logout}
            className="hidden md:flex glass-btn-secondary py-2 text-xs items-center gap-1.5"
          >
            <span>{t("logout")}</span>
          </button>
        </div>
      </header>

      {/* Lock Screen */}
      {isDeactivated && (
        <div className="flex-1 bg-slate-950 flex flex-col items-center justify-center p-6 text-center z-45">
          <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500 mb-4 animate-bounce">
            <Scissors className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">
            {t("owner_subscription_expired")}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mb-6 leading-relaxed">
            {t("sub_alert_inactive")} Contact your business owner to submit
            renewal payment reference keys.
          </p>
          {user?.role === "owner" && (
            <button
              onClick={() => router.push("/owner")}
              className="glass-btn text-xs py-2 px-6"
            >
              Go to Subscription Panel
            </button>
          )}
        </div>
      )}

      {/* Main Grid */}
      {!isDeactivated && (
        <main className="flex-1 p-3 md:p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 pb-24 md:pb-6">
          {/* TAB 1: QUEUE WORKSPACE */}
          {activeTab === "queue" && (
            <>
              {/* Left Column: Waiting queue list */}
              <div className="lg:col-span-8 space-y-6">
                <div className="glass-panel p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-widest border-b border-slate-800 pb-2">
                    Active Queue List
                  </h3>

                  {activeQueue.length === 0 ? (
                    <div className="text-center py-16 text-slate-500 text-xs">
                      Queue list is currently empty.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeQueue.map((q) => {
                        const qSrv = services.find(
                          (s) => s.id === q.service_id,
                        );
                        const qBarber = barbersList.find(
                          (b) => b.id === q.barber_id,
                        );
                        return (
                          <div
                            key={q.id}
                            className="p-4 bg-slate-900/60 border border-slate-850 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                          >
                            <div className="flex items-center gap-4">
                              <span className="w-10 h-10 rounded-xl bg-slate-850 flex items-center justify-center font-mono font-black text-brand-400 border border-slate-800">
                                #{q.queue_number}
                              </span>
                              <div>
                                <h4 className="text-xs font-bold text-white">
                                  {q.customer_name}
                                </h4>
                                <p className="text-[10px] text-slate-400 mt-1">
                                  Service:{" "}
                                  <span className="text-slate-200 font-semibold">
                                    {qSrv ? qSrv.name : "Unknown Service"}
                                  </span>{" "}
                                  • Barber:{" "}
                                  <span className="text-slate-200 font-semibold">
                                    {qBarber ? qBarber.name : "Unassigned"}
                                  </span>
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                  q.status === "serving"
                                    ? "bg-brand-500/10 text-brand-400 border border-brand-500/20"
                                    : "bg-slate-500/10 text-slate-400"
                                }`}
                              >
                                {q.status === "serving"
                                  ? "In Service"
                                  : "Waiting"}
                              </span>

                              <div className="flex gap-1.5">
                                {q.status === "waiting" && (
                                  <button
                                    onClick={() => handleStartServe(q.id)}
                                    className="p-1.5 bg-brand-600/10 hover:bg-brand-600 rounded-lg text-brand-400 hover:text-white border border-brand-500/25 transition-all"
                                    title="Start Haircut"
                                  >
                                    <Play className="w-4 h-4" />
                                  </button>
                                )}
                                {q.status === "serving" && (
                                  <button
                                    onClick={() => handleCompleteServe(q)}
                                    className="p-1.5 bg-emerald-600/10 hover:bg-emerald-600 rounded-lg text-emerald-400 hover:text-white border border-emerald-500/25 transition-all"
                                    title="Finalize Session"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                  </button>
                                )}
                                <button
                                  onClick={() => handleCancelQueue(q.id)}
                                  className="p-1.5 bg-red-600/10 hover:bg-red-600 rounded-lg text-red-400 hover:text-white border border-red-500/25 transition-all"
                                  title="Cancel Queue Session"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Queue Adder Form */}
              <div className="lg:col-span-4 space-y-6">
                <div className="glass-panel p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-widest border-b border-slate-800 pb-2">
                    Queue Registration
                  </h3>

                  {queueError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg">
                      {queueError}
                    </div>
                  )}

                  <form onSubmit={handleAddToQueue} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={custName}
                        onChange={(e) => setCustName(e.target.value)}
                        placeholder="e.g. Abdi Omar"
                        className="w-full glass-input text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Assigned Service *
                      </label>
                      <select
                        value={selectedSrvId}
                        onChange={(e) => setSelectedSrvId(e.target.value)}
                        className="w-full glass-input text-xs"
                      >
                        {services.length === 0 ? (
                          <option value="">No services configured.</option>
                        ) : (
                          services.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} - {formatCurrency(parseFloat(s.price))}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Assigned Barber Stylist *
                      </label>
                      <select
                        value={selectedBarberId}
                        onChange={(e) => setSelectedBarberId(e.target.value)}
                        className="w-full glass-input text-xs"
                      >
                        {barbersList.length === 0 ? (
                          <option value="">No staff barbers seeded.</option>
                        ) : (
                          barbersList.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={services.length === 0}
                      className="w-full glass-btn text-xs py-3.5 mt-4"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t("barber_queue_add")}</span>
                    </button>
                  </form>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: SERVICES CONFIG */}
          {activeTab === "services" && (
            <>
              {/* Left Column: List services */}
              <div className="lg:col-span-8 space-y-6">
                <div className="glass-panel p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-widest border-b border-slate-800 pb-2">
                    {t("barber_services")}
                  </h3>
                  <div className="divide-y divide-slate-850">
                    {services.length === 0 ? (
                      <p className="text-slate-500 text-xs py-4 text-center">
                        No services set up.
                      </p>
                    ) : (
                      services.map((s) => (
                        <div
                          key={s.id}
                          className="py-3 flex justify-between items-center text-xs gap-3"
                        >
                          <span className="font-bold text-white text-sm">
                            {s.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-brand-400 font-mono bg-slate-900 border border-slate-850 px-3 py-1.5 rounded-lg">
                              {formatCurrency(parseFloat(s.price))}
                            </span>
                            <button
                              onClick={() => openEditSrvModal(s)}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border border-slate-700 transition-all"
                              title="Edit Service"
                            >
                              <Pencil className="w-3.5 h-3.5 text-brand-400" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteService(s.id, s.name)}
                              className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border border-red-500/20 transition-all"
                              title="Delete Service"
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
              </div>

              {/* Right Column: Add Service form */}
              <div className="lg:col-span-4 space-y-6">
                <div className="glass-panel p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-widest border-b border-slate-800 pb-2">
                    {t("barber_add_service")}
                  </h3>

                  {srvError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg">
                      {srvError}
                    </div>
                  )}

                  <form onSubmit={handleCreateService} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Service Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={srvName}
                        onChange={(e) => setSrvName(e.target.value)}
                        placeholder="e.g. VIP Beard Oil Shave"
                        className="w-full glass-input text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Price ($) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={srvPrice}
                        onChange={(e) => setSrvPrice(e.target.value)}
                        placeholder="0.00"
                        className="w-full glass-input text-xs"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full glass-btn text-xs py-3 mt-4"
                    >
                      Create Service
                    </button>
                  </form>
                </div>
              </div>
            </>
          )}

          {/* TAB 3: BARBER REVENUE SPLIT LEDGER */}
          {activeTab === "revenue" && (
            <div className="lg:col-span-12 glass-panel p-6 space-y-4">
              <h3 className="text-base font-bold text-white mb-2">
                {t("barber_staff_rev")}
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px] font-bold">
                      <th className="py-3 px-2">Barber Stylist</th>
                      <th className="py-3 px-2">Assigned Service</th>
                      <th className="py-3 px-2">Total Service Spent</th>
                      <th className="py-3 px-2">Barber Split Earned (50%)</th>
                      <th className="py-3 px-2">Date stamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {barberRevenue.map((r) => {
                      const rBarber = barbersList.find(
                        (b) => b.id === r.barber_id,
                      );
                      const rSrv = services.find((s) => s.id === r.service_id);
                      return (
                        <tr
                          key={r.id}
                          className="border-b border-slate-800/60 hover:bg-slate-900/30 text-slate-300"
                        >
                          <td className="py-2.5 px-2 font-bold text-white">
                            {rBarber ? rBarber.name : "Unknown Barber"}
                          </td>
                          <td className="py-2.5 px-2">
                            {rSrv ? rSrv.name : "Unknown Service"}
                          </td>
                          <td className="py-2.5 px-2 font-mono">
                            {formatCurrency(parseFloat(r.amount_earned) * 2)}
                          </td>
                          <td className="py-2.5 px-2 font-bold text-emerald-400 font-mono">
                            {formatCurrency(parseFloat(r.amount_earned))}
                          </td>
                          <td className="py-2.5 px-2 text-slate-500 font-mono text-[10px]">
                            {r.date}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: PERFORMANCE REPORTS */}
          {activeTab === "reports" && (
            <div className="lg:col-span-12 space-y-6">
              {/* Stat dashboard */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-panel p-5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                      {isStaffBarber ? "My Total Earnings" : "Today's Revenue"}
                    </span>
                    <h4 className="text-2xl font-black text-white mt-1">
                      {formatCurrency(todayRevenueVal)}
                    </h4>
                  </div>
                  <TrendingUp className="w-8 h-8 text-brand-500" />
                </div>

                <div className="glass-panel p-5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                      Total Completed Haircuts
                    </span>
                    <h4 className="text-2xl font-black text-white mt-1">
                      {
                        filteredQueue.filter((q) => q.status === "completed")
                          .length
                      }
                    </h4>
                  </div>
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </div>

                <div className="glass-panel p-5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                      Stylist Staff count
                    </span>
                    <h4 className="text-2xl font-black text-white mt-1">
                      {filteredBarbersList.length}
                    </h4>
                  </div>
                  <Users className="w-8 h-8 text-indigo-500" />
                </div>
              </div>

              {/* Commission splits breakdown */}
              <div className="glass-panel p-6 space-y-4">
                <h3 className="text-base font-bold text-white mb-2">
                  {isStaffBarber
                    ? "My Performance & Earnings Summary"
                    : t("barber_rev_by_barber")}
                </h3>
                <div className="space-y-3">
                  {filteredBarbersList.map((barber) => {
                    const barberRevenueList = filteredBarberRevenue.filter(
                      (r) => r.barber_id === barber.id,
                    );
                    const barberSpentTotal = barberRevenueList.reduce(
                      (acc, r) => acc + parseFloat(r.amount_earned) * 2,
                      0,
                    );
                    const barberComm = barberRevenueList.reduce(
                      (acc, r) => acc + parseFloat(r.amount_earned),
                      0,
                    );
                    return (
                      <div
                        key={barber.id}
                        className="p-4 bg-slate-900/60 border border-slate-850 rounded-2xl flex justify-between items-center text-xs"
                      >
                        <div>
                          <h4 className="font-bold text-white">
                            {barber.name}
                          </h4>
                          <p className="text-[10px] text-slate-500 mt-1">
                            Completed cuts: {barberRevenueList.length}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-slate-400">
                            Total Charged:{" "}
                            <span className="text-white font-mono font-bold">
                              {formatCurrency(barberSpentTotal)}
                            </span>
                          </p>
                          <p className="text-[10px] text-emerald-400 font-semibold mt-0.5">
                            Commission Earned: {formatCurrency(barberComm)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* EDIT SERVICE MODAL */}
      {showEditSrvModal && editingService && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel max-w-md w-full p-6 space-y-4 relative animate-in fade-in zoom-in duration-150">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-brand-400" />
                Edit Service
              </h3>
              <button
                onClick={() => {
                  setShowEditSrvModal(false);
                  setEditingService(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateService} className="space-y-4 pt-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">
                  Service Name *
                </label>
                <input
                  type="text"
                  required
                  value={editSrvName}
                  onChange={(e) => setEditSrvName(e.target.value)}
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">
                  Price ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editSrvPrice}
                  onChange={(e) => setEditSrvPrice(e.target.value)}
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditSrvModal(false);
                    setEditingService(null);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-btn text-xs py-2 px-5 font-semibold"
                >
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
      {!isDeactivated && (
        <div className="mobile-action-bar" role="navigation" aria-label="Mobile navigation">
          {[
            { tab: 'queue', label: 'Queue', icon: '⏳' },
            { tab: 'services', label: 'Services', icon: '✂️' },
            { tab: 'revenue', label: 'Earnings', icon: '💰' },
            { tab: 'reports', label: 'Reports', icon: '📊' },
          ].map((item) => (
            <button
              key={item.tab}
              onClick={() => setActiveTab(item.tab as any)}
              className={`flex-1 flex flex-col items-center gap-1 py-1 rounded-xl text-[10px] font-bold transition-all ${
                activeTab === item.tab
                  ? 'text-brand-400 bg-brand-500/10'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
