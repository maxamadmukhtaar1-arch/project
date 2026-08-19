"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useRouter } from "next/navigation";
import { offlineDb, isSupabaseConfigured, supabase } from "@/lib/db";
import {
  ShoppingCart,
  Users,
  BookOpen,
  BarChart3,
  Search,
  Plus,
  Trash2,
  Printer,
  DollarSign,
  FileText,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  LifeBuoy,
} from "lucide-react";
import { HelpSupportModal } from "@/components/HelpSupportModal";
import { MobileNav } from "@/components/MobileNav";

export default function ShopManagement() {
  const { user, loading, tenant, logout, getSubscriptionAlert } = useAuth();
  const { t, language, isRtl, formatCurrency } = useLanguage();
  const router = useRouter();

  // Redirect block if unauthorized
  useEffect(() => {
    if (loading) return;
    if (!user || (user.role !== "owner" && user.role !== "shop_staff")) {
      router.replace("/");
    }
  }, [user, loading, router]);

  // Tab State
  const [activeTab, setActiveTab] = useState<
    "pos" | "customers" | "debts" | "reports"
  >("pos");
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Database lists
  const [customers, setCustomers] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [debts, setDebts] = useState<any[]>([]);

  // POS State
  const [cart, setCart] = useState<any[]>([]);
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [searchCustQuery, setSearchCustQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [payMethod, setPayMethod] = useState<
    "cash" | "mobile_money" | "card" | "debt"
  >("cash");
  const [txnRef, setTxnRef] = useState("");

  // Modals / PDF Receipts states
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptData, setReceiptData] = useState<any | null>(null);
  const [showCreateCustModal, setShowCreateCustModal] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [custError, setCustError] = useState("");

  // Debt payment state
  const [payingDebt, setPayingDebt] = useState<any | null>(null);
  const [debtPayAmount, setDebtPayAmount] = useState("");
  const [debtPayMethod, setDebtPayMethod] = useState("mobile_money");
  const [debtPayRef, setDebtPayRef] = useState("");

  // Load lists
  const loadShopData = async () => {
    if (!tenant) return;
    try {
      if (isSupabaseConfigured && supabase) {
        const { data: custData } = await supabase
          .from("customers")
          .select("*")
          .eq("tenant_id", tenant.id);
        const { data: saleData } = await supabase
          .from("sales")
          .select("*")
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: false });
        const { data: debtData } = await supabase
          .from("debts")
          .select("*")
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: false });

        setCustomers(custData || []);
        setSales(saleData || []);
        setDebts(debtData || []);
      } else {
        setCustomers(
          offlineDb.select("customers", (c) => c.tenant_id === tenant.id),
        );
        setSales(
          offlineDb
            .select("sales", (s) => s.tenant_id === tenant.id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at)),
        );
        setDebts(
          offlineDb
            .select("debts", (d) => d.tenant_id === tenant.id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at)),
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadShopData();
  }, [tenant]);

  // Cart operations
  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !itemName ||
      !itemPrice ||
      parseFloat(itemPrice) <= 0 ||
      parseInt(itemQty) <= 0
    )
      return;

    const newItem = {
      id: `cart-${Math.random().toString(36).substr(2, 9)}`,
      name: itemName,
      price: parseFloat(itemPrice),
      qty: parseInt(itemQty),
      total: parseFloat(itemPrice) * parseInt(itemQty),
    };

    setCart([...cart, newItem]);
    setItemName("");
    setItemPrice("");
    setItemQty("1");
  };

  const handleRemoveItem = (id: string) => {
    setCart(cart.filter((item) => item.id !== id));
  };

  const cartTotal = cart.reduce((acc, item) => acc + item.total, 0);

  // Complete checkout transaction
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (payMethod === "debt" && !selectedCustomer) {
      alert(
        "A customer profile must be selected to record transaction as debt.",
      );
      return;
    }

    try {
      const saleId = `sale-${Math.random().toString(36).substr(2, 9)}`;
      const newSale = {
        id: saleId,
        tenant_id: tenant?.id,
        customer_id: selectedCustomer?.id || null,
        items: cart.map((i) => ({
          name: i.name,
          price: i.price,
          qty: i.qty,
          total: i.total,
        })),
        total_amount: cartTotal,
        payment_method: payMethod,
        transaction_ref: txnRef,
        created_by: user?.id,
      };

      if (isSupabaseConfigured && supabase) {
        const { error: saleErr } = await supabase.from("sales").insert(newSale);
        if (saleErr) throw saleErr;

        if (payMethod === "debt" && selectedCustomer) {
          // Create debt ledger and update customer balance
          const { error: debtErr } = await supabase.from("debts").insert({
            tenant_id: tenant?.id,
            customer_id: selectedCustomer.id,
            amount_owed: cartTotal,
            remaining_balance: cartTotal,
            status: "unpaid",
          });
          if (debtErr) throw debtErr;

          const newBal =
            parseFloat(selectedCustomer.debt_balance || 0) + cartTotal;
          await supabase
            .from("customers")
            .update({ debt_balance: newBal })
            .eq("id", selectedCustomer.id);
        }
      } else {
        // Offline database writes
        offlineDb.insert("sales", newSale, user?.id, "POS_SALE_RECORDED", {
          id: saleId,
          total: cartTotal,
        });

        if (payMethod === "debt" && selectedCustomer) {
          const debtId = `debt-${Math.random().toString(36).substr(2, 9)}`;
          offlineDb.insert("debts", {
            id: debtId,
            tenant_id: tenant?.id,
            customer_id: selectedCustomer.id,
            amount_owed: cartTotal,
            remaining_balance: cartTotal,
            payments: [],
            status: "unpaid",
          });

          const newBal = (selectedCustomer.debt_balance || 0) + cartTotal;
          offlineDb.update(
            "customers",
            selectedCustomer.id,
            { debt_balance: newBal },
            user?.id,
            "CUSTOMER_DEBT_BAL_UPDATED",
            { newBal },
          );
        }
      }

      // Prepare data for printable receipt modal
      setReceiptData({
        id: saleId,
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
        items: cart,
        total: cartTotal,
        payMethod,
        txnRef,
        customer: selectedCustomer,
      });

      // Reset cart and query states
      setCart([]);
      setSelectedCustomer(null);
      setTxnRef("");
      setPayMethod("cash");
      setSearchCustQuery("");
      setShowReceiptModal(true);
      loadShopData();
    } catch (e) {
      console.error(e);
      alert("Error finalizing checkout transaction.");
    }
  };

  // Add Customer
  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustError("");

    if (!newCustName || !newCustPhone) {
      setCustError("Please enter name and phone number.");
      return;
    }

    try {
      const newCust = {
        tenant_id: tenant?.id,
        name: newCustName,
        phone: newCustPhone,
        debt_balance: 0.0,
      };

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from("customers").insert(newCust);
        if (error) throw error;
      } else {
        offlineDb.insert(
          "customers",
          newCust,
          user?.id,
          "CUSTOMER_REGISTERED",
          { name: newCustName },
        );
      }

      setNewCustName("");
      setNewCustPhone("");
      setShowCreateCustModal(false);
      loadShopData();
    } catch (err: any) {
      setCustError(err.message || "Error registering customer.");
    }
  };

  // Pay Debt Amount
  const handlePayDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDebt || !debtPayAmount || parseFloat(debtPayAmount) <= 0) return;

    const payVal = parseFloat(debtPayAmount);
    const updatedRem = payingDebt.remaining_balance - payVal;
    const newStatus = updatedRem <= 0 ? "paid" : "partially_paid";
    const newPaymentObj = {
      amount: payVal,
      date: new Date().toISOString(),
      ref: debtPayRef,
      method: debtPayMethod,
    };

    try {
      if (isSupabaseConfigured && supabase) {
        // Fetch current debt details
        const updatedPayments = [...(payingDebt.payments || []), newPaymentObj];
        await supabase
          .from("debts")
          .update({
            remaining_balance: Math.max(0, updatedRem),
            payments: updatedPayments,
            status: newStatus,
          })
          .eq("id", payingDebt.id);

        // Fetch customer profile
        const { data: customerRecord } = await supabase
          .from("customers")
          .select("*")
          .eq("id", payingDebt.customer_id)
          .single();
        if (customerRecord) {
          const newCustBal = Math.max(
            0,
            parseFloat(customerRecord.debt_balance) - payVal,
          );
          await supabase
            .from("customers")
            .update({ debt_balance: newCustBal })
            .eq("id", payingDebt.customer_id);
        }
      } else {
        const currentPayments = payingDebt.payments || [];
        const updatedPayments = [...currentPayments, newPaymentObj];

        offlineDb.update(
          "debts",
          payingDebt.id,
          {
            remaining_balance: Math.max(0, updatedRem),
            payments: updatedPayments,
            status: newStatus,
          },
          user?.id,
          "DEBT_PAYMENT_RECORDED",
          { payVal },
        );

        const custRec = offlineDb.selectById(
          "customers",
          payingDebt.customer_id,
        );
        if (custRec) {
          const newCustBal = Math.max(0, custRec.debt_balance - payVal);
          offlineDb.update("customers", payingDebt.customer_id, {
            debt_balance: newCustBal,
          });
        }
      }

      setPayingDebt(null);
      setDebtPayAmount("");
      setDebtPayRef("");
      loadShopData();
    } catch (e) {
      console.error(e);
      alert("Error updating debt records.");
    }
  };

  // Filter customers for search dropdown
  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchCustQuery.toLowerCase()) ||
      c.phone.includes(searchCustQuery),
  );

  // Expiry check
  const alertInfo = getSubscriptionAlert();
  const isDeactivated = alertInfo?.type === "expired";

  // Export report to CSV simulation
  const exportToCSV = () => {
    const headers =
      "Transaction ID,Date,Items Summary,Total Amount,Payment Method\n";
    const rows = sales
      .map((s) => {
        const itemsStr = s.items
          .map((i: any) => `${i.name} (${i.qty}x)`)
          .join("; ");
        return `"${s.id}","${new Date(s.created_at).toLocaleDateString()}","${itemsStr}","${s.total_amount}","${s.payment_method}"`;
      })
      .join("\n");

    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", `sales-report-${tenant?.name || "shop"}.csv`);
    a.click();
  };

  // Staff Privacy (Requirement 6): Filter sales data so cashiers only see their own sales transactions/reports
  const isShopStaff = user?.role === "shop_staff";
  const filteredSales = isShopStaff
    ? sales.filter((s) => s.created_by === user?.id)
    : sales;

  // Aggregated Sales Data for Reports
  const dailySales = filteredSales
    .filter((s) => {
      const today = new Date().toDateString();
      return new Date(s.created_at).toDateString() === today;
    })
    .reduce((acc, s) => acc + parseFloat(s.total_amount), 0);

  const totalDebtBalance = customers.reduce(
    (acc, c) => acc + parseFloat(c.debt_balance || 0),
    0,
  );
  const totalCollected = debts.reduce((acc, d) => {
    const sum = (d.payments || []).reduce(
      (pAcc: number, pay: any) => pAcc + parseFloat(pay.amount),
      0,
    );
    return acc + sum;
  }, 0);

  const mobileNavItems = [
    {
      icon: <ShoppingCart className="w-5 h-5" />,
      label: "POS Checkout",
      onClick: () => setActiveTab("pos"),
      active: activeTab === "pos",
      disabled: isDeactivated,
    },
    {
      icon: <Users className="w-5 h-5" />,
      label: t("shop_customers"),
      onClick: () => setActiveTab("customers"),
      active: activeTab === "customers",
      disabled: isDeactivated,
    },
    {
      icon: <BookOpen className="w-5 h-5" />,
      label: t("shop_debts"),
      onClick: () => setActiveTab("debts"),
      active: activeTab === "debts",
      disabled: isDeactivated,
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      label: t("shop_reports"),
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

  if (loading || !user || (user.role !== "owner" && user.role !== "shop_staff")) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
          Loading Shop Operations...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header bar */}
      <header className="bg-slate-900/80 border-b border-slate-800 px-4 md:px-6 py-3 md:py-4 flex justify-between items-center sticky top-0 z-30 backdrop-blur-md no-print">
        <div className="flex items-center gap-3">
          <div className="md:hidden">
            <MobileNav
              title={tenant ? tenant.name : "Shop Operations"}
              subtitle={t("shop_pos")}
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
            className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-default"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-sm md:text-base font-extrabold text-white tracking-wider flex items-center gap-1.5">
              <span className="truncate max-w-[130px] sm:max-w-[200px]">
                {tenant ? tenant.name : "Shop Operations"}
              </span>
              <span className="text-[9px] bg-slate-800 text-brand-400 px-2 py-0.5 rounded font-mono uppercase font-bold shrink-0">
                POS
              </span>
            </h2>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest hidden sm:block">
              {t("shop_pos")}
            </p>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="hidden md:flex bg-slate-800/80 border border-slate-700/80 rounded-xl p-1 shadow-md gap-1">
          <button
            onClick={() => !isDeactivated && setActiveTab("pos")}
            disabled={isDeactivated}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              isDeactivated
                ? "opacity-40 cursor-not-allowed"
                : activeTab === "pos"
                  ? "bg-brand-600 text-white"
                  : "text-slate-400 hover:text-white"
            }`}
          >
            POS Checkout
          </button>
          <button
            onClick={() => !isDeactivated && setActiveTab("customers")}
            disabled={isDeactivated}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              isDeactivated
                ? "opacity-40 cursor-not-allowed"
                : activeTab === "customers"
                  ? "bg-brand-600 text-white"
                  : "text-slate-400 hover:text-white"
            }`}
          >
            {t("shop_customers")}
          </button>
          <button
            onClick={() => !isDeactivated && setActiveTab("debts")}
            disabled={isDeactivated}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              isDeactivated
                ? "opacity-40 cursor-not-allowed"
                : activeTab === "debts"
                  ? "bg-brand-600 text-white"
                  : "text-slate-400 hover:text-white"
            }`}
          >
            {t("shop_debts")}
          </button>
          <button
            onClick={() => !isDeactivated && setActiveTab("reports")}
            disabled={isDeactivated}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              isDeactivated
                ? "opacity-40 cursor-not-allowed"
                : activeTab === "reports"
                  ? "bg-brand-600 text-white"
                  : "text-slate-400 hover:text-white"
            }`}
          >
            {t("shop_reports")}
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

      {/* Expiry / Lock Screen */}
      {isDeactivated && (
        <div className="flex-1 bg-slate-950 flex flex-col items-center justify-center p-6 text-center z-45">
          <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500 mb-4 animate-bounce">
            <BookOpen className="w-8 h-8" />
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

      {/* Main content grid */}
      {!isDeactivated && (
        <main className="flex-1 p-3 md:p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 no-print pb-24 md:pb-6">
          {/* TAB 1: POS WORKSPACE */}
          {activeTab === "pos" && (
            <>
              {/* Left Side: Cart Builder */}
              <div className="lg:col-span-8 space-y-6">
                {/* Form to add item to POS */}
                <div className="glass-panel p-6">
                  <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest flex items-center gap-2">
                    <ShoppingCart className="w-4.5 h-4.5 text-brand-500" />
                    Cart Builder
                  </h3>

                  <form
                    onSubmit={handleAddItem}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end"
                  >
                    <div className="md:col-span-6 space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Item Name
                      </label>
                      <input
                        type="text"
                        required
                        value={itemName}
                        onChange={(e) => setItemName(e.target.value)}
                        placeholder="e.g. Rice 10kg Bag"
                        className="w-full glass-input text-xs py-2"
                      />
                    </div>
                    <div className="md:col-span-3 space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Price ($)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={itemPrice}
                        onChange={(e) => setItemPrice(e.target.value)}
                        placeholder="0.00"
                        className="w-full glass-input text-xs py-2"
                      />
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Qty
                      </label>
                      <input
                        type="number"
                        required
                        value={itemQty}
                        onChange={(e) => setItemQty(e.target.value)}
                        placeholder="1"
                        className="w-full glass-input text-xs py-2"
                      />
                    </div>
                    <div className="md:col-span-1">
                      <button
                        type="submit"
                        className="w-full bg-slate-900 border border-slate-700 hover:border-brand-500 hover:text-brand-500 py-2.5 rounded-xl transition flex justify-center text-xs"
                      >
                        Add
                      </button>
                    </div>
                  </form>
                </div>

                {/* Cart list details */}
                <div className="glass-panel p-6 space-y-4">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-2">
                    Line Items
                  </h3>
                  {cart.length === 0 ? (
                    <div className="text-center py-16 text-slate-500 text-xs">
                      Cart is empty. Add products above to begin checkout.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800/60 max-h-[350px] overflow-y-auto pr-1">
                      {cart.map((item) => (
                        <div
                          key={item.id}
                          className="py-3 flex justify-between items-center text-xs"
                        >
                          <div>
                            <h4 className="font-bold text-white">
                              {item.name}
                            </h4>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {item.qty} x {formatCurrency(item.price)}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-bold text-white">
                              {formatCurrency(item.total)}
                            </span>
                            <button
                              onClick={() => handleRemoveItem(item.id)}
                              className="text-red-500 hover:text-red-400 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Side: Customer Search & Checkout Controls */}
              <div className="lg:col-span-4 space-y-6">
                {/* Customer assignment block */}
                <div className="glass-panel p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Assign Customer
                    </h4>
                    <button
                      onClick={() => setShowCreateCustModal(true)}
                      className="text-[10px] font-bold text-brand-400 hover:text-brand-300 flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      Create New
                    </button>
                  </div>

                  {selectedCustomer ? (
                    <div className="p-3 bg-slate-900/60 border border-brand-500/30 rounded-xl flex justify-between items-center text-xs">
                      <div>
                        <h4 className="font-bold text-white">
                          {selectedCustomer.name}
                        </h4>
                        <p className="text-[10px] text-slate-400">
                          {selectedCustomer.phone}
                        </p>
                        {parseFloat(selectedCustomer.debt_balance) > 0 && (
                          <p className="text-[9px] text-red-400 mt-1 font-bold">
                            Current Debt:{" "}
                            {formatCurrency(
                              parseFloat(selectedCustomer.debt_balance),
                            )}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setSelectedCustomer(null);
                          setSearchCustQuery("");
                        }}
                        className="text-[10px] text-slate-500 hover:text-slate-300"
                      >
                        Clear
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 relative">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchCustQuery}
                          onChange={(e) => setSearchCustQuery(e.target.value)}
                          placeholder="Search name or phone..."
                          className="w-full glass-input pl-9 py-2 text-xs"
                        />
                      </div>

                      {searchCustQuery && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-slate-800 rounded-xl shadow-xl z-20 max-h-[160px] overflow-y-auto divide-y divide-slate-850">
                          {filteredCustomers.length === 0 ? (
                            <p className="text-[10px] text-slate-500 p-3 text-center">
                              No customer matches.
                            </p>
                          ) : (
                            filteredCustomers.map((c) => (
                              <button
                                key={c.id}
                                onClick={() => setSelectedCustomer(c)}
                                className="w-full text-left px-3.5 py-2.5 hover:bg-slate-800/80 transition flex flex-col"
                              >
                                <span className="text-xs font-bold text-white">
                                  {c.name}
                                </span>
                                <span className="text-[9px] text-slate-500 mt-0.5">
                                  {c.phone}
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* POS Checkout block */}
                <div className="glass-panel p-6 space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-2">
                    Checkout summary
                  </h4>

                  <div className="flex justify-between items-center text-sm font-black text-white">
                    <span>Total Amount:</span>
                    <span className="font-mono text-lg bg-slate-900/60 px-3 py-1 rounded border border-slate-850">
                      {formatCurrency(cartTotal)}
                    </span>
                  </div>

                  <div className="space-y-3 border-t border-slate-800/80 pt-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">
                        Payment Method
                      </label>
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value as any)}
                        className="w-full glass-input text-xs py-2"
                      >
                        <option value="cash">Cash Checkout</option>
                        <option value="mobile_money">
                          Mobile Money (EVC / Zaad)
                        </option>
                        <option value="card">Card Checkout</option>
                        <option value="debt">Add to Debt Balance</option>
                      </select>
                    </div>

                    {payMethod !== "debt" && payMethod !== "cash" && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">
                          Transaction Ref No.
                        </label>
                        <input
                          type="text"
                          value={txnRef}
                          onChange={(e) => setTxnRef(e.target.value)}
                          placeholder="e.g. EVC-9908"
                          className="w-full glass-input text-xs py-2 font-mono"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleCheckout}
                    disabled={cart.length === 0}
                    className="w-full glass-btn text-xs py-3 mt-4"
                  >
                    <span>Finalize Sale & Receipt</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: CUSTOMERS */}
          {activeTab === "customers" && (
            <div className="lg:col-span-12 glass-panel p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-white">
                  {t("shop_customers")}
                </h3>
                <button
                  onClick={() => setShowCreateCustModal(true)}
                  className="glass-btn text-xs py-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t("shop_create_customer")}</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px] font-bold">
                      <th className="py-3 px-2">Customer Name</th>
                      <th className="py-3 px-2">Mobile Phone</th>
                      <th className="py-3 px-2">Outstanding Debt Balance</th>
                      <th className="py-3 px-2">Created Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr
                        key={c.id}
                        className="border-b border-slate-800/60 hover:bg-slate-900/30 text-slate-300"
                      >
                        <td className="py-2.5 px-2 font-bold text-white">
                          {c.name}
                        </td>
                        <td className="py-2.5 px-2 font-mono">{c.phone}</td>
                        <td
                          className={`py-2.5 px-2 font-bold ${parseFloat(c.debt_balance) > 0 ? "text-red-400" : "text-slate-400"}`}
                        >
                          {formatCurrency(parseFloat(c.debt_balance))}
                        </td>
                        <td className="py-2.5 px-2 text-slate-500 font-mono text-[10px]">
                          {new Date(c.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: DEBT LEDGER */}
          {activeTab === "debts" && (
            <div className="lg:col-span-12 glass-panel p-6 space-y-4">
              <h3 className="text-base font-bold text-white mb-2">
                {t("shop_debts")}
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px] font-bold">
                      <th className="py-3 px-2">Customer Details</th>
                      <th className="py-3 px-2">Original Debt</th>
                      <th className="py-3 px-2">Remaining Owed</th>
                      <th className="py-3 px-2">Record Date</th>
                      <th className="py-3 px-2">{t("status")}</th>
                      <th className="py-3 px-2 text-right">Payment Options</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debts.map((d) => {
                      const dCust = customers.find(
                        (c) => c.id === d.customer_id,
                      );
                      return (
                        <tr
                          key={d.id}
                          className="border-b border-slate-800/60 hover:bg-slate-900/30 text-slate-300"
                        >
                          <td className="py-3 px-2">
                            <span className="font-bold text-white block">
                              {dCust ? dCust.name : "Unknown Customer"}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {dCust ? dCust.phone : ""}
                            </span>
                          </td>
                          <td className="py-3 px-2 font-mono">
                            {formatCurrency(parseFloat(d.amount_owed))}
                          </td>
                          <td className="py-3 px-2 font-bold font-mono text-red-400">
                            {formatCurrency(parseFloat(d.remaining_balance))}
                          </td>
                          <td className="py-3 px-2 text-slate-500 text-[10px] font-mono">
                            {new Date(d.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                d.status === "unpaid"
                                  ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                  : d.status === "partially_paid"
                                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                    : "bg-brand-500/10 text-brand-400 border border-brand-500/20"
                              }`}
                            >
                              {d.status}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right">
                            {parseFloat(d.remaining_balance) > 0 && (
                              <button
                                onClick={() => setPayingDebt(d)}
                                className="glass-btn-secondary text-[10px] py-1 px-3"
                              >
                                Record Payment
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: SALES REPORTS */}
          {activeTab === "reports" && (
            <div className="lg:col-span-12 space-y-6">
              {/* Stat Blocks */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="glass-panel p-5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Today's Sales Revenue
                  </span>
                  <h4 className="text-xl font-black text-white mt-1">
                    {formatCurrency(dailySales)}
                  </h4>
                </div>
                <div className="glass-panel p-5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Total Customer Base
                  </span>
                  <h4 className="text-xl font-black text-white mt-1">
                    {customers.length}
                  </h4>
                </div>
                <div className="glass-panel p-5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Outstanding Debt Ledger
                  </span>
                  <h4 className="text-xl font-black text-red-400 mt-1">
                    {formatCurrency(totalDebtBalance)}
                  </h4>
                </div>
                <div className="glass-panel p-5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Total Payments Collected
                  </span>
                  <h4 className="text-xl font-black text-emerald-400 mt-1">
                    {formatCurrency(totalCollected)}
                  </h4>
                </div>
              </div>

              {/* Reports table actions */}
              <div className="glass-panel p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Platform Transaction Audit
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Audit sheet listing sales checkout receipts.
                    </p>
                  </div>
                  <button
                    onClick={exportToCSV}
                    className="glass-btn-secondary text-xs py-2 flex items-center gap-1.5"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Export Sheet (CSV)</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[10px] font-bold">
                        <th className="py-3 px-2">Transaction ID</th>
                        <th className="py-3 px-2">Items Summary</th>
                        <th className="py-3 px-2">Payment Method</th>
                        <th className="py-3 px-2">Total Amount</th>
                        <th className="py-3 px-2">Date Stamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map((s) => (
                        <tr
                          key={s.id}
                          className="border-b border-slate-800/60 hover:bg-slate-900/30 text-slate-300"
                        >
                          <td className="py-2.5 px-2 font-mono text-[10px] text-slate-500 max-w-[120px] truncate">
                            {s.id}
                          </td>
                          <td className="py-2.5 px-2 text-slate-200">
                            {s.items.map((i: any, ix: number) => (
                              <span
                                key={ix}
                                className="inline-block bg-slate-900 border border-slate-850 px-2 py-0.5 rounded text-[10px] mr-1 mt-1 font-medium"
                              >
                                {i.name} ({i.qty}x)
                              </span>
                            ))}
                          </td>
                          <td className="py-2.5 px-2">
                            <span className="bg-slate-900 border border-slate-850 px-2.5 py-1 rounded text-[10px] font-bold text-brand-400">
                              {s.payment_method}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 font-bold text-white font-mono">
                            {formatCurrency(parseFloat(s.total_amount))}
                          </td>
                          <td className="py-2.5 px-2 text-slate-500 font-mono text-[10px]">
                            {new Date(s.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* CREATE CUSTOMER MODAL */}
      {showCreateCustModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-8 max-w-sm w-full">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-brand-500" />
              {t("shop_create_customer")}
            </h3>

            {custError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg">
                {custError}
              </div>
            )}

            <form onSubmit={handleCreateCustomer} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  Customer Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="e.g. Farah Mohamed"
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="e.g. 061XXXXXXX"
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="flex gap-4 border-t border-slate-800/80 pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreateCustModal(false)}
                  className="glass-btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="glass-btn text-xs">
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD DEBT PAYMENT MODAL */}
      {payingDebt && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-8 max-w-sm w-full">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-brand-500" />
              {t("shop_pay_debt")}
            </h3>

            <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl mb-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Outstanding:</span>
                <span className="font-bold text-red-400">
                  {formatCurrency(payingDebt.remaining_balance)}
                </span>
              </div>
            </div>

            <form onSubmit={handlePayDebt} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  Payment Amount ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  max={payingDebt.remaining_balance}
                  value={debtPayAmount}
                  onChange={(e) => setDebtPayAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  {t("owner_payment_method")}
                </label>
                <select
                  value={debtPayMethod}
                  onChange={(e) => setDebtPayMethod(e.target.value)}
                  className="w-full glass-input text-xs"
                >
                  <option value="mobile_money">
                    Mobile Money (EVC / Zaad)
                  </option>
                  <option value="cash">Cash Checkout</option>
                  <option value="card">Card Payment</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300 font-semibold">
                  Transaction Reference No.
                </label>
                <input
                  type="text"
                  value={debtPayRef}
                  onChange={(e) => setDebtPayRef(e.target.value)}
                  placeholder="e.g. REF-7788"
                  className="w-full glass-input text-xs font-mono"
                />
              </div>

              <div className="flex gap-4 border-t border-slate-800/80 pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setPayingDebt(null)}
                  className="glass-btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="glass-btn text-xs">
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE PDF RECEIPT MODAL */}
      {showReceiptModal && receiptData && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 z-50 no-print">
          <div className="bg-white text-slate-900 p-8 max-w-md w-full rounded-2xl shadow-2xl relative">
            {/* Action buttons */}
            <div className="flex justify-between items-center gap-4 mb-6 border-b border-slate-200 pb-4">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                Receipt Generated
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1 transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
                <button
                  onClick={() => setShowReceiptModal(false)}
                  className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold transition"
                >
                  Done
                </button>
              </div>
            </div>

            {/* Printable Frame starts */}
            <div className="font-sans text-xs space-y-4" id="printable-receipt">
              <div className="text-center space-y-1">
                <h2 className="text-lg font-black tracking-wider uppercase">
                  {tenant?.name}
                </h2>
                <p className="text-[10px] text-slate-500">{tenant?.address}</p>
                <p className="text-[10px] text-slate-500">
                  Phone: {tenant?.phone}
                </p>
              </div>

              <div className="border-t border-b border-dashed border-slate-300 py-2.5 text-[10px] space-y-1 text-slate-600">
                <div className="flex justify-between">
                  <span>Invoice: {receiptData.id}</span>
                  <span>Date: {receiptData.date}</span>
                </div>
                <div className="flex justify-between">
                  <span>
                    Customer:{" "}
                    {receiptData.customer
                      ? receiptData.customer.name
                      : "Walk-In"}
                  </span>
                  <span>Time: {receiptData.time}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cashier ID: {user?.name}</span>
                  <span>Payment: {receiptData.payMethod.toUpperCase()}</span>
                </div>
              </div>

              {/* Items checkout list */}
              <div className="space-y-2">
                <div className="flex justify-between font-bold border-b border-slate-200 pb-1 text-[10px]">
                  <span>Item Description</span>
                  <span>Total</span>
                </div>
                <div className="space-y-1.5">
                  {receiptData.items.map((it: any) => (
                    <div
                      key={it.id}
                      className="flex justify-between text-[11px]"
                    >
                      <div>
                        <span>{it.name}</span>
                        <span className="text-[9px] text-slate-500 block">
                          {it.qty} x ${it.price.toFixed(2)}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-slate-800">
                        ${it.total.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 flex justify-between items-center text-sm font-black text-slate-900">
                <span>Grand Total:</span>
                <span className="font-mono text-base">
                  ${receiptData.total.toFixed(2)}
                </span>
              </div>

              <div className="border-t border-dashed border-slate-300 pt-4 text-center text-[10px] text-slate-500 italic">
                {tenant?.settings?.receipt_note ||
                  "Thank you for your business!"}
              </div>
            </div>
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
        <div className="mobile-action-bar no-print" role="navigation" aria-label="Mobile navigation">
          {[
            { tab: 'pos', label: 'POS', icon: '🛒' },
            { tab: 'customers', label: 'Customers', icon: '👥' },
            { tab: 'debts', label: 'Debts', icon: '📋' },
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
