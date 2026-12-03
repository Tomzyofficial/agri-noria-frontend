"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import {
   Truck,
   Package,
   CheckCircle2,
   Clock,
   ArrowRight,
   ShieldCheck,
   ShieldAlert,
   Wallet,
   BarChart3,
   RefreshCw,
   Store,
   Sparkles,
   Coins,
   Lock,
   FileText,
   Check,
   Eye,
   Layers,
} from "lucide-react";
import { FaTruckLoading, FaWallet, FaChartLine } from "react-icons/fa";
import { toast } from "react-toastify";

const ALL_INPUT_CATEGORIES = [
   { id: "Mechanical", label: "Mechanical & Machinery" },
   { id: "Seeds", label: "Certified Hybrid Seeds" },
   { id: "Fertilizer", label: "Fertilizers & Soil Nutrients" },
   { id: "Irrigations", label: "Irrigation & Water Systems" },
   { id: "Pesticides", label: "Pesticides & Crop Protection" },
   { id: "Herbicides", label: "Herbicides & Post-Harvest Gear" },
];

export default function DistributorDashboard() {
   const [inputs, setInputs] = useState([]);
   const [loading, setLoading] = useState(true);
   const [isApproved, setIsApproved] = useState(false);
   const [walletData, setWalletData] = useState(null);
   const [statsData, setStatsData] = useState(null);
   const [catalog, setCatalog] = useState({
      business_name: "",
      supplied_materials: [],
      brand_partners: "",
      product_categories: "",
      coverage_states: "",
      storage_capacity_mt: "",
      dispatch_lead_time: "",
      custom_inventory: [],
   });
   const [newItemName, setNewItemName] = useState("");
   const [newItemCategory, setNewItemCategory] = useState("Seeds");
   const [newItemUnit, setNewItemUnit] = useState("50kg Bag");
   const [newItemPrice, setNewItemPrice] = useState("");
   const [newItemStock, setNewItemStock] = useState("");
   const [savingCatalog, setSavingCatalog] = useState(false);

   useEffect(() => {
      fetchInputs();
      fetchWallet();
      fetchStats();
      fetchCatalog();
      fetchSession();
   }, []);

   const fetchCatalog = async () => {
      try {
         const res = await fetch("/api/proxy/pipeline/distributor/catalog");
         if (res.ok) {
            const json = await res.json();
            if (json.success && json.data) {
               setCatalog(json.data);
            }
         }
      } catch (err) {
         console.warn("Failed to load onboarding input catalog:", err);
      }
   };

   const saveCatalog = async (nextCatalog) => {
      setSavingCatalog(true);
      try {
         const res = await fetch("/api/proxy/pipeline/distributor/catalog", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(nextCatalog),
         });
         const json = await res.json();
         if (res.ok && json.success) {
            toast.success("Input catalog saved and synced with Finance dispatch matching!");
         } else {
            toast.error(json.error || "Failed to save catalog");
         }
      } catch {
         toast.error("Network error saving catalog");
      } finally {
         setSavingCatalog(false);
      }
   };

   const handleToggleMaterial = (catId) => {
      const current = Array.isArray(catalog.supplied_materials) ? catalog.supplied_materials : [];
      const updated = current.includes(catId)
         ? current.filter((m) => m !== catId)
         : [...current, catId];
      const next = { ...catalog, supplied_materials: updated };
      setCatalog(next);
      saveCatalog(next);
   };

   const handleAddInventoryItem = (e) => {
      e.preventDefault();
      if (!newItemName.trim()) {
         toast.error("Enter product name");
         return;
      }
      const item = {
         id: `item-${Date.now()}`,
         name: newItemName.trim(),
         category: newItemCategory,
         unit: newItemUnit.trim() || "Unit",
         price: Number(newItemPrice) || 0,
         stock: Number(newItemStock) || 0,
      };
      const next = {
         ...catalog,
         supplied_materials: Array.from(new Set([...(catalog.supplied_materials || []), newItemCategory])),
         custom_inventory: [...(catalog.custom_inventory || []), item],
      };
      setCatalog(next);
      setNewItemName("");
      setNewItemPrice("");
      setNewItemStock("");
      saveCatalog(next);
   };

   const handleRemoveInventoryItem = (id) => {
      const next = {
         ...catalog,
         custom_inventory: (catalog.custom_inventory || []).filter((i) => i.id !== id),
      };
      setCatalog(next);
      saveCatalog(next);
   };

   const fetchSession = async (showToast = false) => {
      try {
         const res = await fetch("/api/auth/session");
         if (res.ok) {
            const data = await res.json();
            const approved =
               data?.approval_status === "approved" ||
               data?.is_verified === true ||
               data?.onboarding_status === "verified";
            setIsApproved(approved);
            if (showToast) {
               if (approved) {
                  toast.success("Dealership accredited and verified!");
               } else {
                  toast.info("Dealership is still awaiting SuperAdmin accreditation.");
               }
            }
         }
      } catch (e) {
         console.warn("Failed to fetch session:", e);
      }
   };

   const fetchInputs = async () => {
      try {
         const res = await fetch("/api/proxy/pipeline/inputs/distributor");
         if (res.ok) {
            const data = await res.json();
            setInputs(data.data || []);
         }
      } catch (err) {
         console.warn("Failed to load assigned deliveries");
      } finally {
         setLoading(false);
      }
   };

   const fetchWallet = async () => {
      try {
         const res = await fetch("/api/proxy/pipeline/wallet?type=distributor");
         if (res.ok) {
            const data = await res.json();
            setWalletData(data.data || null);
         }
      } catch (err) {
         console.warn("Failed to load wallet data");
      }
   };

   const fetchStats = async () => {
      try {
         const res = await fetch("/api/proxy/pipeline/stats/distributor");
         if (res.ok) {
            const data = await res.json();
            setStatsData(data.data || null);
         }
      } catch (err) {
         console.warn("Failed to load stats data");
      }
   };

   // Stats calculations
   const totalDeliveries = inputs.length;
   const pendingDeliveries = inputs.filter((i) => !i.dispatched && !i.delivered).length;
   const activeDispatches = inputs.filter((i) => i.dispatched && !i.delivered).length;
   const completedDeliveries = inputs.filter((i) => i.delivered).length;
   const totalValueHandled = inputs.reduce((acc, curr) => acc + (Number(curr.approved_amount) || 0), 0);

   return (
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
         {/* Top Header */}
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
            <div>
               <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-200/50 dark:border-amber-800/40">
                     Ecosystem Agro-Distribution
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                     Overview & Analytics
                  </span>
               </div>
               <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  Partner <span className="text-amber-500">Distribution Portal</span>
               </h1>
               <p className="text-slate-500 dark:text-slate-400 mt-1 text-xs sm:text-sm font-medium">
                  Operational liquidity, active logistics manifests, and certified catalog inventory overview.
               </p>
            </div>

            <div className="flex items-center gap-3">
               <Button
                  variant="outline"
                  onClick={() => {
                     fetchInputs();
                     fetchWallet();
                     fetchStats();
                     fetchSession();
                  }}
                  className="rounded-2xl px-4 py-2.5 text-xs font-bold gap-2 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shadow-xs"
               >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                  Refresh Metrics
               </Button>
               <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-black flex items-center gap-2 shadow-xs">
                  <span className="relative flex h-2 w-2">
                     <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                     <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Fleet Active
               </div>
            </div>
         </div>

         {/* WRAPPER FOR STATS & BLUR OVERLAY */}
         <div className="relative">
            {/* PENDING APPROVAL BLUR CARD (When !isApproved) */}
            {!isApproved && (
               <div className="absolute inset-0 z-20 backdrop-blur-md bg-white/75 dark:bg-slate-950/80 rounded-3xl flex items-center justify-center p-4">
                  <div className="max-w-xl w-full p-6 sm:p-8 rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border-2 border-amber-500/40 shadow-2xl shadow-amber-500/10 text-center animate-fade-in">
                     <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-4 shadow-inner">
                        <Clock className="w-8 h-8 animate-pulse" />
                     </div>

                     <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 mb-3">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                        Accreditation Under SuperAdmin Review
                     </span>

                     <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                        Distributor Dashboard Locked
                     </h3>

                     <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                        Welcome to Agri-Noria Supply! Your enterprise details, storage facility, and product catalog have been registered and are currently pending review by Platform Administration.
                     </p>

                     <div className="my-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-left space-y-2.5 text-xs">
                        <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300 font-bold">
                           <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                           <span>Input material allocations & delivery manifests are locked</span>
                        </div>
                        <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300 font-bold">
                           <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                           <span>Order dispatch & 2-way handover confirmations disabled</span>
                        </div>
                        <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300 font-bold">
                           <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                           <span>Escrow payout release restricted to accredited distributors</span>
                        </div>
                     </div>

                     <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <Link
                           href="/ecosystem/distributor/onboarding?view=dossier"
                           className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-600/25 transition cursor-pointer"
                        >
                           <FileText className="w-4 h-4" />
                           <span>View Submitted Dossier</span>
                           <ArrowRight className="w-3.5 h-3.5" />
                        </Link>

                        <Button
                           variant="outline"
                           onClick={() => fetchSession(true)}
                           className="w-full sm:w-auto px-5 py-2.5 rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                        >
                           <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                           <span>Check Approval Status</span>
                        </Button>
                     </div>
                  </div>
               </div>
            )}

            {/* DASHBOARD STATS CONTENT (Blurred if unapproved) */}
            <div className={`space-y-6 ${!isApproved ? "filter blur-sm select-none pointer-events-none transition-all duration-300 opacity-60" : ""}`}>
               {/* 5 Top Stats Cards */}
               <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                  <div className="p-4 rounded-2xl border border-blue-500/25 bg-blue-500/5 bg-white dark:bg-slate-900/90 shadow-xs">
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                           Awaiting Dispatch
                        </span>
                        <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600">
                           <Package className="w-4 h-4" />
                        </div>
                     </div>
                     <p className="text-2xl font-black text-slate-900 dark:text-white">{pendingDeliveries}</p>
                     <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                        Preparing at warehouse
                     </p>
                  </div>

                  <div className="p-4 rounded-2xl border border-amber-500/25 bg-amber-500/5 bg-white dark:bg-slate-900/90 shadow-xs">
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                           Active In-Transit
                        </span>
                        <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600">
                           <Truck className="w-4 h-4" />
                        </div>
                     </div>
                     <p className="text-2xl font-black text-slate-900 dark:text-white">{activeDispatches}</p>
                     <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                        En route to cluster
                     </p>
                  </div>

                  <div className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 bg-white dark:bg-slate-900/90 shadow-xs">
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                           Completed
                        </span>
                        <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600">
                           <CheckCircle2 className="w-4 h-4" />
                        </div>
                     </div>
                     <p className="text-2xl font-black text-slate-900 dark:text-white">{completedDeliveries}</p>
                     <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        Farm gate verified
                     </p>
                  </div>

                  <div className="p-4 rounded-2xl border border-purple-500/25 bg-purple-500/5 bg-white dark:bg-slate-900/90 shadow-xs">
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                           Total Value
                        </span>
                        <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600">
                           <Coins className="w-4 h-4" />
                        </div>
                     </div>
                     <p className="text-xl font-black text-slate-900 dark:text-white">
                        ₦{(totalValueHandled / 1000000).toFixed(1)}M
                     </p>
                     <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 mt-0.5">
                        Cumulative orders
                     </p>
                  </div>

                  <div className="p-4 rounded-2xl border border-teal-500/25 bg-teal-500/5 bg-white dark:bg-slate-900/90 shadow-xs">
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                           Supplied Categories
                        </span>
                        <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-600">
                           <Store className="w-4 h-4" />
                        </div>
                     </div>
                     <p className="text-2xl font-black text-slate-900 dark:text-white">
                        {(catalog.supplied_materials || []).length}
                     </p>
                     <p className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                        {(catalog.custom_inventory || []).length} listed SKUs
                     </p>
                  </div>
               </div>

               {/* Quick Action Navigation Strip to New Orders Menu */}
               <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 border border-amber-500/25 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                     <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-xl bg-amber-500 text-white shadow-xs">
                           <Truck className="w-4 h-4" />
                        </span>
                        <h3 className="font-black text-base text-slate-900 dark:text-white">
                           Assigned Delivery Manifests & Order Actions
                        </h3>
                     </div>
                     <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl font-medium">
                        View input orders assigned to your hub by Finance, generate waybills, dispatch transport to clusters, and perform 2-way receipt verifications.
                     </p>
                  </div>
                  <Link
                     href="/ecosystem/distributor/orders"
                     className="px-5 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-amber-600/25 transition cursor-pointer shrink-0"
                  >
                     <span>Go to Deliveries & Orders</span>
                     <ArrowRight className="w-4 h-4" />
                  </Link>
               </div>

               {/* 3 Detail Cards (Operational Performance, Stock Distribution, Escrow Treasury) */}
               <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Card 1: Logistics Performance */}
                  <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
                     <div className="flex items-center justify-between">
                        <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                           <FaTruckLoading className="w-4 h-4 text-amber-500" />
                           Logistics Performance
                        </h4>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                           Live
                        </span>
                     </div>
                     <div className="space-y-3">
                        <div>
                           <div className="flex justify-between text-xs mb-1 font-bold">
                              <span className="text-slate-500">Fulfillment Completion</span>
                              <span className="text-emerald-600">
                                 {totalDeliveries > 0 ? Math.round((completedDeliveries / totalDeliveries) * 100) : 0}%
                              </span>
                           </div>
                           <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                 className="h-full bg-emerald-500 rounded-full"
                                 style={{
                                    width: `${totalDeliveries > 0 ? (completedDeliveries / totalDeliveries) * 100 : 0}%`,
                                 }}
                              />
                           </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-center">
                           <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                              <p className="text-[10px] text-slate-400 font-bold uppercase">In Transit</p>
                              <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">{activeDispatches}</p>
                           </div>
                           <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                              <p className="text-[10px] text-slate-400 font-bold uppercase">Pending Prep</p>
                              <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">{pendingDeliveries}</p>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Card 2: Onboarding Supplied Categories Breakdown */}
                  <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
                     <div className="flex items-center justify-between">
                        <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                           <Store className="w-4 h-4 text-teal-500" />
                           Stocked Categories (Onboarding)
                        </h4>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400">
                           {(catalog.supplied_materials || []).length} Active
                        </span>
                     </div>
                     <div className="space-y-2">
                        {ALL_INPUT_CATEGORIES.map((cat) => {
                           const isActive = (catalog.supplied_materials || []).some((m) => m.toLowerCase() === cat.id.toLowerCase());
                           const customCount = (catalog.custom_inventory || []).filter((i) => i.category === cat.id).length;
                           return (
                              <div key={cat.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                                 <span className="font-semibold text-slate-600 dark:text-slate-400">{cat.id}</span>
                                 <span className={`font-black px-2 py-0.5 rounded-md text-[11px] ${isActive ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-slate-100 text-slate-400 dark:bg-slate-800"}`}>
                                    {isActive ? (customCount > 0 ? `Stocked (${customCount} SKU)` : "Stocked ✓") : "Not Listed"}
                                 </span>
                              </div>
                           );
                        })}
                     </div>
                  </div>

                  {/* Card 3: Escrow & Wallet Glance */}
                  <div className="p-5 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
                     <div className="flex items-center justify-between">
                        <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                           <FaWallet className="w-4 h-4 text-purple-500" />
                           Escrow & Wallet
                        </h4>
                        <Link
                           href="/ecosystem/distributor/wallet"
                           className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
                        >
                           <span>Wallet</span>
                           <ArrowRight className="w-3 h-3" />
                        </Link>
                     </div>
                     <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 text-white space-y-2">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                           Guaranteed in Escrow
                        </p>
                        <p className="text-2xl font-black text-amber-400">
                           ₦{totalValueHandled.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-slate-400">
                           Released to payout balance upon 2-way verified destination receipt.
                        </p>
                     </div>
                  </div>
               </div>

               {/* My Listed Inputs & Products (Synced from Onboarding & Matched by Finance) */}
               <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                     <div>
                        <h3 className="font-black text-base text-slate-900 dark:text-white flex items-center gap-2">
                           <Layers className="w-4 h-4 text-amber-500" />
                           My Listed Inputs &amp; Inventory (From Onboarding)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                           These are the input categories you selected during onboarding. Finance automatically matches your listed categories when assigning cluster &amp; farmer input orders.
                        </p>
                     </div>
                     <span className="text-[11px] font-bold text-slate-500">
                        {savingCatalog ? "Saving..." : `Coverage: ${catalog.coverage_states || "Not set"}`}
                     </span>
                  </div>

                  {/* Category Checkboxes */}
                  <div>
                     <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                        Toggle Input Categories You Sell:
                     </p>
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {ALL_INPUT_CATEGORIES.map((cat) => {
                           const checked = (catalog.supplied_materials || []).some((m) => m.toLowerCase() === cat.id.toLowerCase());
                           return (
                              <button
                                 key={cat.id}
                                 type="button"
                                 onClick={() => handleToggleMaterial(cat.id)}
                                 disabled={savingCatalog}
                                 className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                                    checked
                                       ? "bg-amber-50 dark:bg-amber-950/30 border-amber-400 text-amber-900 dark:text-amber-200"
                                       : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                                 }`}
                              >
                                 <div>
                                    <p className="text-xs font-black">{cat.id}</p>
                                    <p className="text-[11px] opacity-80">{cat.label}</p>
                                 </div>
                                 <span className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-black ${checked ? "bg-amber-500 text-white" : "bg-slate-200 dark:bg-slate-800"}`}>
                                    {checked ? <Check className="w-3.5 h-3.5" /> : ""}
                                 </span>
                              </button>
                           );
                        })}
                     </div>
                  </div>

                  {/* Onboarding Metadata Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                     <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Brand Partners</p>
                        <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{catalog.brand_partners || "Not specified"}</p>
                     </div>
                     <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Warehouse Capacity</p>
                        <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{catalog.storage_capacity_mt ? `${catalog.storage_capacity_mt} MT` : "Not specified"}</p>
                     </div>
                     <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Dispatch Lead Time</p>
                        <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{catalog.dispatch_lead_time || "Not specified"}</p>
                     </div>
                  </div>

                  {/* Specific Stocked Products List + Add Item Form */}
                  <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                     <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Specific Stocked Products ({(catalog.custom_inventory || []).length})
                     </p>
                     {(catalog.custom_inventory || []).length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                           {catalog.custom_inventory.map((item) => (
                              <div key={item.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2 text-xs">
                                 <div>
                                    <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-black uppercase">{item.category}</span>
                                    <p className="font-bold text-slate-900 dark:text-white mt-1">{item.name}</p>
                                    <p className="text-[11px] text-slate-500">
                                       ₦{Number(item.price || 0).toLocaleString()} / {item.unit} • Stock: {item.stock || 0}
                                    </p>
                                 </div>
                                 <button
                                    type="button"
                                    onClick={() => handleRemoveInventoryItem(item.id)}
                                    className="text-[11px] font-bold text-red-500 hover:underline cursor-pointer"
                                 >
                                    Remove
                                 </button>
                              </div>
                           ))}
                        </div>
                     )}

                     <form onSubmit={handleAddInventoryItem} className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2">
                        <input
                           type="text"
                           placeholder="Product / Seed name..."
                           value={newItemName}
                           onChange={(e) => setNewItemName(e.target.value)}
                           className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                        />
                        <select
                           value={newItemCategory}
                           onChange={(e) => setNewItemCategory(e.target.value)}
                           className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                        >
                           {ALL_INPUT_CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id}>{c.id}</option>
                           ))}
                        </select>
                        <input
                           type="number"
                           placeholder="Price (₦)"
                           value={newItemPrice}
                           onChange={(e) => setNewItemPrice(e.target.value)}
                           className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                        />
                        <button
                           type="submit"
                           disabled={savingCatalog}
                           className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                        >
                           + Add Product
                        </button>
                     </form>
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
}
