"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Warehouse,
  Package,
  RefreshCw,
  Search,
  MapPin,
  ShieldCheck,
  Tag,
  Phone,
  Mail,
  CheckCircle2,
  X,
  Pencil,
  Trash2,
  ArrowUpRight,
  Layers,
  FileCheck2,
  Droplets,
  Building2,
} from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/Button";

export default function SalesStorageInventoryPage() {
  const [storages, setStorages] = useState([]);
  const [storageRecords, setStorageRecords] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState("records"); // "records" | "listings"
  const [selectedFacilityId, setSelectedFacilityId] = useState("all");
  const [selectedCommodity, setSelectedCommodity] = useState("all");
  const [listedStatusFilter, setListedStatusFilter] = useState("all"); // all | unlisted | listed
  const [searchQuery, setSearchQuery] = useState("");

  // List for Sale Modal
  const [listModalRecord, setListModalRecord] = useState(null);
  const [listForm, setListForm] = useState({
    price_per_unit: "",
    quantity_mt: "",
    measuring_scale: "Tons",
    grade: "Grade A",
  });
  const [submittingList, setSubmittingList] = useState(false);

  // Edit Listing Modal
  const [editListingModal, setEditListingModal] = useState(null);
  const [editForm, setEditForm] = useState({ price_per_unit: "", quantity: "" });
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const fetchAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [storagesRes, recordsRes, listingsRes] = await Promise.all([
        fetch("/api/proxy/pipeline/sales/storages", { cache: "no-store" }),
        fetch("/api/proxy/pipeline/sales/storage-records", { cache: "no-store" }),
        fetch("/api/proxy/pipeline/warehouse/inventory", { cache: "no-store" }),
      ]);

      const [storagesJson, recordsJson, listingsJson] = await Promise.all([
        storagesRes.json().catch(() => ({})),
        recordsRes.json().catch(() => ({})),
        listingsRes.json().catch(() => ({})),
      ]);

      if (storagesJson.success) setStorages(storagesJson.data || []);
      if (recordsJson.success) setStorageRecords(recordsJson.data || []);
      if (listingsJson.success) setListings(listingsJson.data || []);
    } catch (err) {
      console.error("Failed to fetch storage inventory:", err);
      toast.error("Failed to load registered storage records");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const kpis = useMemo(() => {
    const totalStoredMt = storageRecords.reduce(
      (sum, r) => sum + (parseFloat(r.stored_quantity_mt) || 0),
      0
    );
    const totalListedMt = listings.reduce((sum, l) => {
      let qty = parseFloat(l.quantity) || 0;
      if (String(l.measuring_scale || "").toLowerCase() === "kg") qty /= 1000;
      if (String(l.measuring_scale || "").toLowerCase() === "g") qty /= 1000000;
      return sum + qty;
    }, 0);
    const totalListedValue = listings.reduce(
      (sum, l) => sum + (parseFloat(l.quantity) || 0) * (parseFloat(l.price_per_unit) || 0),
      0
    );
    const readyToListMt = storageRecords.reduce(
      (sum, r) => sum + (parseFloat(r.available_to_list_mt) || 0),
      0
    );

    return {
      storagesCount: storages.length,
      totalStoredMt: totalStoredMt.toFixed(2),
      totalListedMt: totalListedMt.toFixed(2),
      totalListedValue,
      readyToListMt: readyToListMt.toFixed(2),
    };
  }, [storages, storageRecords, listings]);

  const commodityOptions = useMemo(() => {
    const set = new Set();
    storageRecords.forEach((r) => r.commodity && set.add(r.commodity));
    listings.forEach((l) => l.commodity && set.add(l.commodity));
    return Array.from(set);
  }, [storageRecords, listings]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return storageRecords.filter((rec) => {
      if (selectedFacilityId !== "all" && String(rec.facility_id) !== String(selectedFacilityId)) {
        return false;
      }
      if (
        selectedCommodity !== "all" &&
        String(rec.commodity || "").toLowerCase() !== selectedCommodity.toLowerCase()
      ) {
        return false;
      }
      if (listedStatusFilter === "listed" && !rec.is_listed) return false;
      if (listedStatusFilter === "unlisted" && rec.is_listed && rec.available_to_list_mt <= 0) {
        return false;
      }
      if (q) {
        const hay = [
          rec.batch_number,
          rec.nwr_number,
          rec.commodity,
          rec.variety,
          rec.storage_name,
          rec.storage_location,
          rec.producer_name,
          rec.cluster_name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [storageRecords, selectedFacilityId, selectedCommodity, listedStatusFilter, searchQuery]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (selectedFacilityId !== "all" && String(item.facility_id) !== String(selectedFacilityId)) {
        return false;
      }
      if (
        selectedCommodity !== "all" &&
        String(item.commodity || "").toLowerCase() !== selectedCommodity.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = [
          item.commodity,
          item.variety,
          item.storage_name,
          item.warehouse_name,
          item.storage_location,
          item.nwr_number,
          item.batch_number,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, selectedFacilityId, selectedCommodity, searchQuery]);

  const openListModal = (rec) => {
    setListModalRecord(rec);
    setListForm({
      price_per_unit: rec.listed_price_per_unit ? String(rec.listed_price_per_unit) : "",
      quantity_mt: rec.is_listed
        ? String(rec.listed_quantity_mt || rec.stored_quantity_mt)
        : String(rec.stored_quantity_mt || ""),
      measuring_scale: rec.listed_measuring_scale || "Tons",
      grade: rec.grade || "Grade A",
    });
  };

  const handleListSubmit = async (e) => {
    e.preventDefault();
    if (!listModalRecord) return;
    const price = parseFloat(listForm.price_per_unit);
    const qty = parseFloat(listForm.quantity_mt);
    if (!price || price <= 0) return toast.error("Please enter a valid selling price per ton/unit");
    if (!qty || qty <= 0 || qty > listModalRecord.stored_quantity_mt + 0.01) {
      return toast.error(`Quantity must be between 0.01 and ${listModalRecord.stored_quantity_mt} MT`);
    }

    setSubmittingList(true);
    try {
      const res = await fetch("/api/proxy/pipeline/sales/storage-records/list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batch_id: listModalRecord.batch_id,
          storage_ticket_id: listModalRecord.storage_ticket_id,
          price_per_unit: price,
          quantity_mt: qty,
          measuring_scale: listForm.measuring_scale,
          grade: listForm.grade,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || "Produce listed for Buyer Marketplace!");
        setListModalRecord(null);
        fetchAllData(true);
      } else {
        toast.error(data.error || "Failed to publish listing");
      }
    } catch {
      toast.error("Network error publishing listing");
    } finally {
      setSubmittingList(false);
    }
  };

  const openEditModal = (listing) => {
    setEditListingModal(listing);
    setEditForm({
      price_per_unit: String(listing.price_per_unit || ""),
      quantity: String(listing.quantity || ""),
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editListingModal) return;
    setSubmittingEdit(true);
    try {
      const res = await fetch(`/api/proxy/pipeline/sales/listings/${editListingModal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price_per_unit: parseFloat(editForm.price_per_unit),
          quantity: parseFloat(editForm.quantity),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Listing updated successfully");
        setEditListingModal(null);
        fetchAllData(true);
      } else {
        toast.error(data.error || "Failed to update listing");
      }
    } catch {
      toast.error("Network error updating listing");
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleUnlist = async (id, commodityName) => {
    if (!confirm(`Remove ${commodityName || "this produce"} from the active Buyer Marketplace?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/proxy/pipeline/sales/listings/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Listing removed from Buyer Marketplace");
        fetchAllData(true);
      } else {
        toast.error(data.error || "Failed to remove listing");
      }
    } catch {
      toast.error("Network error removing listing");
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto py-2 animate-in fade-in duration-300">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-emerald-950/40 border border-slate-800/80 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Direct Multi-Storage Registry • Live e-NWR Inventory
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Storage <span className="text-amber-400">Inventory &amp; Listings</span>
            </h1>
            <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
              Inspect verified e-NWR commodity holdings across all registered storage facilities, set selling prices, and publish directly to Buyers &amp; Exporters.
            </p>
          </div>

          <Button
            onClick={() => fetchAllData(true)}
            disabled={refreshing}
            className="bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-xs px-4 py-3 rounded-2xl flex items-center gap-2 self-start lg:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-amber-400" : ""}`} />
            <span>Sync All Storages</span>
          </Button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="rounded-3xl bg-slate-900/90 border border-blue-500/30 p-6 shadow-xl">
          <div className="flex justify-between items-start mb-3">
            <div className="p-3 rounded-2xl bg-blue-500/15 text-blue-400 border border-blue-500/30">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
              Verified Nodes
            </span>
          </div>
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Registered Storages</p>
          <h3 className="text-3xl font-black text-white mt-1">{kpis.storagesCount}</h3>
          <p className="text-xs text-slate-400 mt-1.5">Active partner storage facilities</p>
        </div>

        <div className="rounded-3xl bg-slate-900/90 border border-emerald-500/30 p-6 shadow-xl">
          <div className="flex justify-between items-start mb-3">
            <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              e-NWR Verified
            </span>
          </div>
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Goods in Storage</p>
          <h3 className="text-3xl font-black text-white mt-1">
            {kpis.totalStoredMt} <span className="text-sm font-bold text-emerald-400">MT</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1.5">{storageRecords.length} certified e-NWR batches</p>
        </div>

        <div className="rounded-3xl bg-slate-900/90 border border-amber-500/30 p-6 shadow-xl">
          <div className="flex justify-between items-start mb-3">
            <div className="p-3 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
              <Tag className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
              Live on Market
            </span>
          </div>
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Listed for Sale</p>
          <h3 className="text-3xl font-black text-white mt-1">
            {kpis.totalListedMt} <span className="text-sm font-bold text-amber-400">MT</span>
          </h3>
          <p className="text-xs text-emerald-400 font-bold mt-1.5">
            Est. ₦{Number(kpis.totalListedValue || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-3xl bg-slate-900/90 border border-purple-500/30 p-6 shadow-xl">
          <div className="flex justify-between items-start mb-3">
            <div className="p-3 rounded-2xl bg-purple-500/15 text-purple-400 border border-purple-500/30">
              <Layers className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
              Unlisted Balance
            </span>
          </div>
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Ready to List</p>
          <h3 className="text-3xl font-black text-white mt-1">
            {kpis.readyToListMt} <span className="text-sm font-bold text-purple-400">MT</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1.5">Stored goods awaiting pricing</p>
        </div>
      </div>

      {/* Registered Storage Facilities Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <Warehouse className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                Registered Storage Facilities
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-slate-800 text-slate-300 border border-slate-700">
                {storages.length}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Select a storage facility below to filter its verified e-NWR goods and active marketplace listings.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {selectedFacilityId === "all" ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Viewing All Facilities</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setSelectedFacilityId("all")}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 transition cursor-pointer"
              >
                <span>
                  Filtered:{" "}
                  <strong className="text-white">
                    {storages.find((s) => String(s.id) === String(selectedFacilityId))?.name || "Facility"}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 pl-2 border-l border-emerald-500/30 text-amber-300 hover:text-amber-200">
                  <X className="w-3.5 h-3.5" />
                  <span>Show All</span>
                </span>
              </button>
            )}
          </div>
        </div>

        {storages.length === 0 ? (
          <div className="rounded-3xl bg-slate-900/50 border border-slate-800 p-10 text-center space-y-2">
            <Warehouse className="w-10 h-10 text-slate-600 mx-auto" />
            <h3 className="text-sm font-black text-slate-300">No Approved Storage Facilities Registered</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Verified partner storage hubs will appear here automatically once onboarded and approved.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-5 ${
              storages.length === 1
                ? "grid-cols-1 lg:grid-cols-2"
                : storages.length === 2
                ? "grid-cols-1 md:grid-cols-2"
                : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
            }`}
          >
            {storages.map((fac) => {
              const selected = String(selectedFacilityId) === String(fac.id);
              const thumbUrl = Array.isArray(fac.image) && fac.image.length > 0 ? fac.image[0] : null;
              const commodities = Array.isArray(fac.stored_commodities)
                ? fac.stored_commodities.filter(Boolean)
                : [];
              const utilPct = Math.min(100, Math.max(0, Number(fac.utilization_pct || 0)));

              return (
                <div
                  key={fac.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedFacilityId(selected ? "all" : fac.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedFacilityId(selected ? "all" : fac.id);
                    }
                  }}
                  className={`group rounded-3xl border p-5 sm:p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-4 ${
                    selected
                      ? "bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 border-emerald-500 shadow-xl shadow-emerald-500/10 ring-1 ring-emerald-500/40"
                      : "bg-slate-900/85 border-slate-800 hover:border-slate-700 hover:bg-slate-900 shadow-lg"
                  }`}
                >
                  <div className="space-y-4">
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={fac.name}
                            className="w-12 h-12 rounded-2xl object-cover border border-slate-700/80 shrink-0"
                          />
                        ) : (
                          <div
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center border shrink-0 transition-colors ${
                              selected
                                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                                : "bg-amber-500/10 text-amber-400 border-amber-500/25 group-hover:bg-amber-500/20"
                            }`}
                          >
                            <Warehouse className="w-5 h-5" />
                          </div>
                        )}

                        <div className="min-w-0">
                          <span className="inline-block text-[10px] font-black uppercase tracking-wider text-emerald-400">
                            {fac.storage_type || "Storage Facility"}
                          </span>
                          <h3 className="text-base sm:text-lg font-black text-white tracking-tight truncate mt-0.5">
                            {fac.name}
                          </h3>
                          <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                            <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span className="truncate">{fac.location || fac.state || "Nigeria"}</span>
                          </p>
                        </div>
                      </div>

                      {selected ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-slate-950 shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Selected</span>
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-800/90 text-slate-400 border border-slate-700 group-hover:border-emerald-500/40 group-hover:text-emerald-300 transition shrink-0">
                          Inspect
                        </span>
                      )}
                    </div>

                    {/* Capacity Utilization Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-semibold">
                          Capacity: <strong className="text-slate-200">{Number(fac.total_capacity_mt || 0).toLocaleString()} MT</strong>
                        </span>
                        <span className="font-black text-emerald-400">{utilPct}% Utilized</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                          style={{ width: `${utilPct}%` }}
                        />
                      </div>
                    </div>

                    {/* 3-Column Metrics Strip */}
                    <div className="grid grid-cols-3 gap-2.5 bg-slate-950/60 rounded-2xl p-3 border border-slate-800/80">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          Stored (e-NWR)
                        </p>
                        <p className="text-sm font-black text-emerald-400 mt-0.5">
                          {Number(fac.stored_volume_mt || 0).toLocaleString()} MT
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {fac.stored_batches_count || 0} {Number(fac.stored_batches_count) === 1 ? "batch" : "batches"}
                        </p>
                      </div>
                      <div className="border-x border-slate-800/80 px-2.5">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          Listed
                        </p>
                        <p className="text-sm font-black text-amber-400 mt-0.5">
                          {Number(fac.listed_volume_mt || 0).toLocaleString()} MT
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {fac.listed_count || 0} active
                        </p>
                      </div>
                      <div className="pl-1">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          Unlisted
                        </p>
                        <p className="text-sm font-black text-purple-300 mt-0.5">
                          {Number(fac.unlisted_volume_mt || 0).toLocaleString()} MT
                        </p>
                        <p className="text-[10px] text-slate-500">Ready to price</p>
                      </div>
                    </div>
                  </div>

                  {/* Footer: Commodity Tags & Operator Contact */}
                  <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {commodities.length > 0 ? (
                        commodities.map((c) => (
                          <span
                            key={c}
                            className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-200 border border-slate-700 font-bold text-[10px]"
                          >
                            {c}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-500 italic">No active crops stored</span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-slate-400">
                      {fac.operator_phone && (
                        <a
                          href={`tel:${fac.operator_phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 hover:text-emerald-400 transition"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{fac.operator_phone}</span>
                        </a>
                      )}
                      {fac.operator_email && (
                        <a
                          href={`mailto:${fac.operator_email}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 hover:text-blue-400 transition truncate max-w-[160px]"
                        >
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{fac.operator_email}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tabs + Filters Bar */}
      <div className="bg-slate-900/70 p-4 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("records")}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer ${
                activeTab === "records"
                  ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20"
                  : "bg-slate-800/80 text-slate-400 hover:text-white"
              }`}
            >
              Goods in Storage ({filteredRecords.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("listings")}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer ${
                activeTab === "listings"
                  ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20"
                  : "bg-slate-800/80 text-slate-400 hover:text-white"
              }`}
            >
              Published on Marketplace ({filteredListings.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab === "records" && (
              <select
                value={listedStatusFilter}
                onChange={(e) => setListedStatusFilter(e.target.value)}
                className="bg-slate-800 text-slate-200 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500"
              >
                <option value="all">All Statuses</option>
                <option value="unlisted">Not Yet Listed</option>
                <option value="listed">Already Listed</option>
              </select>
            )}

            <select
              value={selectedCommodity}
              onChange={(e) => setSelectedCommodity(e.target.value)}
              className="bg-slate-800 text-slate-200 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Commodities</option>
              {commodityOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search e-NWR, batch, crop, storage..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-800/80 border border-slate-700 focus:border-amber-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="py-24 text-center rounded-3xl bg-slate-900/40 border border-slate-800">
          <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto mb-3" />
          <p className="text-slate-400 text-sm font-bold">Synchronizing Storage Inventory &amp; e-NWR Records...</p>
        </div>
      ) : activeTab === "records" ? (
        filteredRecords.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRecords.map((rec) => (
              <div
                key={rec.storage_ticket_id || rec.batch_id}
                className="rounded-3xl bg-slate-900/85 border border-slate-800 hover:border-emerald-500/40 p-6 shadow-xl flex flex-col justify-between space-y-5 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-black px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {rec.nwr_number}
                      </span>
                      {rec.is_insured && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg bg-teal-500/15 text-teal-300 border border-teal-500/30">
                          <ShieldCheck className="w-3 h-3" /> Insured
                        </span>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                        rec.is_listed
                          ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                          : "bg-slate-800 text-slate-300 border border-slate-700"
                      }`}
                    >
                      {rec.is_listed ? "Listed" : "Unlisted"}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-2xl font-black text-white">
                      {rec.commodity}
                      {rec.variety ? (
                        <span className="text-xs font-semibold text-slate-400 ml-2">({rec.variety})</span>
                      ) : null}
                    </h3>
                    <p className="text-xs text-slate-400 font-semibold mt-1 flex items-center gap-1.5">
                      <Warehouse className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{rec.storage_name}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="truncate">{rec.storage_location || rec.storage_state || "Verified Facility"}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-500">Stored</p>
                      <p className="font-black text-white">{rec.stored_quantity_mt} MT</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-500">Grade</p>
                      <p className="font-bold text-slate-200">{rec.grade || "Grade A"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-500">Moisture</p>
                      <p className="font-bold text-sky-400 flex items-center gap-1">
                        <Droplets className="w-3 h-3" /> {rec.moisture_pct || 12.5}%
                      </p>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-800/80">
                    <span>Producer: <strong className="text-slate-200">{rec.producer_name}</strong></span>
                    <span className="font-mono text-slate-500">{rec.batch_number}</span>
                  </div>

                  {rec.storage_operator_phone && (
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <a href={`tel:${rec.storage_operator_phone}`} className="inline-flex items-center gap-1 hover:text-emerald-400">
                        <Phone className="w-3 h-3" /> {rec.storage_operator_phone}
                      </a>
                      {rec.storage_operator_email && (
                        <a href={`mailto:${rec.storage_operator_email}`} className="inline-flex items-center gap-1 hover:text-blue-400 truncate">
                          <Mail className="w-3 h-3" /> {rec.storage_operator_email}
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-500">
                      {rec.is_listed ? "Listed Price" : "Status"}
                    </p>
                    <p className="text-sm font-black text-amber-400">
                      {rec.is_listed && rec.listed_price_per_unit
                        ? `₦${Number(rec.listed_price_per_unit).toLocaleString()} / MT (${rec.listed_quantity_mt} MT)`
                        : "Ready for Pricing"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openListModal(rec)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition cursor-pointer ${
                      rec.is_listed
                        ? "bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20"
                    }`}
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>{rec.is_listed ? "Update Listing" : "List for Sale"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl bg-slate-900/50 border border-slate-800 p-16 text-center space-y-3">
            <Package className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-lg font-black text-slate-300">No Verified e-NWR Storage Records Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Once a storage facility verifies incoming harvest deliveries and issues an Electronic Warehouse Receipt (e-NWR), those goods appear here automatically for sales listing.
            </p>
          </div>
        )
      ) : filteredListings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredListings.map((item) => {
            const qtyNum = parseFloat(item.quantity) || 0;
            const priceNum = parseFloat(item.price_per_unit) || 0;
            return (
              <div
                key={item.id}
                className="rounded-3xl bg-slate-900/85 border border-slate-800 hover:border-amber-500/40 p-6 shadow-xl flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.nwr_number && (
                        <span className="font-mono text-[10px] font-black px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          {item.nwr_number}
                        </span>
                      )}
                      {item.is_insured && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg bg-teal-500/15 text-teal-300 border border-teal-500/30">
                          <ShieldCheck className="w-3 h-3" /> Insured
                        </span>
                      )}
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-slate-800 text-slate-300 border border-slate-700">
                      {item.grade || "Grade A"}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-2xl font-black text-white">{item.commodity}</h3>
                    <p className="text-xs text-amber-400 font-bold flex items-center gap-1.5 mt-1 truncate">
                      <Warehouse className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.storage_name || item.warehouse_name}</span>
                    </p>
                    {item.storage_location && (
                      <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.storage_location}</span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800 text-xs">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-500">Selling Price</p>
                      <p className="font-black text-white mt-0.5">
                        ₦{priceNum.toLocaleString()}{" "}
                        <span className="text-[10px] text-slate-400">/ {item.measuring_scale || "Tons"}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase text-slate-500">Available Stock</p>
                      <p className="font-black text-emerald-400 mt-0.5">
                        {qtyNum.toLocaleString()} {item.measuring_scale || "Tons"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Price / Qty</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnlist(item.id, item.commodity)}
                    className="py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Unlist</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl bg-slate-900/50 border border-slate-800 p-16 text-center space-y-3">
          <Tag className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-black text-slate-300">No Active Marketplace Listings</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Switch to &ldquo;Goods in Storage&rdquo; and click &ldquo;List for Sale&rdquo; on any verified e-NWR batch to publish it to Buyers &amp; Exporters.
          </p>
        </div>
      )}

      {/* LIST STORAGE PRODUCE MODAL */}
      {listModalRecord && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-800 shadow-2xl space-y-5 text-white">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-black">Publish Storage Produce to Buyers</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {listModalRecord.commodity} • {listModalRecord.storage_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setListModalRecord(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">e-NWR Certificate:</span>
                <span className="font-mono font-bold text-emerald-400">{listModalRecord.nwr_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Storage Location:</span>
                <span className="font-bold text-slate-200">{listModalRecord.storage_location || "Verified Facility"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Verified Stored Volume:</span>
                <span className="font-bold text-white">{listModalRecord.stored_quantity_mt} MT</span>
              </div>
            </div>

            <form onSubmit={handleListSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                  Selling Price Per Unit (₦) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={listForm.price_per_unit}
                  onChange={(e) => setListForm({ ...listForm, price_per_unit: e.target.value })}
                  placeholder="e.g. 480000"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                    Quantity to List (Max {listModalRecord.stored_quantity_mt} MT) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={listModalRecord.stored_quantity_mt}
                    required
                    value={listForm.quantity_mt}
                    onChange={(e) => setListForm({ ...listForm, quantity_mt: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                    Quality Grade
                  </label>
                  <input
                    type="text"
                    value={listForm.grade}
                    onChange={(e) => setListForm({ ...listForm, grade: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  onClick={() => setListModalRecord(null)}
                  variant="ghost"
                  className="flex-1 bg-slate-800 text-slate-300 font-bold py-3 rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingList}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3 rounded-xl text-xs uppercase tracking-wider"
                >
                  {submittingList ? "Publishing..." : "Publish to Marketplace"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT LISTING MODAL */}
      {editListingModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-800 shadow-2xl space-y-5 text-white">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 className="text-lg font-black">Update Marketplace Listing</h3>
              <button
                type="button"
                onClick={() => setEditListingModal(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                  Price Per {editListingModal.measuring_scale || "Ton"} (₦)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editForm.price_per_unit}
                  onChange={(e) => setEditForm({ ...editForm, price_per_unit: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-xs font-bold text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                  Available Quantity ({editListingModal.measuring_scale || "Tons"})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={editForm.quantity}
                  onChange={(e) => setEditForm({ ...editForm, quantity: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-xs font-bold text-white"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  onClick={() => setEditListingModal(null)}
                  variant="ghost"
                  className="flex-1 bg-slate-800 text-slate-300 font-bold py-3 rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingEdit}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black py-3 rounded-xl text-xs uppercase"
                >
                  {submittingEdit ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
