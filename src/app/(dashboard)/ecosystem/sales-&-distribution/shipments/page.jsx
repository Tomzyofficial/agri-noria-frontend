"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import {
  Truck,
  UserCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  RefreshCw,
  Phone,
  Mail,
  MessageSquare,
  MapPin,
  ShieldAlert,
  ArrowLeft,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import DeliveryTraceModal from "@/components/sales/DeliveryTraceModal";

function formatWhatsAppUrl(phone, text) {
  if (!phone) return null;
  let clean = String(phone).replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) clean = "234" + clean.slice(1);
  return `https://wa.me/${clean}?text=${encodeURIComponent(text || "")}`;
}

function getTracingBadge(order) {
  const ts = order?.tracing_status;
  const count = Number(order?.query_count || 0);
  if (ts === "escalated") {
    return {
      label: `Escalated${count > 0 ? ` • ${count}` : ""}`,
      className: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    };
  }
  if (ts === "tracing_active") {
    return {
      label: `Tracing Active${count > 0 ? ` • ${count} Query` : ""}${count > 1 ? "s" : ""}`.replace("Querys", "Queries"),
      className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    };
  }
  if (ts === "resolved") {
    return {
      label: "Trace Resolved",
      className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    };
  }
  return null;
}

export default function ShipmentsTracingPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterTab, setFilterTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [traceModalState, setTraceModalState] = useState({ order: null, initialTarget: "auto" });

  const fetchShipments = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await fetch("/api/proxy/pipeline/buyer-orders/all", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.success) {
        const activeShipmentStatuses = [
          "assigned",
          "in_transit",
          "awaiting_buyer_confirmation",
          "awaiting_logistics_confirmation",
          "delivered",
          "completed",
        ];
        const relevant = (data.data || []).filter(
          (o) =>
            Boolean(o.distributor_id) ||
            Boolean(o.logistics_ticket_id) ||
            activeShipmentStatuses.includes(String(o.status || "").toLowerCase())
        );
        setOrders(relevant);
      }
    } catch (error) {
      console.error("Failed to load shipment confirmation status:", error);
      toast.error("Failed to load delivery confirmation tracker");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchShipments();
  }, []);

  const metrics = useMemo(() => {
    const inTransitOrAssigned = orders.filter(
      (o) => !o.logistics_confirmed_delivery || !o.buyer_confirmed_delivery
    ).length;
    const pendingBuyer = orders.filter((o) => !o.buyer_confirmed_delivery).length;
    const pendingLogistics = orders.filter((o) => !o.logistics_confirmed_delivery).length;
    const discrepancy = orders.filter(
      (o) => Boolean(o.logistics_confirmed_delivery) !== Boolean(o.buyer_confirmed_delivery)
    ).length;
    const activeTraces = orders.filter(
      (o) => o.tracing_status === "tracing_active" || o.tracing_status === "escalated"
    ).length;
    const dualConfirmed = orders.filter(
      (o) => Boolean(o.logistics_confirmed_delivery) && Boolean(o.buyer_confirmed_delivery)
    ).length;
    return {
      inTransitOrAssigned,
      pendingBuyer,
      pendingLogistics,
      discrepancy,
      activeTraces,
      dualConfirmed,
    };
  }, [orders]);

  const filteredShipments = useMemo(() => {
    return orders.filter((order) => {
      const hasLog = Boolean(order.logistics_confirmed_delivery);
      const hasBuyer = Boolean(order.buyer_confirmed_delivery);

      if (filterTab === "discrepancy" && hasLog === hasBuyer) return false;
      if (filterTab === "pending_buyer" && hasBuyer) return false;
      if (filterTab === "pending_logistics" && hasLog) return false;
      if (
        filterTab === "tracing" &&
        order.tracing_status !== "tracing_active" &&
        order.tracing_status !== "escalated"
      ) {
        return false;
      }
      if (filterTab === "dual_confirmed" && (!hasLog || !hasBuyer)) return false;

      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const itemsText = Array.isArray(order.items)
          ? order.items.map((i) => i.product_name || "").join(" ")
          : "";
        const match =
          order.id?.toLowerCase().includes(q) ||
          order.logistics_ticket_number?.toLowerCase().includes(q) ||
          order.buyer_name?.toLowerCase().includes(q) ||
          order.buyer_phone?.toLowerCase().includes(q) ||
          order.buyer_email?.toLowerCase().includes(q) ||
          order.logistics_partner_name?.toLowerCase().includes(q) ||
          order.logistics_partner_phone?.toLowerCase().includes(q) ||
          order.logistics_partner_email?.toLowerCase().includes(q) ||
          order.delivery_address?.toLowerCase().includes(q) ||
          itemsText.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [orders, filterTab, searchQuery]);

  const openTrace = (order, initialTarget = "auto") => {
    setTraceModalState({ order, initialTarget });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto py-2 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/40 border border-slate-800 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xl">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/ecosystem/sales-&-distribution"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Sales Overview</span>
            </Link>
            <span className="text-slate-700">/</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase tracking-wider">
              <Search className="w-3 h-3" /> Confirmation Audit &amp; Tracing
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Shipments &amp; Delivery <span className="text-blue-400">Tracing</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Monitor Logistics POD vs Buyer Receipt confirmations in real time, query whichever side has not confirmed, and manage active delivery traces.
          </p>
        </div>

        <Button
          onClick={() => fetchShipments(true)}
          disabled={refreshing}
          className="bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 self-start lg:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-blue-400" : ""}`} />
          <span>Sync Confirmation Status</span>
        </Button>
      </div>

      {/* 5 Interactive Audit KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => setFilterTab("all")}
          className="text-left p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-blue-500/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-400">
            <span>Awaiting Full Sign-off</span>
            <Truck className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{metrics.inTransitOrAssigned}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Active shipments needing dual POD</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab("pending_buyer")}
          className={`text-left p-5 rounded-2xl border transition cursor-pointer ${
            metrics.pendingBuyer > 0
              ? "bg-amber-500/10 border-amber-500/30 hover:border-amber-400"
              : "bg-slate-900/90 border-slate-800"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-amber-300">
            <span>Missing Buyer Confirm</span>
            <UserCheck className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{metrics.pendingBuyer}</p>
          <p className="text-[11px] text-amber-200/80 mt-0.5">Click to query buyers</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab("pending_logistics")}
          className={`text-left p-5 rounded-2xl border transition cursor-pointer ${
            metrics.pendingLogistics > 0
              ? "bg-indigo-500/10 border-indigo-500/30 hover:border-indigo-400"
              : "bg-slate-900/90 border-slate-800"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-indigo-300">
            <span>Missing Logistics POD</span>
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{metrics.pendingLogistics}</p>
          <p className="text-[11px] text-indigo-200/80 mt-0.5">Click to query carriers</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab("tracing")}
          className={`text-left p-5 rounded-2xl border transition cursor-pointer ${
            metrics.activeTraces > 0
              ? "bg-rose-500/10 border-rose-500/30 hover:border-rose-400"
              : "bg-slate-900/90 border-slate-800"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-rose-300">
            <span>Active Traces</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{metrics.activeTraces}</p>
          <p className="text-[11px] text-rose-200/80 mt-0.5">Ongoing follow-ups &amp; escalations</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab("dual_confirmed")}
          className="text-left p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 hover:border-emerald-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-emerald-300">
            <span>Dual-Confirmed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{metrics.dualConfirmed}</p>
          <p className="text-[11px] text-emerald-200/80 mt-0.5">Verified by Carrier &amp; Buyer</p>
        </button>
      </div>

      {/* Filter Bar & Search */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: "all", label: `All (${orders.length})` },
            { id: "discrepancy", label: `1 Side Missing (${metrics.discrepancy})` },
            { id: "pending_buyer", label: `Pending Buyer (${metrics.pendingBuyer})` },
            { id: "pending_logistics", label: `Pending Logistics (${metrics.pendingLogistics})` },
            { id: "tracing", label: `Tracing Active (${metrics.activeTraces})` },
            { id: "dual_confirmed", label: `Dual-Confirmed (${metrics.dualConfirmed})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                filterTab === tab.id
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[260px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search order ID, ticket #, buyer, carrier..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-800/90 border border-slate-700 focus:border-blue-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Shipments Confirmation List */}
      {loading ? (
        <div className="py-20 text-center rounded-3xl bg-slate-900/50 border border-slate-800">
          <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-400">Loading Confirmation Audit Ledger...</p>
        </div>
      ) : filteredShipments.length === 0 ? (
        <div className="py-16 text-center rounded-3xl bg-slate-900/50 border border-slate-800 space-y-2">
          <Truck className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-base font-black text-slate-300">No Matching Shipments Found</p>
          <p className="text-xs text-slate-500">
            Assigned buyer deliveries and their confirmation trace statuses appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredShipments.map((order) => {
            const shortId = String(order.id || "").slice(0, 8).toUpperCase();
            const hasLog = Boolean(order.logistics_confirmed_delivery);
            const hasBuyer = Boolean(order.buyer_confirmed_delivery);
            const isDiscrepancy = hasLog !== hasBuyer;
            const traceBadge = getTracingBadge(order);
            const itemsSummary =
              Array.isArray(order.items) && order.items.length > 0
                ? order.items.map((i) => `${i.product_name || "Commodity"} (${i.quantity})`).join(", ")
                : "Ecosystem Commodity Order";
            const traceLogs = Array.isArray(order.trace_logs) ? order.trace_logs : [];

            return (
              <div
                key={order.id}
                className={`rounded-3xl bg-slate-900/85 border p-5 sm:p-6 space-y-4 shadow-xl transition ${
                  order.tracing_status === "escalated"
                    ? "border-rose-500/40"
                    : isDiscrepancy
                    ? "border-amber-500/40"
                    : "border-slate-800"
                }`}
              >
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-800">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-slate-800 text-white border border-slate-700">
                        #{shortId}
                      </span>
                      {order.logistics_ticket_number && (
                        <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                          {order.logistics_ticket_number}
                        </span>
                      )}
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-300 border border-blue-500/30">
                        {String(order.status || "assigned").replace(/_/g, " ")}
                      </span>
                      {isDiscrepancy && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          <AlertTriangle className="w-3 h-3" />
                          {hasLog && !hasBuyer ? "POD Submitted • Buyer Missing" : "Buyer Confirmed • POD Missing"}
                        </span>
                      )}
                      {traceBadge && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${traceBadge.className}`}
                        >
                          <Search className="w-3 h-3" />
                          {traceBadge.label}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-black text-white">{itemsSummary}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-left lg:text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Order Value
                      </span>
                      <span className="text-lg font-black text-emerald-400">
                        ₦{Number(order.total_amount || 0).toLocaleString()}
                      </span>
                    </div>

                    <Button
                      type="button"
                      onClick={() => openTrace(order, "auto")}
                      className={`font-black text-xs px-4 py-2.5 h-auto rounded-xl flex items-center gap-2 cursor-pointer ${
                        !hasLog || !hasBuyer
                          ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                          : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                      }`}
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>
                        {order.tracing_status === "tracing_active" || order.tracing_status === "escalated"
                          ? "Update Trace / Query"
                          : !hasLog || !hasBuyer
                          ? "Start Tracing / Query"
                          : "View Trace Log"}
                      </span>
                    </Button>
                  </div>
                </div>

                {/* Dual Confirmation Audit Panels */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                  {/* Left: Logistics Confirmation Panel */}
                  <div
                    className={`p-4 rounded-2xl border space-y-2.5 ${
                      hasLog
                        ? "bg-emerald-950/20 border-emerald-500/25"
                        : "bg-slate-800/40 border-amber-500/30"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black uppercase text-[10px] tracking-wider text-slate-300 flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-blue-400" /> Logistics Side
                      </span>
                      <div className="flex items-center gap-2">
                        {hasLog ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-black">
                            <CheckCircle2 className="w-3 h-3" /> POD Confirmed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-black">
                            <Clock className="w-3 h-3" /> Pending POD
                          </span>
                        )}
                        {!hasLog && (
                          <button
                            type="button"
                            onClick={() => openTrace(order, "logistics")}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase cursor-pointer"
                          >
                            Query Logistics
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-black text-sm text-white">
                          {order.logistics_partner_name || "Unassigned Carrier"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {order.vehicle_title || "No vehicle recorded"}
                          {order.vehicle_plate ? ` • ${order.vehicle_plate}` : ""}
                        </p>
                      </div>
                      {order.logistics_confirmed_at && (
                        <span className="text-[10px] text-emerald-300/90 font-semibold">
                          Confirmed {new Date(order.logistics_confirmed_at).toLocaleString()}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {order.logistics_partner_phone && (
                        <>
                          <a
                            href={`tel:${order.logistics_partner_phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-[11px]"
                          >
                            <Phone className="w-3 h-3" /> {order.logistics_partner_phone}
                          </a>
                          <a
                            href={formatWhatsAppUrl(
                              order.logistics_partner_phone,
                              `Hello ${order.logistics_partner_name || ""}, Sales is checking delivery status for Order #${shortId}.`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-300 font-bold text-[11px]"
                          >
                            <MessageSquare className="w-3 h-3" /> WhatsApp
                          </a>
                        </>
                      )}
                      {order.logistics_partner_email && (
                        <a
                          href={`mailto:${order.logistics_partner_email}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 font-bold text-[11px] break-all"
                        >
                          <Mail className="w-3 h-3 shrink-0" /> {order.logistics_partner_email}
                        </a>
                      )}
                    </div>

                    {order.delivery_proof_url && (
                      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <a
                          href={order.delivery_proof_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 font-bold text-emerald-400 hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Uploaded POD Photo
                        </a>
                        {order.delivery_latitude && order.delivery_longitude && (
                          <a
                            href={`https://www.google.com/maps?q=${order.delivery_latitude},${order.delivery_longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-slate-300 hover:text-emerald-400"
                          >
                            <MapPin className="w-3 h-3" />
                            {Number(order.delivery_latitude).toFixed(4)},{" "}
                            {Number(order.delivery_longitude).toFixed(4)}
                          </a>
                        )}
                      </div>
                    )}
                    {order.delivery_notes && (
                      <p className="text-[11px] italic text-slate-300">
                        POD Note: &ldquo;{order.delivery_notes}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Right: Buyer Confirmation Panel */}
                  <div
                    className={`p-4 rounded-2xl border space-y-2.5 ${
                      hasBuyer
                        ? "bg-emerald-950/20 border-emerald-500/25"
                        : "bg-slate-800/40 border-amber-500/30"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black uppercase text-[10px] tracking-wider text-slate-300 flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-indigo-400" /> Buyer / Off-Taker Side
                      </span>
                      <div className="flex items-center gap-2">
                        {hasBuyer ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-black">
                            <CheckCircle2 className="w-3 h-3" /> Receipt Confirmed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-black">
                            <Clock className="w-3 h-3" /> Pending Buyer Confirm
                          </span>
                        )}
                        {!hasBuyer && (
                          <button
                            type="button"
                            onClick={() => openTrace(order, "buyer")}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black uppercase cursor-pointer"
                          >
                            Query Buyer
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-black text-sm text-white">
                          {order.buyer_name || "Ecosystem Buyer"}
                        </p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>Drop: {order.delivery_address || "Specified by buyer"}</span>
                        </p>
                      </div>
                      {order.buyer_confirmed_at && (
                        <span className="text-[10px] text-emerald-300/90 font-semibold">
                          Confirmed {new Date(order.buyer_confirmed_at).toLocaleString()}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {order.buyer_phone && (
                        <>
                          <a
                            href={`tel:${order.buyer_phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-[11px]"
                          >
                            <Phone className="w-3 h-3" /> {order.buyer_phone}
                          </a>
                          <a
                            href={formatWhatsAppUrl(
                              order.buyer_phone,
                              `Hello ${order.buyer_name || ""}, Sales is checking whether Order #${shortId} has been received.`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-300 font-bold text-[11px]"
                          >
                            <MessageSquare className="w-3 h-3" /> WhatsApp
                          </a>
                        </>
                      )}
                      {order.buyer_email && (
                        <a
                          href={`mailto:${order.buyer_email}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 font-bold text-[11px] break-all"
                        >
                          <Mail className="w-3 h-3 shrink-0" /> {order.buyer_email}
                        </a>
                      )}
                    </div>

                    {order.buyer_delivery_notes && (
                      <p className="text-[11px] italic text-slate-300">
                        Buyer Note: &ldquo;{order.buyer_delivery_notes}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                {/* Recent Trace Logs Strip */}
                {traceLogs.length > 0 && (
                  <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-amber-300">
                      <span>Latest Trace Activity ({traceLogs.length})</span>
                      <span>
                        {traceLogs[0]?.created_at
                          ? new Date(traceLogs[0].created_at).toLocaleString()
                          : ""}
                      </span>
                    </div>
                    <p className="text-slate-200 text-[11px]">
                      <strong className="uppercase text-slate-400">
                        [{traceLogs[0]?.target_party}]
                      </strong>{" "}
                      {traceLogs[0]?.message}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delivery Trace & Query Modal */}
      {traceModalState.order && (
        <DeliveryTraceModal
          order={traceModalState.order}
          initialTarget={traceModalState.initialTarget}
          onClose={() => setTraceModalState({ order: null, initialTarget: "auto" })}
          onSuccess={() => fetchShipments(true)}
        />
      )}
    </div>
  );
}
