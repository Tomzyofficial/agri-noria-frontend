"use client";

import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import {
  X,
  Search,
  Truck,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  MessageSquare,
  Send,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

function getAutoTarget(order, initialTarget) {
  if (initialTarget && initialTarget !== "auto") return initialTarget;
  const hasLog = Boolean(order?.logistics_confirmed_delivery);
  const hasBuyer = Boolean(order?.buyer_confirmed_delivery);
  if (!hasLog && !hasBuyer) return "both";
  if (!hasBuyer) return "buyer";
  if (!hasLog) return "logistics";
  return "both";
}

function buildDefaultMessage(order, target, action) {
  const shortId = String(order?.id || "").slice(0, 8).toUpperCase();
  const ticketRef = order?.logistics_ticket_number
    ? ` (Ticket #${order.logistics_ticket_number})`
    : "";

  if (action === "resolved") {
    return `Delivery confirmation discrepancy resolved for Order #${shortId}${ticketRef}.`;
  }
  if (action === "escalated") {
    return `Escalating unconfirmed delivery status on Order #${shortId}${ticketRef} for urgent verification with ${target === "both" ? "Logistics & Buyer" : target}.`;
  }
  if (target === "buyer") {
    return `Please confirm whether you have physically received Order #${shortId}${ticketRef}. Logistics status: ${
      order?.logistics_confirmed_delivery ? "POD Submitted" : "In Transit / Pending"
    }.`;
  }
  if (target === "logistics") {
    return `Please provide an immediate transit update and upload Proof of Delivery (POD) for Order #${shortId}${ticketRef}.`;
  }
  return `Sales Operations is verifying delivery confirmation for Order #${shortId}${ticketRef}. Please confirm physical handover / receipt status immediately.`;
}

function formatWhatsAppUrl(phone, text) {
  if (!phone) return null;
  let clean = String(phone).replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) clean = "234" + clean.slice(1);
  return `https://wa.me/${clean}?text=${encodeURIComponent(text || "")}`;
}

