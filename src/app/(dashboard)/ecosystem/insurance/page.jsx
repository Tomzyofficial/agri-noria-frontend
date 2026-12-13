"use client";

import { useEffect, useState, useMemo } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  FileCheck2,
  Activity,
  FileText,
  RefreshCw,
  Search,
  Warehouse,
  MapPin,
  Droplets,
  Calendar,
  Phone,
  CheckCircle2,
  X,
  AlertTriangle,
  Award,
  Send,
  Eye,
  Umbrella,
} from "lucide-react";
import { toast } from "react-toastify";

const AVAILABLE_PERILS = [
  "Fire & Explosion",
  "Flood & Water Ingress",
  "Theft & Burglary",
  "Storage Quality Loss",
  "Pest & Infestation",
  "Transit Haulage Cover",
];

function formatNairaShort(val) {
  const num = Number(val || 0);
  if (num >= 1_000_000_000) return `₦${(num / 1_000_000_000).toFixed(2)}B`;
  if (num >= 1_000_000) return `₦${(num / 1_000_000).toFixed(2)}M`;
  return `₦${num.toLocaleString()}`;
}

export default function InsuranceDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("requests"); // requests | quoted | policies | claims
  const [searchQuery, setSearchQuery] = useState("");
  const [commodityFilter, setCommodityFilter] = useState("all");

  const [dashboard, setDashboard] = useState({
    pending_requests: 0,
    quoted_count: 0,
    active_policies: 0,
    total_covered_value: 0,
    total_premiums_earned: 0,
    pending_claims: 0,
    settled_claims: 0,
    total_claims_paid: 0,
    firm_profile: {},
  });
  const [riskRequests, setRiskRequests] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [claims, setClaims] = useState([]);

  // Underwrite Quote Modal
  const [quoteTarget, setQuoteTarget] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    coverage_amount: "",
    premium_rate_pct: "1.8",
    premium: "",
    duration_days: "30",
    coverage_types: ["Fire & Explosion", "Flood & Water Ingress", "Theft & Burglary", "Storage Quality Loss"],
    terms: "All-risk e-NWR warehouse commodity protection subject to 5% deductible and certified moisture thresholds.",
  });
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // Policy Certificate Modal
  const [certificatePolicy, setCertificatePolicy] = useState(null);

  // Claim Review Modal
  const [reviewClaimTarget, setReviewClaimTarget] = useState(null);
  const [claimDecisionForm, setClaimDecisionForm] = useState({
    approved_amount: "",
    review_notes: "",
  });
  const [submittingClaimDecision, setSubmittingClaimDecision] = useState(false);

  const fetchAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [dashRes, reqRes, polRes, clmRes] = await Promise.all([
        fetch("/api/proxy/vendor/commodity-operations/insurance/dashboard", { cache: "no-store" }),
        fetch("/api/proxy/vendor/commodity-operations/insurance/requests", { cache: "no-store" }),
        fetch("/api/proxy/vendor/commodity-operations/insurance/policies", { cache: "no-store" }),
        fetch("/api/proxy/vendor/commodity-operations/insurance/claims", { cache: "no-store" }),
      ]);

      const [dashJson, reqJson, polJson, clmJson] = await Promise.all([
        dashRes.json().catch(() => ({})),
        reqRes.json().catch(() => ({})),
        polRes.json().catch(() => ({})),
        clmRes.json().catch(() => ({})),
      ]);

      if (dashJson.success) setDashboard(dashJson.data || {});
      if (reqJson.success) setRiskRequests(reqJson.data || []);
      if (polJson.success) setPolicies(polJson.data || []);
      if (clmJson.success) setClaims(clmJson.data || []);
    } catch (error) {
      console.error("Error loading insurance portal:", error);
      toast.error("Failed to load underwriting workspace");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const openQuoteModal = (item, isRevision = false) => {
    setQuoteTarget(item);
    const defaultCoverage = Number(
      isRevision ? item.coverage_amount : item.my_coverage_amount || item.assessed_value || 0
    );
    const existingPremium = isRevision ? item.premium_amount : item.premium;
    const defaultRate =
      isRevision && item.premium_rate_pct
        ? String(item.premium_rate_pct)
        : item.my_premium_rate_pct
        ? String(item.my_premium_rate_pct)
        : "1.8";
    const computedPremium = existingPremium
      ? String(existingPremium)
      : defaultCoverage > 0
      ? String(Math.round((defaultCoverage * parseFloat(defaultRate)) / 100))
      : "";

    setQuoteForm({
      coverage_amount: defaultCoverage ? String(defaultCoverage) : "",
      premium_rate_pct: defaultRate,
      premium: computedPremium,
      duration_days: String(item.storage_duration_days || 30),
      coverage_types:
        Array.isArray(item.my_coverage_types || item.coverage_types) &&
        (item.my_coverage_types || item.coverage_types).length > 0
          ? item.my_coverage_types || item.coverage_types
          : ["Fire & Explosion", "Flood & Water Ingress", "Theft & Burglary", "Storage Quality Loss"],
      terms:
        item.my_terms ||
        item.terms ||
        "All-risk e-NWR commodity protection covering verified storage inventory subject to 5% deductible.",
    });
  };

  const handleRateChange = (nextRate) => {
    const cov = parseFloat(quoteForm.coverage_amount) || 0;
    const rate = parseFloat(nextRate);
    setQuoteForm((prev) => ({
      ...prev,
      premium_rate_pct: nextRate,
      premium: cov > 0 && Number.isFinite(rate) ? String(Math.round((cov * rate) / 100)) : prev.premium,
    }));
  };

  const handlePremiumChange = (nextPrem) => {
    const cov = parseFloat(quoteForm.coverage_amount) || 0;
    const prem = parseFloat(nextPrem);
    setQuoteForm((prev) => ({
      ...prev,
      premium: nextPrem,
      premium_rate_pct:
        cov > 0 && Number.isFinite(prem) ? String(Number(((prem / cov) * 100).toFixed(2))) : prev.premium_rate_pct,
    }));
  };

  const togglePeril = (peril) => {
    setQuoteForm((prev) => {
      const exists = prev.coverage_types.includes(peril);
      const next = exists
        ? prev.coverage_types.filter((p) => p !== peril)
        : [...prev.coverage_types, peril];
      return { ...prev, coverage_types: next };
    });
  };

  const handleSubmitQuote = async (e) => {
    e.preventDefault();
    if (!quoteTarget) return;
    const batchId = quoteTarget.batch_id || quoteTarget.id;
    const prem = parseFloat(quoteForm.premium);
    if (!prem || prem <= 0) {
      return toast.error("Please enter a valid premium amount");
    }

    setSubmittingQuote(true);
    try {
      const res = await fetch("/api/proxy/vendor/commodity-operations/insurance/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batch_id: batchId,
          premium: prem,
          coverage_amount: parseFloat(quoteForm.coverage_amount) || undefined,
          premium_rate_pct: parseFloat(quoteForm.premium_rate_pct) || undefined,
          duration_days: parseInt(quoteForm.duration_days, 10) || 30,
          coverage_types: quoteForm.coverage_types,
          terms: quoteForm.terms,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Quote submitted for e-NWR ${quoteTarget.nwr_number}!`);
        setQuoteTarget(null);
        fetchAllData(true);
      } else {
        toast.error(data.error || "Failed to submit underwriting quote");
      }
    } catch {
      toast.error("Network error submitting quote");
    } finally {
      setSubmittingQuote(false);
    }
  };

  const openClaimReviewModal = (claim) => {
    setReviewClaimTarget(claim);
    setClaimDecisionForm({
      approved_amount: String(claim.claimed_amount || ""),
      review_notes: "",
    });
  };

  const handleReviewClaim = async (decision) => {
    if (!reviewClaimTarget) return;
    if (decision === "approve") {
      const amt = parseFloat(claimDecisionForm.approved_amount);
      if (!amt || amt <= 0) {
        return toast.error("Please enter an approved payout amount greater than 0");
      }
    }
    setSubmittingClaimDecision(true);
    try {
      const res = await fetch(
        `/api/proxy/vendor/commodity-operations/insurance/claims/${reviewClaimTarget.claim_id}/review`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            approved_amount:
              decision === "approve" ? parseFloat(claimDecisionForm.approved_amount) : 0,
            review_notes: claimDecisionForm.review_notes,
          }),
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(
          decision === "approve"
            ? "Claim approved and payout transferred from underwriting wallet!"
            : "Claim rejected with underwriting notes."
        );
        setReviewClaimTarget(null);
        fetchAllData(true);
      } else {
        toast.error(data.error || "Failed to process claim decision");
      }
    } catch {
      toast.error("Network error reviewing claim");
    } finally {
      setSubmittingClaimDecision(false);
    }
  };

  const quotedPolicies = useMemo(
    () => policies.filter((p) => p.status === "quoted"),
    [policies]
  );
  const ledgerPolicies = useMemo(
    () => policies.filter((p) => ["active", "claimed", "closed"].includes(p.status)),
    [policies]
  );

  const commodityOptions = useMemo(() => {
    const set = new Set();
    riskRequests.forEach((r) => r.commodity && set.add(r.commodity));
    policies.forEach((p) => (p.commodity || p.crop) && set.add(p.commodity || p.crop));
    return Array.from(set);
  }, [riskRequests, policies]);

  const filterList = (list) => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter((item) => {
      const crop = item.commodity || item.crop || "";
      if (commodityFilter !== "all" && crop.toLowerCase() !== commodityFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const hay = [
        item.nwr_number,
        item.batch_number,
        item.policy_number,
        item.claim_number,
        crop,
        item.storage_name,
        item.location,
        item.storage_location,
        item.owner_name,
        item.holder_name,
        item.claimant_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  };

  const filteredRequests = useMemo(() => filterList(riskRequests), [riskRequests, commodityFilter, searchQuery]);
  const filteredQuoted = useMemo(() => filterList(quotedPolicies), [quotedPolicies, commodityFilter, searchQuery]);
  const filteredPolicies = useMemo(() => filterList(ledgerPolicies), [ledgerPolicies, commodityFilter, searchQuery]);
  const filteredClaims = useMemo(() => filterList(claims), [claims, commodityFilter, searchQuery]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-500" />
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
          Loading e-NWR Underwriting Desk...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto w-full space-y-8 animate-in fade-in duration-300">
      {/* Modern Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/80 border border-slate-800 p-6 sm:p-8 shadow-2xl text-white">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-72 h-72 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-[11px] font-black uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                e-NWR Underwriting Desk
              </span>
              {dashboard.firm_profile?.naicom_license_no && (
                <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-mono font-bold">
                  {dashboard.firm_profile.naicom_license_no}
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              Commodity <span className="text-teal-400">Insurance &amp; Risk</span> Hub
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Underwrite verified Electronic Warehouse Receipts (e-NWR) opted in by farmers and clusters, manage active policy certificates, and settle loss claims.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchAllData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white transition cursor-pointer self-start lg:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-teal-400" : "text-teal-400"}`} />
            <span>Sync Desk</span>
          </button>
        </div>
      </div>

      {/* 4 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <button
          type="button"
          onClick={() => setActiveTab("requests")}
          className="text-left p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-amber-500/40 transition space-y-3 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              e-NWR Risk Queue
            </span>
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-3xl font-black text-slate-900 dark:text-white">{riskRequests.length}</p>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-1">
              Opted-in e-NWRs awaiting quotes
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("policies")}
          className="text-left p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-teal-500/40 transition space-y-3 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Policies
            </span>
            <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-500 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-3xl font-black text-slate-900 dark:text-white">{dashboard.active_policies}</p>
            <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 mt-1">
              +{quotedPolicies.length} open quotes awaiting acceptance
            </p>
          </div>
        </button>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Sum Insured
            </span>
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-3xl font-black text-slate-900 dark:text-white">
              {formatNairaShort(dashboard.total_covered_value)}
            </p>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1">
              Premiums earned: {formatNairaShort(dashboard.total_premiums_earned)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("claims")}
          className="text-left p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-rose-500/40 transition space-y-3 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Claims Desk
            </span>
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-3xl font-black text-slate-900 dark:text-white">{dashboard.pending_claims}</p>
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-1">
              Settled payouts: {formatNairaShort(dashboard.total_claims_paid)}
            </p>
          </div>
        </button>
      </div>

      {/* Tabs + Search/Filter Workspace */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-200/80 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0">
            {[
              { id: "requests", label: `e-NWR Risk Queue (${filteredRequests.length})` },
              { id: "quoted", label: `Quotes Sent (${filteredQuoted.length})` },
              { id: "policies", label: `Policies Ledger (${filteredPolicies.length})` },
              { id: "claims", label: `Claims & Incidents (${filteredClaims.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-teal-600 text-white shadow-md shadow-teal-600/20"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={commodityFilter}
              onChange={(e) => setCommodityFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="all">All Commodities</option>
              {commodityOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="relative min-w-[240px] flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search e-NWR #, policy, storage, owner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {/* TAB 1: e-NWR RISK QUEUE */}
          {activeTab === "requests" && (
            <div className="space-y-4">
              {filteredRequests.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <Umbrella className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
                  <h3 className="text-lg font-black text-slate-600 dark:text-slate-300">
                    No Pending e-NWR Coverage Requests
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Only stored commodities with verified Electronic Warehouse Receipts (e-NWR) that opted into insurance appear here for underwriting.
                  </p>
                </div>
              ) : (
                filteredRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 hover:border-teal-500/40 transition flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-3 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30 flex items-center gap-1.5">
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span>e-NWR: {req.nwr_number}</span>
                        </span>
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {req.batch_number}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            req.status === "quoted"
                              ? "bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                          }`}
                        >
                          {req.status === "quoted" ? "Your Quote Sent" : "Needs Underwriting"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Commodity &amp; Grade</span>
                          <span className="font-black text-slate-900 dark:text-white mt-0.5 block">
                            {req.commodity} ({req.stored_quantity_mt} MT)
                          </span>
                          <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold flex items-center gap-1 mt-0.5">
                            <Droplets className="w-3 h-3" /> {req.grade} • {req.moisture_pct}% Moisture
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Storage Facility</span>
                          <span className="font-black text-slate-900 dark:text-white mt-0.5 flex items-center gap-1 truncate">
                            <Warehouse className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span className="truncate">{req.storage_name}</span>
                          </span>
                          <span className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{req.location}</span>
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Assessed Value</span>
                          <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm mt-0.5 block">
                            ₦{Number(req.assessed_value || 0).toLocaleString()}
                          </span>
                          <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3" /> {req.storage_period}
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Producer / Cluster</span>
                          <span className="font-bold text-slate-900 dark:text-white mt-0.5 block truncate">
                            {req.owner_name}
                          </span>
                          {req.owner_phone && (
                            <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3" /> {req.owner_phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="lg:w-56 shrink-0 flex flex-col gap-2">
                      {req.status === "quoted" && req.premium && (
                        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-center text-xs">
                          <p className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Your Quote</p>
                          <p className="font-black text-base text-slate-900 dark:text-white">
                            ₦{Number(req.premium).toLocaleString()}
                          </p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => openQuoteModal(req, false)}
                        className="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-teal-600/20 flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{req.status === "quoted" ? "Update Quote" : "Underwrite & Quote"}</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 2: QUOTES SENT */}
          {activeTab === "quoted" && (
            <div className="space-y-4">
              {filteredQuoted.length === 0 ? (
                <div className="text-center py-16 space-y-2">
                  <Send className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
                  <p className="text-sm font-bold text-slate-500">No open quotes awaiting acceptance.</p>
                </div>
              ) : (
                filteredQuoted.map((pol) => (
                  <div
                    key={pol.policy_id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-950/60"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-slate-900 text-white dark:bg-slate-800">
                          {pol.policy_number || pol.policy_id.slice(0, 8)}
                        </span>
                        <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300">
                          e-NWR: {pol.nwr_number}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-500/15 text-blue-600 dark:text-blue-400">
                          Awaiting Acceptance
                        </span>
                      </div>
                      <p className="text-sm font-black text-slate-900 dark:text-white mt-1">
                        {pol.crop} ({pol.quantity_mt} MT) • {pol.storage_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Holder: {pol.holder_name} • Sum Insured: ₦{Number(pol.coverage_amount || 0).toLocaleString()} • Quoted Premium:{" "}
                        <strong className="text-teal-600 dark:text-teal-400">
                          ₦{Number(pol.premium_amount || 0).toLocaleString()}
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openQuoteModal(pol, true)}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-black cursor-pointer shrink-0"
                    >
                      Revise Quote
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: POLICIES LEDGER */}
          {activeTab === "policies" && (
            <div className="space-y-4">
              {filteredPolicies.length === 0 ? (
                <div className="text-center py-16 space-y-2">
                  <ShieldCheck className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
                  <h3 className="text-lg font-black text-slate-500">No Active Policies Yet</h3>
                  <p className="text-xs text-slate-400">
                    Once a farmer or cluster accepts your e-NWR quote, the active certificate and policy ledger entry appear here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredPolicies.map((pol) => (
                    <div
                      key={pol.policy_id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-slate-900 text-white dark:bg-slate-800">
                              {pol.policy_number || pol.policy_id.slice(0, 8)}
                            </span>
                            {pol.nwr_number && (
                              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300">
                                {pol.nwr_number}
                              </span>
                            )}
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              pol.status === "active"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : pol.status === "claimed"
                                ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {pol.status}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-lg font-black text-slate-900 dark:text-white">
                            {pol.crop} ({pol.quantity_mt} MT)
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {pol.storage_name} • Policyholder: <strong className="text-slate-700 dark:text-slate-200">{pol.holder_name}</strong>
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200/80 dark:border-slate-800">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Sum Insured</span>
                            <span className="font-black text-slate-900 dark:text-white text-sm">
                              ₦{Number(pol.coverage_amount || 0).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Premium Paid</span>
                            <span className="font-black text-teal-600 dark:text-teal-400 text-sm">
                              ₦{Number(pol.premium_amount || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {Array.isArray(pol.coverage_types) && pol.coverage_types.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {pol.coverage_types.map((peril) => (
                              <span
                                key={peril}
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                              >
                                {peril}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          {pol.start_date ? new Date(pol.start_date).toLocaleDateString() : "Active"} →{" "}
                          {pol.end_date ? new Date(pol.end_date).toLocaleDateString() : "30 Days"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCertificatePolicy(pol)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Certificate</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CLAIMS & INCIDENTS */}
          {activeTab === "claims" && (
            <div className="space-y-4">
              {filteredClaims.length === 0 ? (
                <div className="text-center py-16 space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500/40 mx-auto" />
                  <h3 className="text-lg font-black text-slate-500">No Claims Reported</h3>
                  <p className="text-xs text-slate-400">
                    Loss or spoilage claims submitted against your active e-NWR policies will appear here for adjuster review.
                  </p>
                </div>
              ) : (
                filteredClaims.map((clm) => (
                  <div
                    key={clm.claim_id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                          {clm.claim_number}
                        </span>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {clm.policy_number} • e-NWR: {clm.nwr_number}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            clm.status === "settled"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : clm.status === "rejected"
                              ? "bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-400"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {clm.status}
                        </span>
                      </div>

                      <h4 className="font-black text-base text-slate-900 dark:text-white">
                        {clm.incident_type} — {clm.commodity} ({clm.quantity_mt} MT)
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{clm.description}</p>
                      <p className="text-xs text-slate-500">
                        Claimant: <strong>{clm.claimant_name}</strong> • Storage: {clm.storage_name} • Claimed Loss:{" "}
                        <strong className="text-rose-600 dark:text-rose-400">
                          ₦{Number(clm.claimed_amount || 0).toLocaleString()}
                        </strong>
                        {clm.status === "settled" && (
                          <span className="text-emerald-600 dark:text-emerald-400 ml-2">
                            • Settled: ₦{Number(clm.approved_amount || 0).toLocaleString()}
                          </span>
                        )}
                      </p>
                    </div>

                    {["pending", "under_review"].includes(clm.status) && (
                      <button
                        type="button"
                        onClick={() => openClaimReviewModal(clm)}
                        className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black uppercase tracking-wider shrink-0 cursor-pointer"
                      >
                        Review &amp; Settle Claim
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* UNDERWRITING QUOTE MODAL */}
      {quoteTarget && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 bg-gradient-to-r from-slate-50 via-teal-50/40 to-slate-50 dark:from-slate-900 dark:via-teal-950/30 dark:to-slate-900">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-black px-2.5 py-0.5 rounded-lg bg-teal-600 text-white">
                    e-NWR: {quoteTarget.nwr_number}
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1.5">
                  Underwrite {quoteTarget.commodity || quoteTarget.crop} Coverage Quote
                </h3>
                <p className="text-xs text-slate-500">
                  {quoteTarget.storage_name} • {quoteTarget.stored_quantity_mt || quoteTarget.quantity_mt} MT ({quoteTarget.grade || "Grade A"})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteTarget(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitQuote} className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-black uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Sum Insured (₦) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={quoteForm.coverage_amount}
                    onChange={(e) => setQuoteForm({ ...quoteForm, coverage_amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Premium Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={quoteForm.premium_rate_pct}
                    onChange={(e) => handleRateChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-black uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Premium Amount (₦) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={quoteForm.premium}
                    onChange={(e) => handlePremiumChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-teal-500/60 bg-teal-50/40 dark:bg-teal-950/30 font-black text-teal-700 dark:text-teal-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-black uppercase text-slate-600 dark:text-slate-300 mb-1.5">
                  Covered Perils
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_PERILS.map((peril) => {
                    const selected = quoteForm.coverage_types.includes(peril);
                    return (
                      <button
                        key={peril}
                        type="button"
                        onClick={() => togglePeril(peril)}
                        className={`px-3 py-1.5 rounded-xl font-bold border transition cursor-pointer ${
                          selected
                            ? "bg-teal-600 text-white border-teal-600"
                            : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {peril}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-black uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Coverage Duration (Days)
                </label>
                <input
                  type="number"
                  min="7"
                  value={quoteForm.duration_days}
                  onChange={(e) => setQuoteForm({ ...quoteForm, duration_days: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-black uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Deductible &amp; Underwriting Terms
                </label>
                <textarea
                  rows={3}
                  value={quoteForm.terms}
                  onChange={(e) => setQuoteForm({ ...quoteForm, terms: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setQuoteTarget(null)}
                  className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="flex-1 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-black uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                >
                  {submittingQuote ? "Submitting..." : "Send Underwriting Quote"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POLICY CERTIFICATE MODAL */}
      {certificatePolicy && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 rounded-3xl max-w-lg w-full p-6 border-2 border-teal-500/40 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-teal-600 dark:text-teal-400">
                    e-NWR Commodity Insurance Certificate
                  </p>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {certificatePolicy.policy_number || certificatePolicy.policy_id}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCertificatePolicy(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-900">
                <span className="text-slate-500">e-NWR Reference</span>
                <span className="font-mono font-black text-teal-600 dark:text-teal-400">
                  {certificatePolicy.nwr_number}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-900">
                <span className="text-slate-500">Policyholder</span>
                <span className="font-bold text-slate-900 dark:text-white">{certificatePolicy.holder_name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-900">
                <span className="text-slate-500">Insured Produce</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {certificatePolicy.crop} • {certificatePolicy.quantity_mt} MT ({certificatePolicy.grade})
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-900">
                <span className="text-slate-500">Storage Custodian</span>
                <span className="font-bold text-slate-900 dark:text-white">{certificatePolicy.storage_name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-900">
                <span className="text-slate-500">Sum Insured</span>
                <span className="font-black text-slate-900 dark:text-white">
                  ₦{Number(certificatePolicy.coverage_amount || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-900">
                <span className="text-slate-500">Premium Settled</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400">
                  ₦{Number(certificatePolicy.premium_amount || 0).toLocaleString()}
                </span>
              </div>
              <div className="pt-1">
                <span className="text-slate-500 block mb-1">Terms</span>
                <p className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                  {certificatePolicy.terms || "Standard e-NWR all-risk storage protection."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CLAIM REVIEW MODAL */}
      {reviewClaimTarget && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Adjuster Claim Settlement
                </h3>
                <p className="text-xs text-slate-500">
                  {reviewClaimTarget.claim_number} • e-NWR {reviewClaimTarget.nwr_number}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewClaimTarget(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800 text-xs space-y-1">
              <p className="font-black text-rose-800 dark:text-rose-200">{reviewClaimTarget.incident_type}</p>
              <p className="text-slate-700 dark:text-slate-300">{reviewClaimTarget.description}</p>
              <p className="font-bold pt-1">
                Claimed: ₦{Number(reviewClaimTarget.claimed_amount || 0).toLocaleString()} (Max Cover: ₦
                {Number(reviewClaimTarget.coverage_amount || 0).toLocaleString()})
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-black uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Approved Payout Amount (₦)
                </label>
                <input
                  type="number"
                  min="1"
                  max={reviewClaimTarget.coverage_amount || undefined}
                  value={claimDecisionForm.approved_amount}
                  onChange={(e) =>
                    setClaimDecisionForm({ ...claimDecisionForm, approved_amount: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-black uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Adjuster / Underwriting Notes
                </label>
                <textarea
                  rows={3}
                  value={claimDecisionForm.review_notes}
                  onChange={(e) =>
                    setClaimDecisionForm({ ...claimDecisionForm, review_notes: e.target.value })
                  }
                  placeholder="Verification remarks for payout or rejection..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-medium text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={submittingClaimDecision}
                onClick={() => handleReviewClaim("reject")}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Reject Claim
              </button>
              <button
                type="button"
                disabled={submittingClaimDecision}
                onClick={() => handleReviewClaim("approve")}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {submittingClaimDecision ? "Processing..." : "Approve & Pay Claim"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