export default function DeliveryTraceModal({
  order,
  initialTarget = "auto",
  onClose,
  onSuccess,
}) {
  const defaultTarget = getAutoTarget(order, initialTarget);
  const [targetParty, setTargetParty] = useState(defaultTarget);
  const [actionType, setActionType] = useState("tracing_started");
  const [message, setMessage] = useState(() =>
    buildDefaultMessage(order, defaultTarget, "tracing_started")
  );
  const [messageEdited, setMessageEdited] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const nextTarget = getAutoTarget(order, initialTarget);
    setTargetParty(nextTarget);
    setActionType("tracing_started");
    setMessage(buildDefaultMessage(order, nextTarget, "tracing_started"));
    setMessageEdited(false);
  }, [order?.id, initialTarget]);

  if (!order) return null;

  const handleTargetChange = (nextTarget) => {
    setTargetParty(nextTarget);
    if (!messageEdited) {
      setMessage(buildDefaultMessage(order, nextTarget, actionType));
    }
  };

  const handleActionChange = (nextAction) => {
    setActionType(nextAction);
    if (!messageEdited) {
      setMessage(buildDefaultMessage(order, targetParty, nextAction));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error("Please enter a query or trace note.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/proxy/pipeline/buyer-orders/${order.id}/trace`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_party: targetParty,
          action_type: actionType,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || "Confirmation query & trace recorded!");
        if (onSuccess) onSuccess(data.data);
        onClose();
      } else {
        toast.error(data.error || "Failed to log delivery trace");
      }
    } catch {
      toast.error("Network error while sending delivery trace");
    } finally {
      setSubmitting(false);
    }
  };

  const traceLogs = Array.isArray(order.trace_logs) ? order.trace_logs : [];
  const shortId = String(order.id || "").slice(0, 8).toUpperCase();

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-slate-800 shadow-2xl space-y-5 text-white animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 shrink-0">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight">
                Delivery Confirmation Query &amp; Active Tracing
              </h3>
              <p className="text-xs text-slate-400">
                Order #{shortId}
                {order.logistics_ticket_number ? ` • Ticket #${order.logistics_ticket_number}` : ""}
                {order.tracing_status && order.tracing_status !== "none"
                  ? ` • Current Trace: ${order.tracing_status.replace(/_/g, " ").toUpperCase()}`
                  : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-sm font-bold cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dual Confirmation Side-by-Side Audit */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          {/* Logistics Party */}
          <div className="p-3.5 rounded-2xl bg-slate-800/50 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-black uppercase text-[10px] tracking-wider text-slate-400 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-blue-400" /> Logistics Carrier
              </span>
              {order.logistics_confirmed_delivery ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" /> POD Confirmed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                  <Clock className="w-3 h-3" /> Not Confirmed
                </span>
              )}
            </div>
            <p className="font-bold text-slate-100">
              {order.logistics_partner_name || "Unassigned Carrier"}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {order.logistics_partner_phone && (
                <>
                  <a
                    href={`tel:${order.logistics_partner_phone}`}
                    className="inline-flex items-center gap-1 text-emerald-300 hover:underline font-semibold"
                  >
                    <Phone className="w-3 h-3" /> {order.logistics_partner_phone}
                  </a>
                  <a
                    href={formatWhatsAppUrl(order.logistics_partner_phone, message)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-green-400 hover:underline font-semibold"
                  >
                    <MessageSquare className="w-3 h-3" /> WhatsApp
                  </a>
                </>
              )}
              {order.logistics_partner_email && (
                <a
                  href={`mailto:${order.logistics_partner_email}?subject=${encodeURIComponent(`Delivery Trace: Order #${shortId}`)}&body=${encodeURIComponent(message)}`}
                  className="inline-flex items-center gap-1 text-blue-300 hover:underline break-all"
                >
                  <Mail className="w-3 h-3 shrink-0" /> {order.logistics_partner_email}
                </a>
              )}
            </div>
          </div>

          {/* Buyer Party */}
          <div className="p-3.5 rounded-2xl bg-slate-800/50 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-black uppercase text-[10px] tracking-wider text-slate-400 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-indigo-400" /> Buyer / Off-Taker
              </span>
              {order.buyer_confirmed_delivery ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" /> Receipt Confirmed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                  <Clock className="w-3 h-3" /> Not Confirmed
                </span>
              )}
            </div>
            <p className="font-bold text-slate-100">
              {order.buyer_name || "Ecosystem Buyer"}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {order.buyer_phone && (
                <>
                  <a
                    href={`tel:${order.buyer_phone}`}
                    className="inline-flex items-center gap-1 text-emerald-300 hover:underline font-semibold"
                  >
                    <Phone className="w-3 h-3" /> {order.buyer_phone}
                  </a>
                  <a
                    href={formatWhatsAppUrl(order.buyer_phone, message)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-green-400 hover:underline font-semibold"
                  >
                    <MessageSquare className="w-3 h-3" /> WhatsApp
                  </a>
                </>
              )}
              {order.buyer_email && (
                <a
                  href={`mailto:${order.buyer_email}?subject=${encodeURIComponent(`Delivery Verification: Order #${shortId}`)}&body=${encodeURIComponent(message)}`}
                  className="inline-flex items-center gap-1 text-blue-300 hover:underline break-all"
                >
                  <Mail className="w-3 h-3 shrink-0" /> {order.buyer_email}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Trace & Query Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Who Has Not Confirmed / Target Party *
              </label>
              <select
                value={targetParty}
                onChange={(e) => handleTargetChange(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="buyer">Unconfirmed Buyer / Off-Taker</option>
                <option value="logistics">Unconfirmed Logistics Carrier</option>
                <option value="both">Both Logistics &amp; Buyer</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Tracing Action *
              </label>
              <select
                value={actionType}
                onChange={(e) => handleActionChange(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="tracing_started">Start Active Trace &amp; Notify</option>
                <option value="query_sent">Send Follow-up Confirmation Query</option>
                <option value="escalated">Escalate Discrepancy to Admin</option>
                <option value="resolved">Mark Trace Resolved</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Query / Tracing Note Sent to Selected Party *
            </label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setMessageEdited(true);
              }}
              placeholder="Explain what needs confirmation or details from tracing..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={submitting}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2.5 px-5 rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className={`font-black py-2.5 px-5 rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 ${
                actionType === "escalated"
                  ? "bg-rose-600 hover:bg-rose-500 text-white"
                  : actionType === "resolved"
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-amber-500 hover:bg-amber-400 text-slate-950"
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Logging &amp; Sending...</span>
                </>
              ) : actionType === "escalated" ? (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  <span>Escalate &amp; Notify</span>
                </>
              ) : actionType === "resolved" ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Resolve Trace</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Query &amp; Log Trace</span>
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Trace History Timeline */}
        {traceLogs.length > 0 && (
          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              Previous Tracing &amp; Query History ({traceLogs.length})
            </p>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {traceLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <span className="font-black uppercase text-amber-300">
                      {String(log.action_type || "").replace(/_/g, " ")} • Target: {log.target_party}
                    </span>
                    <span className="text-slate-400">
                      {log.initiated_by_name ? `${log.initiated_by_name} • ` : ""}
                      {log.created_at ? new Date(log.created_at).toLocaleString() : ""}
                    </span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{log.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
