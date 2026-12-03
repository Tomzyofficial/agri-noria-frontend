"use client";
import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import {
  Loader2, Search, MapPin, Phone, UserCircle2, ArrowRight,
  UserPlus, X, CheckCircle2, ShieldCheck, FileSpreadsheet, Download, UploadCloud, Users,
  KeyRound, Copy, History, RotateCcw, RefreshCw, AlertTriangle, AlertCircle,
  ChevronDown, ChevronUp, Clock, Printer
} from "lucide-react";
import { toast } from "react-toastify";
import * as XLSX from "xlsx";
import { FaSeedling } from "react-icons/fa";

const SAMPLE_CSV_COLUMNS = [
  { key: "entity_role", label: "entity_role", required: true, note: "farmer | field officer | agronomist | cluster" },
  { key: "fname", label: "fname", required: true, note: "First name" },
  { key: "lname", label: "lname", required: true, note: "Last name" },
  { key: "phone", label: "phone", required: true, note: "Phone number (e.g. 08012345678)" },
  { key: "email", label: "email", required: false, note: "Email for login credentials" },
  { key: "nin", label: "nin", required: false, note: "11-digit National ID (optional)" },
  { key: "commodity", label: "commodity", required: false, note: "Crop for farmers/clusters (e.g. Cassava, Maize)" },
  { key: "farm_size_hectares", label: "farm_size_hectares", required: false, note: "Farm/cluster area in hectares (numeric)" },
  { key: "membership_number", label: "membership_number", required: false, note: "Institution/Coop ID (e.g. COOP-001)" },
  { key: "cluster_name", label: "cluster_name", required: false, note: "Required when entity_role is cluster" },
  { key: "region", label: "region", required: false, note: "State or region (e.g. Kaduna, Ogun)" },
];

const SAMPLE_CSV_ROWS = [
  {
    entity_role: "farmer",
    fname: "Chukwuemeka",
    lname: "Okafor",
    phone: "08012345678",
    email: "c.okafor@example.com",
    nin: "12345678901",
    commodity: "Cassava",
    farm_size_hectares: "3.5",
    membership_number: "COOP-001",
    cluster_name: "",
    region: "Ogun",
  },
  {
    entity_role: "farmer",
    fname: "Amina",
    lname: "Bello",
    phone: "08023456789",
    email: "amina.bello@example.com",
    nin: "23456789012",
    commodity: "Maize",
    farm_size_hectares: "2.0",
    membership_number: "COOP-002",
    cluster_name: "",
    region: "Kaduna",
  },
  {
    entity_role: "field officer",
    fname: "Ibrahim",
    lname: "Musa",
    phone: "08034567890",
    email: "ibrahim.musa@example.com",
    nin: "34567890123",
    commodity: "",
    farm_size_hectares: "",
    membership_number: "FO-001",
    cluster_name: "",
    region: "Kano",
  },
  {
    entity_role: "agronomist",
    fname: "Grace",
    lname: "Adeyemi",
    phone: "08045678901",
    email: "grace.adeyemi@example.com",
    nin: "45678901234",
    commodity: "",
    farm_size_hectares: "",
    membership_number: "AGRO-001",
    cluster_name: "",
    region: "Oyo",
  },
  {
    entity_role: "cluster",
    fname: "Sadiq",
    lname: "Yusuf",
    phone: "08056789012",
    email: "sadiq.yusuf@example.com",
    nin: "56789012345",
    commodity: "Maize",
    farm_size_hectares: "25.0",
    membership_number: "CL-001",
    cluster_name: "Kaduna Maize Cluster",
    region: "Kaduna",
  },
];

function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function escapeCsvCell(val) {
  const str = val === null || val === undefined ? "" : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeCsvMemberRole(rawRole) {
  const r = String(rawRole || "farmer").toLowerCase().trim();
  if (r === "cluster" || r === "cluster supervisor" || r === "cluster_supervisor") return "cluster";
  if (r === "field officer" || r === "field_officer" || r === "extension officer") return "field officer";
  if (r === "agronomist") return "agronomist";
  return "farmer";
}

export default function FarmersRegistryPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTab, setActiveTab] = useState("single"); // "single" | "bulk"
  const [submitting, setSubmitting] = useState(false);
  const [createdFarmerCreds, setCreatedFarmerCreds] = useState(null);
  const [bulkImportResults, setBulkImportResults] = useState(null);

  // Background Queue & Batch Tracking state
  const [importJobs, setImportJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [activeTrackingJob, setActiveTrackingJob] = useState(null);
  const [expandedJobErrors, setExpandedJobErrors] = useState({});
  const [retryingJobId, setRetryingJobId] = useState(null);
  const [rollingBackJobId, setRollingBackJobId] = useState(null);

  // Multi-role Onboarding & Directory Filter
  const [directoryTab, setDirectoryTab] = useState("independent"); // "independent" | "onboarded"
  const [independentFarmers, setIndependentFarmers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("all"); // "all" | "farmer" | "field officer" | "agronomist" | "cluster"
  const [form, setForm] = useState({
    entity_role: "farmer",
    fname: "",
    lname: "",
    phone: "",
    email: "",
    nin: "",
    commodity: "Cassava",
    farm_size_hectares: "2.5",
    membership_number: "",
    cluster_name: "",
    region: "",
  });

  // Bulk CSV state
  const [csvPreview, setCsvPreview] = useState([]);
  const [csvFileName, setCsvFileName] = useState("");
  const [accountType, setAccountType] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Check user role for contextual headers
      fetch("/api/proxy/auth/verify-vendor")
        .then(r => r.json())
        .then(d => { if (d?.authenticated) setAccountType(d.role?.toLowerCase() || ""); })
        .catch(() => { });

      const res = await fetch("/api/proxy/admin/institution/members");
      const json = await res.json();
      if (json.success) {
        const myList = Array.isArray(json.myMembers)
          ? json.myMembers
          : (Array.isArray(json.data) ? json.data : []);
        const independentList = Array.isArray(json.independentFarmers)
          ? json.independentFarmers
          : [];
        setData(myList);
        setIndependentFarmers(independentList);
      }
    } catch (error) {
      console.error("Failed to load farmers:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Fetch all import jobs for queue & history
  const fetchImportJobs = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const res = await fetch("/api/proxy/admin/institution/members/import-jobs");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setImportJobs(json.data);
        // Automatically track any running or queued jobs
        const active = json.data.find(j => ["queued", "processing"].includes(j.status));
        if (active) {
          setActiveTrackingJob(prev => {
            if (prev && ["queued", "processing"].includes(prev.status)) return prev;
            return active;
          });
        }
      }
    } catch (err) {
      console.warn("Failed to fetch import jobs:", err);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    fetchImportJobs();
  }, [fetchImportJobs]);

  // Real-time polling for active background job (no screen freeze!)
  useEffect(() => {
    if (!activeTrackingJob || !["queued", "processing"].includes(activeTrackingJob.status)) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/proxy/admin/institution/members/import-jobs/${activeTrackingJob.id}`);
        const json = await res.json();
        if (json.success && json.data) {
          setActiveTrackingJob(json.data);

          // When job reaches terminal status, sync members & notify
          if (["completed", "partially_failed", "failed", "rolled_back"].includes(json.data.status)) {
            fetchData();
            fetchImportJobs();
            if (json.data.status === "completed") {
              toast.success(`Batch import complete: ${json.data.success_count} farmers imported!`);
            } else if (json.data.status === "partially_failed") {
              toast.warn(`Batch import completed with errors: ${json.data.success_count} succeeded, ${json.data.failed_count} failed.`);
            } else if (json.data.status === "failed") {
              toast.error(`Batch import failed: ${json.data.failed_count} records failed.`);
            }
          }
        }
      } catch (err) {
        console.warn("Error polling import job:", err);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [activeTrackingJob?.id, activeTrackingJob?.status, fetchData, fetchImportJobs]);

  // Rollback a batch import (Administrative safety feature to undo accidental uploads)
  const handleRollbackBatch = async (job) => {
    const confirmMsg = `⚠️ ROLLBACK CONFIRMATION\n\nBatch File: "${job.file_name}"\n\nAre you sure you want to undo/rollback this batch?\n\n• All ${job.success_count || 0} farmer memberships linked to your organization in this batch will be unlinked.\n• New farmer login accounts created during this batch will be removed.\n\nUse this option if you accidentally uploaded the wrong spreadsheet or need to reverse this import.\n\nDo you want to proceed with the rollback?`;
    if (!window.confirm(confirmMsg)) return;

    setRollingBackJobId(job.id);
    try {
      const res = await fetch(`/api/proxy/admin/institution/members/import-jobs/${job.id}/rollback`, {
        method: "POST"
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message || "Batch successfully rolled back!");
        fetchData();
        fetchImportJobs();
        if (activeTrackingJob?.id === job.id) {
          setActiveTrackingJob(prev => prev ? { ...prev, status: "rolled_back" } : null);
        }
      } else {
        toast.error(json.error || "Failed to rollback batch");
      }
    } catch {
      toast.error("Network error rolling back batch");
    } finally {
      setRollingBackJobId(null);
    }
  };

  // Retry failed records in background queue
  const handleRetryFailed = async (job) => {
    setRetryingJobId(job.id);
    try {
      const res = await fetch(`/api/proxy/admin/institution/members/import-jobs/${job.id}/retry`, {
        method: "POST"
      });
      const json = await res.json();
      if (json.success) {
        toast.info(json.message || `Queued retry for ${json.count} failed records in background!`);
        setActiveTrackingJob({
          id: json.retryJobId,
          file_name: `Retry: ${job.file_name}`,
          status: "queued",
          total_count: json.count,
          processed_count: 0,
          success_count: 0,
          failed_count: 0,
        });
        fetchImportJobs();
      } else {
        toast.error(json.error || "Failed to retry records");
      }
    } catch {
      toast.error("Network error during retry");
    } finally {
      setRetryingJobId(null);
    }
  };

  const handleCopy = (text, label = "Copied to clipboard!") => {
    navigator.clipboard.writeText(text);
    toast.success(label);
  };

  const handleDownloadCredentialsCsv = (credentials) => {
    if (!credentials || credentials.length === 0) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const headers = "Name,Phone,Email,Temporary Password,Membership Number,Commodity,Ecosystem Farmer Route\n";
    const rows = credentials.map(c =>
      `"${c.name || ''}","${c.phone || ''}","${c.email || ''}","${c.tempPassword || ''}","${c.membership_number || ''}","${c.commodity || ''}","${origin}/ecosystem/farmer"`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `agri_noria_farmer_credentials_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadCredentialsExcel = (credentials) => {
    if (!credentials || credentials.length === 0) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const rows = credentials.map(c => ({
      "Name": c.name || "",
      "Phone": c.phone || "",
      "Email": c.email || "",
      "Temporary Password": c.tempPassword || "",
      "Membership Number": c.membership_number || "",
      "Commodity": c.commodity || "",
      "Ecosystem Farmer Route": `${origin}/ecosystem/farmer`,
      "Sign In Link": `${origin}/auth/signin?redirect=/ecosystem/farmer`
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Farmer Credentials");
    XLSX.writeFile(wb, `agri_noria_farmer_credentials_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleAddSingleFarmer = async (e) => {
    e.preventDefault();
    if (!form.phone && !form.email) {
      toast.error("Phone number or Email is required for digital ID");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/proxy/admin/institution/onboard-entity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(json.message || "Member onboarded successfully!");
        if (json.isNewAccount && json.tempPassword) {
          setCreatedFarmerCreds({
            name: json.name || `${form.fname} ${form.lname}`.trim(),
            email: json.email || form.email,
            phone: json.phone || form.phone,
            tempPassword: json.tempPassword,
            role: json.role || form.entity_role,
            accountNumber: json.accountNumber,
            clusterAccountNumber: json.clusterAccountNumber,
          });
        }
        setShowAddModal(false);
        setDirectoryTab("onboarded");
        setForm({
          entity_role: "farmer",
          fname: "",
          lname: "",
          phone: "",
          email: "",
          nin: "",
          commodity: "Cassava",
          farm_size_hectares: "2.5",
          membership_number: "",
          cluster_name: "",
          region: "",
        });
        fetchData();
      } else {
        toast.error(json.error || "Failed to onboard member");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);

    // Decide by extension first: on Windows, .csv files are reported as "application/vnd.ms-excel",
    // and parsing them as Excel would strip leading zeros from phone numbers (08012... -> 8012...).
    const lowerName = file.name.toLowerCase();
    const isCsv = lowerName.endsWith(".csv");
    const isExcel = !isCsv && (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls") || file.type.includes("sheet") || file.type.includes("excel"));

    if (isExcel) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const buffer = event.target?.result;
          const workbook = XLSX.read(buffer, { type: "array" });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

          if (!jsonData || jsonData.length === 0) {
            toast.error("Excel sheet is empty or has no data rows");
            return;
          }

          const parsedRows = jsonData.map((row) => {
            const getVal = (...keys) => {
              for (const k of keys) {
                const foundKey = Object.keys(row).find((rk) => {
                  const normKey = rk.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[\s-]+/g, "_");
                  return rk.trim().toLowerCase() === k.toLowerCase() || normKey === k.toLowerCase().replace(/[\s-]+/g, "_");
                });
                if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null) {
                  return String(row[foundKey]).trim();
                }
              }
              return "";
            };

            const entityRole = normalizeCsvMemberRole(
              getVal("entity_role", "role", "member_role", "entity role", "member role") || "farmer"
            );
            const rawCommodity = getVal("commodity", "crop", "produce");
            const rawHectares = getVal("farm_size_hectares", "farm_size", "hectares", "farm size", "total_hectares");

            return {
              entity_role: entityRole,
              fname: getVal("fname", "first_name", "firstname", "first name") || "Member",
              lname: getVal("lname", "last_name", "lastname", "last name", "surname") || "",
              phone: getVal("phone", "phone_number", "phonenumber", "telephone", "mobile") || "",
              email: getVal("email", "email_address", "emailaddress") || "",
              nin: getVal("nin", "national_id") || "",
              commodity: rawCommodity || (entityRole === "farmer" ? "Cassava" : ""),
              farm_size_hectares: rawHectares || (entityRole === "farmer" ? "2.0" : ""),
              membership_number: getVal("membership_number", "member_id", "member number", "id") || "",
              cluster_name: getVal("cluster_name", "cluster", "cluster name") || "",
              region: getVal("region", "state", "location") || "",
            };
          }).filter(r => r.phone || r.email || (r.fname && r.fname !== "Member"));

          if (parsedRows.length === 0) {
            toast.error("No valid member records found in Excel sheet");
            return;
          }

          setCsvPreview(parsedRows);
          toast.success(`Parsed ${parsedRows.length} member(s) from Excel sheet!`);
        } catch (err) {
          console.error("Error parsing Excel file:", err);
          toast.error("Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.");
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const text = event.target?.result;
          if (typeof text !== "string") return;

          const lines = text.split(/\r\n|\n/).filter(line => line.trim().length > 0);
          if (lines.length <= 1) {
            toast.error("CSV file is empty or missing headers");
            return;
          }

          const rawHeaders = parseCsvLine(lines[0]).map((h) =>
            h.replace(/^\uFEFF/, "").trim().toLowerCase()
          );
          const normHeaders = rawHeaders.map((h) => h.replace(/[\s-]+/g, "_"));
          const recognizedHeaderSet = new Set([
            "entity_role", "role", "member_role",
            "fname", "first_name", "firstname",
            "lname", "last_name", "lastname", "surname",
            "phone", "phone_number", "phonenumber", "telephone", "mobile",
            "email", "email_address", "emailaddress",
            "nin", "national_id",
            "commodity", "crop", "produce",
            "farm_size_hectares", "farm_size", "hectares", "total_hectares",
            "membership_number", "member_id",
            "cluster_name", "cluster",
            "region", "state", "location",
          ]);
          const hasRecognizedHeaders = normHeaders.some((h) => recognizedHeaderSet.has(h));
          const parsedRows = [];

          for (let i = 1; i < lines.length; i++) {
            const values = parseCsvLine(lines[i]);
            if (values.some((v) => v.length > 0)) {
              const rowObj = {};
              rawHeaders.forEach((header, index) => {
                const val = values[index] ?? "";
                rowObj[header] = val;
                rowObj[normHeaders[index]] = val;
              });

              const pickField = (...keys) => {
                for (const key of keys) {
                  const val = rowObj[key];
                  if (val !== undefined && val !== "") return val;
                }
                return "";
              };

              const entityRole = normalizeCsvMemberRole(
                pickField("entity_role", "role", "member_role") || "farmer"
              );
              const rawCommodity = pickField("commodity", "crop", "produce");
              const rawHectares = pickField("farm_size_hectares", "farm_size", "hectares", "total_hectares");

              const parsedRow = hasRecognizedHeaders
                ? {
                    entity_role: entityRole,
                    fname: pickField("fname", "first_name", "firstname") || "Member",
                    lname: pickField("lname", "last_name", "lastname", "surname") || "",
                    phone: pickField("phone", "phone_number", "phonenumber", "telephone", "mobile") || "",
                    email: pickField("email", "email_address", "emailaddress") || "",
                    nin: pickField("nin", "national_id") || "",
                    commodity: rawCommodity || (entityRole === "farmer" ? "Cassava" : ""),
                    farm_size_hectares: rawHectares || (entityRole === "farmer" ? "2.0" : ""),
                    membership_number: pickField("membership_number", "member_id") || "",
                    cluster_name: pickField("cluster_name", "cluster") || "",
                    region: pickField("region", "state", "location") || "",
                  }
                : {
                    entity_role: "farmer",
                    fname: values[0] || "Member",
                    lname: values[1] || "",
                    phone: values[2] || "",
                    email: values[3] || "",
                    nin: values[4] || "",
                    commodity: values[5] || "Cassava",
                    farm_size_hectares: values[6] || "2.0",
                    membership_number: values[7] || "",
                    cluster_name: values[8] || "",
                    region: values[9] || "",
                  };

              if (parsedRow.phone || parsedRow.email || (parsedRow.fname && parsedRow.fname !== "Member")) {
                parsedRows.push(parsedRow);
              }
            }
          }

          if (parsedRows.length === 0) {
            toast.error("No valid member records found in CSV");
            return;
          }

          setCsvPreview(parsedRows);
          toast.success(`Parsed ${parsedRows.length} member(s) from CSV.`);
        } catch (err) {
          console.error("Error parsing CSV:", err);
          toast.error("Failed to parse CSV file");
        }
      };
      reader.readAsText(file);
    }
  };

  const buildSampleCsvString = () => {
    const headerLine = SAMPLE_CSV_COLUMNS.map((col) => escapeCsvCell(col.label)).join(",");
    const rowLines = SAMPLE_CSV_ROWS.map((row) =>
      SAMPLE_CSV_COLUMNS.map((col) => escapeCsvCell(row[col.key] ?? "")).join(",")
    );
    return [headerLine, ...rowLines].join("\n");
  };

  const handleDownloadSampleExcel = () => {
    const ws = XLSX.utils.json_to_sheet(SAMPLE_CSV_ROWS);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Onboarding_Template");
    XLSX.writeFile(wb, "agri_noria_member_onboarding_sample.xlsx");
    toast.success("Sample Excel template downloaded!");
  };

  const handleDownloadSampleCsv = () => {
    const sample = buildSampleCsvString();
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "agri_noria_member_onboarding_sample.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Sample CSV template downloaded!");
  };

  const handlePrintSampleCsv = () => {
    const printWindow = window.open("", "_blank", "width=1024,height=768");
    if (!printWindow) {
      toast.error("Please allow pop-ups to print the sample CSV guide, or click Sample CSV to download.");
      return;
    }

    const csvText = buildSampleCsvString();
    const columnRowsHtml = SAMPLE_CSV_COLUMNS.map(
      (col) => `
        <tr>
          <td><code>${escapeHtml(col.label)}</code></td>
          <td>${col.required ? '<span class="badge req">Required</span>' : '<span class="badge opt">Optional</span>'}</td>
          <td>${escapeHtml(col.note)}</td>
        </tr>`
    ).join("");

    const sampleHeaderHtml = SAMPLE_CSV_COLUMNS.map((col) => `<th>${escapeHtml(col.label)}</th>`).join("");
    const sampleBodyHtml = SAMPLE_CSV_ROWS.map(
      (row) => `
        <tr>
          ${SAMPLE_CSV_COLUMNS.map((col) => `<td>${escapeHtml(row[col.key] || "—")}</td>`).join("")}
        </tr>`
    ).join("");

    printWindow.document.open();
    printWindow.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Agri-Noria Institutional Member &amp; Role Onboarding — Sample CSV Template</title>
    <style>
      body { font-family: Arial, Helvetica, sans-serif; color: #111827; padding: 28px; line-height: 1.45; }
      h1 { font-size: 20px; margin: 0 0 6px; }
      p.sub { color: #4b5563; font-size: 13px; margin: 0 0 20px; }
      h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: #1d4ed8; margin: 22px 0 8px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 12px; }
      th, td { border: 1px solid #d1d5db; padding: 7px 9px; text-align: left; vertical-align: top; }
      th { background: #f3f4f6; font-weight: 700; }
      code { background: #eef2ff; color: #1e40af; padding: 2px 5px; border-radius: 4px; font-family: Consolas, monospace; font-size: 11px; }
      .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 700; }
      .req { background: #dbeafe; color: #1d4ed8; }
      .opt { background: #f3f4f6; color: #4b5563; }
      pre { background: #0f172a; color: #e2e8f0; padding: 14px; border-radius: 8px; font-size: 11px; overflow-x: auto; white-space: pre-wrap; word-break: break-all; }
      @media print { body { padding: 12px; } }
    </style>
  </head>
  <body>
    <h1>Agri-Noria Institutional Member &amp; Role Onboarding — Sample CSV Template</h1>
    <p class="sub">Use these exact column headers when preparing your CSV or Excel file for bulk onboarding of Farmers, Field Officers, Agronomists, and Clusters.</p>

    <h2>1. CSV Column Structure</h2>
    <table>
      <thead>
        <tr>
          <th>Column Header</th>
          <th>Requirement</th>
          <th>Accepted Values / Notes</th>
        </tr>
      </thead>
      <tbody>${columnRowsHtml}</tbody>
    </table>

    <h2>2. Sample Member &amp; Role Rows</h2>
    <table>
      <thead>
        <tr>${sampleHeaderHtml}</tr>
      </thead>
      <tbody>${sampleBodyHtml}</tbody>
    </table>

    <h2>3. Raw CSV Format Preview</h2>
    <pre>${escapeHtml(csvText)}</pre>
  </body>
</html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const handleBulkSubmit = async () => {
    if (csvPreview.length === 0) {
      toast.error("No valid farmers found in file");
      return;
    }

    setSubmitting(true);
    try {
      const fileName = csvFileName || `Farmers_Batch_${new Date().toISOString().slice(0, 10)}`;
      const res = await fetch("/api/proxy/admin/institution/members/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmers: csvPreview,
          fileName
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setShowAddModal(false);
        setDirectoryTab("onboarded");
        setCsvPreview([]);
        setCsvFileName("");

        if (json.queued && json.jobId) {
          toast.info(`Batch upload queued in background (${json.totalCount} farmers). Your screen won't freeze!`);
          setActiveTrackingJob({
            id: json.jobId,
            file_name: fileName,
            status: "queued",
            total_count: json.totalCount,
            processed_count: 0,
            success_count: 0,
            failed_count: 0,
          });
          fetchImportJobs();
        } else {
          toast.success(json.message || "Bulk farmers imported successfully!");
          fetchData();
          if (json.credentials && json.credentials.length > 0) {
            setBulkImportResults({
              newCount: json.newCount || json.credentials.length,
              linkedCount: json.linkedCount || 0,
              credentials: json.credentials,
            });
          }
        }
      } else {
        toast.error(json.error || "Failed to process bulk import");
      }
    } catch {
      toast.error("Network error during bulk import");
    } finally {
      setSubmitting(false);
    }
  };

  const activeList = directoryTab === "independent" ? independentFarmers : data;

  const onboardedCounts = {
    all: data.length,
    farmer: data.filter((item) => String(item.role || "farmer").toLowerCase() === "farmer").length,
    "field officer": data.filter((item) => String(item.role || "").toLowerCase() === "field officer").length,
    agronomist: data.filter((item) => String(item.role || "").toLowerCase() === "agronomist").length,
    cluster: data.filter((item) => String(item.role || "").toLowerCase().includes("cluster")).length,
  };

  const filteredData = activeList.filter((item) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      `${item.fname || ""} ${item.lname || ""}`.toLowerCase().includes(q) ||
      item.phone?.includes(search) ||
      item.email?.toLowerCase().includes(q) ||
      item.commodity?.toLowerCase().includes(q) ||
      item.role?.toLowerCase().includes(q) ||
      item.cluster_name?.toLowerCase().includes(q) ||
      item.account_number?.includes(search);
    if (!matchesSearch) return false;
    if (directoryTab !== "onboarded" || roleFilter === "all") return true;
    const itemRole = String(item.role || "farmer").toLowerCase();
    if (roleFilter === "cluster") return itemRole.includes("cluster");
    return itemRole === roleFilter;
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
      {/* Tier 1: Page Title + Primary Actions */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">
            {accountType === "cooperative" ? "Cooperative Members & Directory" :
              accountType === "producer association" ? "Producer Directory & Farmers" :
                accountType === "research institution" ? "Participating Research Farmers" :
                  "Farmer Directory & Members"}
          </h1>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] mt-1.5 text-blue-600 dark:text-blue-400">
            {accountType === "cooperative" ? "Registered Cooperative Farmers • Dedicated Institution Cluster Access" :
              accountType === "producer association" ? "Associated Agricultural Producers • Dedicated Institution Cluster Access" :
                accountType === "research institution" ? "Participating Trial Farmers & Cohorts • Dedicated Institution Cluster Access" :
                  "Verified Master Agricultural Identities (Single Digital ID)"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            title="Download sample CSV onboarding template"
            className="h-10 px-3.5 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-gray-900/90 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-200 shadow-xs inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download size={15} className="text-emerald-500" />
            <span>Sample CSV</span>
          </button>

          <button
            type="button"
            onClick={() => { setShowQueueModal(true); fetchImportJobs(); }}
            className="h-10 px-3.5 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-gray-900/90 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-200 shadow-xs inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <History size={15} className="text-blue-500" />
            <span>Import Queue &amp; History</span>
            {importJobs.filter(j => ["queued", "processing"].includes(j.status)).length > 0 && (
              <span className="flex items-center justify-center px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black animate-pulse">
                {importJobs.filter(j => ["queued", "processing"].includes(j.status)).length} active
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 inline-flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer"
          >
            <UserPlus size={16} />
            <span>Onboard Member / Role</span>
          </button>
        </div>
      </div>

      {/* Tier 2: Directory Source Tabs + Search Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-3 rounded-2xl bg-white/80 dark:bg-gray-950/60 border border-gray-200/70 dark:border-white/10 shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setDirectoryTab("independent")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2 ${
                directoryTab === "independent"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-gray-100/80 dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200/80 dark:border-gray-800 hover:bg-gray-200/70 dark:hover:bg-gray-800"
              }`}
            >
              <span>Independent Farmers (No Institution)</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                directoryTab === "independent"
                  ? "bg-white/20 text-white"
                  : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
              }`}>
                {independentFarmers.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDirectoryTab("onboarded")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2 ${
                directoryTab === "onboarded"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-gray-100/80 dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200/80 dark:border-gray-800 hover:bg-gray-200/70 dark:hover:bg-gray-800"
              }`}
            >
              <span>My Onboarded Members</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                directoryTab === "onboarded"
                  ? "bg-white/20 text-white"
                  : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
              }`}>
                {data.length}
              </span>
            </button>
          </div>

          <div className="relative w-full md:w-72 lg:w-80 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <Input
              placeholder="Search name, phone, crop..."
              className="w-full pl-10 pr-4 h-10 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-white/10 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Role Sub-Filter inside My Onboarded Members Tab */}
        {directoryTab === "onboarded" && (
          <div className="flex items-center gap-2 flex-wrap px-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 mr-1">
              Filter by Role:
            </span>
            {[
              { id: "all", label: `All Roles (${onboardedCounts.all})` },
              { id: "farmer", label: `Farmers (${onboardedCounts.farmer})` },
              { id: "field officer", label: `Field Officers (${onboardedCounts["field officer"]})` },
              { id: "agronomist", label: `Agronomists (${onboardedCounts.agronomist})` },
              { id: "cluster", label: `Clusters & Supervisors (${onboardedCounts.cluster})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  roleFilter === tab.id
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-white/90 dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Active Background Queue Tracking Banner (Live Progress, No Freeze) */}
      {activeTrackingJob && (
        <div className={`relative overflow-hidden rounded-2xl p-5 border shadow-xl backdrop-blur-xl transition-all duration-300 animate-in fade-in slide-in-from-top-4 ${
          activeTrackingJob.status === "completed"
            ? "bg-emerald-500/10 dark:bg-emerald-950/25 border-emerald-300/60 dark:border-emerald-800/60"
            : activeTrackingJob.status === "partially_failed"
              ? "bg-amber-500/10 dark:bg-amber-950/25 border-amber-300/60 dark:border-amber-800/60"
              : activeTrackingJob.status === "failed"
                ? "bg-rose-500/10 dark:bg-rose-950/25 border-rose-300/60 dark:border-rose-800/60"
                : activeTrackingJob.status === "rolled_back"
                  ? "bg-gray-500/10 dark:bg-gray-900/40 border-gray-300 dark:border-gray-800"
                  : "bg-gradient-to-r from-blue-900/10 via-indigo-900/10 to-blue-950/10 dark:from-blue-950/50 dark:via-indigo-950/40 dark:to-gray-950/60 border-blue-200 dark:border-blue-900/50"
        }`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start md:items-center gap-3">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                activeTrackingJob.status === "completed"
                  ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                  : activeTrackingJob.status === "partially_failed"
                    ? "bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
                    : activeTrackingJob.status === "failed"
                      ? "bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400"
                      : activeTrackingJob.status === "rolled_back"
                        ? "bg-gray-100 dark:bg-gray-800 text-gray-500"
                        : "bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
              }`}>
                {["queued", "processing"].includes(activeTrackingJob.status) ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : activeTrackingJob.status === "completed" ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : activeTrackingJob.status === "partially_failed" ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : activeTrackingJob.status === "rolled_back" ? (
                  <RotateCcw className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-black text-gray-900 dark:text-gray-100">
                    {["queued", "processing"].includes(activeTrackingJob.status) ? "Background Farmer Upload in Progress" : "Farmer Batch Import Summary"}
                  </h4>
                  <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                    activeTrackingJob.status === "completed"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                      : activeTrackingJob.status === "partially_failed"
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                        : activeTrackingJob.status === "failed"
                          ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                          : activeTrackingJob.status === "rolled_back"
                            ? "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                            : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 animate-pulse"
                  }`}>
                    {activeTrackingJob.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{activeTrackingJob.file_name}</span> • {activeTrackingJob.processed_count || 0} of {activeTrackingJob.total_count || 0} records processed
                  {activeTrackingJob.success_count > 0 && <span className="text-emerald-600 dark:text-emerald-400 font-bold ml-2">✓ {activeTrackingJob.success_count} succeeded</span>}
                  {activeTrackingJob.failed_count > 0 && <span className="text-red-500 dark:text-red-400 font-bold ml-2">✗ {activeTrackingJob.failed_count} failed</span>}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end md:self-center flex-wrap">
              {activeTrackingJob.created_farmers && activeTrackingJob.created_farmers.filter(f => f.tempPassword).length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDownloadCredentialsExcel(activeTrackingJob.created_farmers.filter(f => f.tempPassword))}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer"
                  title="Download Excel spreadsheet with temporary credentials"
                >
                  <Download size={13} /> Download Passwords ({activeTrackingJob.created_farmers.filter(f => f.tempPassword).length})
                </button>
              )}
              {activeTrackingJob.failed_count > 0 && !["rolled_back", "processing"].includes(activeTrackingJob.status) && (
                <button
                  type="button"
                  onClick={() => handleRetryFailed(activeTrackingJob)}
                  disabled={retryingJobId === activeTrackingJob.id}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  {retryingJobId === activeTrackingJob.id ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                  Retry Failed ({activeTrackingJob.failed_count})
                </button>
              )}
              <button
                type="button"
                onClick={() => { setShowQueueModal(true); fetchImportJobs(); }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-gray-300 dark:border-gray-700 bg-white/90 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-700 shadow-xs transition-all cursor-pointer"
              >
                <History size={13} /> View Audit Details
              </button>
              <button
                type="button"
                onClick={() => setActiveTrackingJob(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                title="Dismiss banner"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-3 w-full bg-gray-200/60 dark:bg-gray-800 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${activeTrackingJob.status === "completed"
                  ? "bg-emerald-500"
                  : activeTrackingJob.status === "partially_failed"
                    ? "bg-amber-500"
                    : activeTrackingJob.status === "failed"
                      ? "bg-red-500"
                      : "bg-blue-600 animate-pulse"
                }`}
              style={{
                width: `${activeTrackingJob.total_count > 0
                  ? Math.min(100, Math.round(((activeTrackingJob.processed_count || 0) / activeTrackingJob.total_count) * 100))
                  : 0}%`
              }}
            />
          </div>
        </div>
      )}

      {/* Main Card */}
      <Card className="relative overflow-hidden border-0 bg-white/60 dark:bg-gray-950/40 backdrop-blur-2xl shadow-xl shadow-gray-200/50 dark:shadow-black/50 rounded-2xl ring-1 ring-gray-200/50 dark:ring-white/10">
        <CardHeader className="border-b border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <UserCircle2 className="w-5 h-5 text-blue-500" />
            {directoryTab === "independent" ? "Independent Farmers (No Institution)" : "My Onboarded Members"}
            <span className="ml-2 px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 text-xs">{filteredData.length}</span>
          </CardTitle>
          <span className="text-xs font-semibold text-gray-400">
            {directoryTab === "independent"
              ? "Standalone ecosystem farmers not currently affiliated with any institution"
              : "Members & roles directly onboarded by your institution"}
          </span>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="h-[400px] flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <p className="text-sm font-medium text-gray-500 animate-pulse">Syncing identities...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 bg-transparent">
                  <tr>
                    <th className="px-5 py-4">Farmer Identity</th>
                    <th className="px-5 py-4">Contact</th>
                    <th className="px-5 py-4">Commodity &amp; Area</th>
                    <th className="px-5 py-4">Assigned Group / Cluster</th>
                    <th className="px-5 py-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {filteredData.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-5 py-16 text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-900 mb-4">
                          <Search className="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          {directoryTab === "independent" ? "No independent farmers found" : "No onboarded members found"}
                        </h3>
                        <p className="text-gray-500 mt-1">
                          {directoryTab === "independent"
                            ? "All registered ecosystem farmers are currently affiliated with an institution."
                            : "Use the Onboard Member / Role button above to add farmers, field officers, agronomists, or clusters."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((farmer, idx) => (
                      <tr
                        key={idx}
                        className="group hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-all duration-300"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/50 dark:to-indigo-900/50 flex items-center justify-center ring-2 ring-white dark:ring-gray-950">
                              <span className="font-bold text-blue-700 dark:text-blue-300 text-xs">
                                {farmer.fname?.[0]}{farmer.lname?.[0]}
                              </span>
                            </div>
                            <div>
                              <p className="font-bold text-gray-900 dark:text-gray-100">
                                {farmer.fname} {farmer.lname}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {farmer.membership_number ? `Mem #${farmer.membership_number}` : `ID: ${farmer.id?.slice(0, 8)}`}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300 font-medium text-xs">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            {farmer.phone || "N/A"}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-xs font-bold text-(--foreground) capitalize">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 mr-1.5 text-[10px] font-black uppercase">
                              {farmer.role || "farmer"}
                            </span>
                            {farmer.commodity || "General"} {farmer.farm_size_hectares ? `• ${Number(farmer.farm_size_hectares).toFixed(1)} ha` : ""}
                          </div>
                          {farmer.account_number && (
                            <p className="text-[10px] font-mono text-gray-500 mt-1">Acct: {farmer.account_number}</p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                            {farmer.cluster_name || "Unassigned"}
                          </span>
                          {farmer.cluster_account_number && (
                            <span className="block text-[10px] font-mono text-gray-400">Cluster Acct: {farmer.cluster_account_number}</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex flex-col items-end gap-1">
                            {farmer.approval_status === "approved" || farmer.is_verified ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                                <ShieldCheck size={12} /> Admin Approved
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                                Pending Admin Approval
                              </span>
                            )}
                            <span className={`text-[10px] font-bold ${
                              ["submitted", "completed", "verified"].includes(String(farmer.onboarding_status || "").toLowerCase())
                                ? "text-emerald-600"
                                : "text-rose-500"
                            }`}>
                              KYC: {farmer.onboarding_status || "pending"}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Import Modal */}
      {showAddModal && (
        <div role="dialog" aria-modal="true" aria-labelledby="add-farmers-modal-title" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-950 rounded-3xl p-6 max-w-xl w-full shadow-2xl border border-gray-100 dark:border-gray-900 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 id="add-farmers-modal-title" className="text-xl font-black text-(--foreground)">Add / Import Farmers</h3>
                <p className="text-xs text-gray-500 font-semibold mt-0.5">
                  Register new members or link existing Agri-Noria digital IDs
                </p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-xl">
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-100 dark:border-gray-800">
              <button
                onClick={() => setActiveTab("single")}
                className={`pb-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${activeTab === "single"
                    ? "border-emerald-600 text-emerald-600 dark:border-emerald-500 dark:text-emerald-400"
                    : "border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  }`}
              >
                <FaSeedling className="w-3.5 h-3.5" />
                Individual Member / Role
              </button>
              <button
                onClick={() => setActiveTab("bulk")}
                className={`pb-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${activeTab === "bulk"
                    ? "border-emerald-600 text-emerald-600 dark:border-emerald-500 dark:text-emerald-400"
                    : "border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Bulk Excel / CSV Import
              </button>
            </div>

            {activeTab === "single" ? (
              <form onSubmit={handleAddSingleFarmer} className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/40 text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5">
                  <span className="text-base shrink-0">💡</span>
                  <span className="leading-relaxed">
                    <strong className="font-black text-emerald-800 dark:text-emerald-300">Compulsory Onboarding & Bank Account:</strong> Onboard Farmers, Field Officers, Agronomists, or Clusters. New members receive a Bank Account and must complete in-app onboarding & await Admin approval.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Entity Role to Onboard</Label>
                  <select
                    value={form.entity_role}
                    onChange={(e) => setForm({ ...form, entity_role: e.target.value })}
                    className="w-full h-12 px-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm font-bold"
                  >
                    <option value="farmer">Farmer</option>
                    <option value="field officer">Field Officer</option>
                    <option value="agronomist">Agronomist</option>
                    <option value="cluster">Cluster (Creates Cluster Account & Supervisor)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Email Address</Label>
                  <Input
                    type="email"
                    placeholder="member@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="h-12 rounded-xl"
                  />
                </div>

                {form.entity_role === "cluster" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Cluster Name</Label>
                      <Input
                        placeholder="e.g. Kaduna Maize Cluster"
                        value={form.cluster_name}
                        onChange={(e) => setForm({ ...form, cluster_name: e.target.value })}
                        className="h-12 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Region / State</Label>
                      <Input
                        placeholder="e.g. Kaduna"
                        value={form.region}
                        onChange={(e) => setForm({ ...form, region: e.target.value })}
                        className="h-12 rounded-xl"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="farmer-fname" className="text-xs font-bold uppercase tracking-wider text-gray-500">First Name</Label>
                    <Input
                      id="farmer-fname"
                      aria-label="Farmer First Name"
                      placeholder="e.g. Chukwuemeka"
                      value={form.fname}
                      onChange={(e) => setForm({ ...form, fname: e.target.value })}
                      className="h-12 rounded-xl"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="farmer-lname" className="text-xs font-bold uppercase tracking-wider text-gray-500">Last Name</Label>
                    <Input
                      id="farmer-lname"
                      aria-label="Farmer Last Name"
                      placeholder="e.g. Okafor"
                      value={form.lname}
                      onChange={(e) => setForm({ ...form, lname: e.target.value })}
                      className="h-12 rounded-xl"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="farmer-phone" className="text-xs font-bold uppercase tracking-wider text-gray-500">Phone Number (Digital Key)</Label>
                    <Input
                      id="farmer-phone"
                      aria-label="Farmer Phone Number (Digital Key)"
                      placeholder="e.g. 08012345678"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="h-12 rounded-xl"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="farmer-nin" className="text-xs font-bold uppercase tracking-wider text-gray-500">NIN (Optional)</Label>
                    <Input
                      id="farmer-nin"
                      aria-label="National ID Number"
                      placeholder="National ID Number"
                      value={form.nin}
                      onChange={(e) => setForm({ ...form, nin: e.target.value })}
                      className="h-12 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="farmer-commodity" className="text-xs font-bold uppercase tracking-wider text-gray-500">Commodity</Label>
                    <Input
                      id="farmer-commodity"
                      aria-label="Farmer Primary Commodity"
                      placeholder="e.g. Cassava, Maize"
                      value={form.commodity}
                      onChange={(e) => setForm({ ...form, commodity: e.target.value })}
                      className="h-12 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Farm Size (Hectares)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 2.5"
                      value={form.farm_size_hectares}
                      onChange={(e) => setForm({ ...form, farm_size_hectares: e.target.value })}
                      className="h-12 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Membership Number (Optional)</Label>
                  <Input
                    placeholder="e.g. COOP-2026-089"
                    value={form.membership_number}
                    onChange={(e) => setForm({ ...form, membership_number: e.target.value })}
                    className="h-12 rounded-xl"
                  />
                </div>

                <div className="flex justify-end items-center gap-3 pt-4 border-t border-gray-100 dark:border-gray-900">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowAddModal(false)}
                    disabled={submitting}
                    className="rounded-xl font-bold text-xs uppercase tracking-wider px-5 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
                  >
                    Cancel
                  </Button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl px-6 py-2.5 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/25 hover:shadow-emerald-600/35 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 shrink-0"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Registering Farmer...</span>
                      </>
                    ) : (
                      <>
                        <FaSeedling className="w-3.5 h-3.5" />
                        <span>Link / Register Farmer</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-blue-500/10 dark:from-emerald-950/40 dark:via-gray-900/60 dark:to-blue-950/30 border border-emerald-500/20 dark:border-emerald-500/30 p-4 sm:p-5 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
                        <FileSpreadsheet className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-black text-gray-900 dark:text-white tracking-tight">
                            Download Spreadsheet Templates
                          </p>
                          {/* <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            Ready to use
                          </span> */}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-medium leading-relaxed">
                          Supports multi-role onboarding with columns: entity_role, fname, lname, phone, email, nin, commodity, farm_size_hectares, membership_number, cluster_name, region.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                      <button
                        type="button"
                        onClick={handleDownloadSampleExcel}
                        className="group flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-emerald-950/60 hover:bg-emerald-50 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700/80 text-emerald-800 dark:text-emerald-200 transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                        title="Download sample Excel spreadsheet template (.xlsx)"
                      >
                        <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-xs">
                          <Download size={14} strokeWidth={2.5} />
                        </div>
                        <div className="text-left">
                          <span className="block text-xs font-black leading-tight tracking-wide">
                            Excel <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">.xlsx</span>
                          </span>
                          <span className="block text-[9px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Template
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadSampleCsv}
                        className="group flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-blue-950/60 hover:bg-blue-50 dark:hover:bg-blue-900/60 border border-blue-300 dark:border-blue-700/80 text-blue-800 dark:text-blue-200 transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                        title="Download sample CSV text template (.csv)"
                      >
                        <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-xs">
                          <Download size={14} strokeWidth={2.5} />
                        </div>
                        <div className="text-left">
                          <span className="block text-xs font-black leading-tight tracking-wide">
                            CSV <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">.csv</span>
                          </span>
                          <span className="block text-[9px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Template
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintSampleCsv}
                        className="group flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-indigo-950/60 hover:bg-indigo-50 dark:hover:bg-indigo-900/60 border border-indigo-300 dark:border-indigo-700/80 text-indigo-800 dark:text-indigo-200 transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                        title="Print or save PDF guide of the sample CSV structure"
                      >
                        <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-xs">
                          <Printer size={14} strokeWidth={2.5} />
                        </div>
                        <div className="text-left">
                          <span className="block text-xs font-black leading-tight tracking-wide">
                            Print Guide
                          </span>
                          <span className="block text-[9px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Columns &amp; Sample
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Compact CSV Column Structure Guide */}
                  <div className="mt-4 pt-3.5 border-t border-emerald-500/20 dark:border-emerald-500/25 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-black uppercase tracking-wider text-gray-700 dark:text-gray-200">
                        CSV Column Structure (* required)
                      </span>
                      <span className="text-gray-500 dark:text-gray-400 font-medium">
                        Valid <code className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-gray-900 font-mono text-[10px]">entity_role</code>: farmer, field officer, agronomist, cluster
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SAMPLE_CSV_COLUMNS.map((col) => (
                        <span
                          key={col.key}
                          title={col.note}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-mono font-bold border ${
                            col.required
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                              : "bg-white/80 dark:bg-gray-900/70 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800"
                          }`}
                        >
                          {col.label}
                          {col.required && <span className="text-rose-500">*</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Upload Area */}
                <label className="group relative border-2 border-dashed border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 rounded-3xl p-8 flex flex-col items-center justify-center gap-4 text-center cursor-pointer transition-all duration-200 bg-gradient-to-b from-gray-50/60 to-gray-50/20 dark:from-gray-900/40 dark:to-gray-900/20 hover:bg-blue-50/20 dark:hover:bg-blue-950/20 hover:shadow-lg">
                  <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:scale-110 group-hover:rotate-2 transition-all duration-200">
                    <UploadCloud size={30} strokeWidth={2.2} />
                  </div>
                  <div>
                    <p className="text-base font-black text-(--foreground) tracking-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {csvFileName || "Click to upload or drag & drop Excel (.xlsx, .xls) or CSV file"}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5 font-medium max-w-md mx-auto">
                      Supports Microsoft Excel (.xlsx, .xls) and standard CSV format with headers
                    </p>
                  </div>
                  <input
                    type="file"
                    accept=".csv, .xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Preview */}
                {csvPreview.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-(--foreground)">Parsed {csvPreview.length} Members</span>
                      <span className="text-emerald-500 font-bold flex items-center gap-1">
                        <CheckCircle2 size={12} /> Ready to import
                      </span>
                    </div>

                    <div className="max-h-40 overflow-y-auto rounded-xl border border-gray-100 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                      {csvPreview.slice(0, 5).map((row, idx) => {
                        const roleLabel = row.entity_role || "farmer";
                        const roleDetail =
                          roleLabel === "cluster"
                            ? `${row.cluster_name || "Cluster"}${row.region ? ` • ${row.region}` : ""}`
                            : roleLabel === "farmer"
                              ? `${row.commodity || "Cassava"} (${row.farm_size_hectares || "2.0"} ha)`
                              : [row.region, row.membership_number].filter(Boolean).join(" • ") || "Staff Role";
                        return (
                          <div key={idx} className="p-2.5 flex items-center justify-between gap-2 bg-gray-50/50 dark:bg-gray-900/30">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 shrink-0">
                                {roleLabel}
                              </span>
                              <span className="font-bold text-(--foreground) truncate">{row.fname} {row.lname}</span>
                            </div>
                            <span className="text-gray-400 truncate text-right">
                              {row.phone || row.email} • {roleDetail}
                            </span>
                          </div>
                        );
                      })}
                      {csvPreview.length > 5 && (
                        <div className="p-2 text-center text-gray-400 text-[11px] italic">
                          + {csvPreview.length - 5} more members
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex justify-end items-center gap-3 pt-4 border-t border-gray-100 dark:border-gray-900">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowAddModal(false)}
                    disabled={submitting}
                    className="rounded-xl font-bold text-xs uppercase tracking-wider px-5 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
                  >
                    Cancel
                  </Button>
                  <button
                    type="button"
                    disabled={submitting || csvPreview.length === 0}
                    onClick={handleBulkSubmit}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl px-6 py-2.5 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/25 hover:shadow-emerald-600/35 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 shrink-0"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Importing {csvPreview.length} Members...</span>
                      </>
                    ) : (
                      <>
                        <FaSeedling className="w-3.5 h-3.5" />
                        <span>Import {csvPreview.length} Members</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Single Farmer Credentials Modal */}
      {createdFarmerCreds && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-950 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 dark:border-gray-900 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                <KeyRound size={28} />
              </div>
              <h3 className="text-xl font-black text-(--foreground)">Farmer Account Created!</h3>
              <p className="text-xs text-gray-500">
                A new digital identity and login account has been generated for <strong>{createdFarmerCreds.name}</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800 space-y-3 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-gray-200/50 dark:border-gray-800">
                <span className="text-gray-500 font-semibold">Login Identifier:</span>
                <span className="font-mono font-bold text-(--foreground)">{createdFarmerCreds.email}</span>
              </div>
              {createdFarmerCreds.phone && (
                <div className="flex justify-between items-center py-1 border-b border-gray-200/50 dark:border-gray-800">
                  <span className="text-gray-500 font-semibold">Phone:</span>
                  <span className="font-mono font-bold text-(--foreground)">{createdFarmerCreds.phone}</span>
                </div>
              )}
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-500 font-semibold">Temporary Password:</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    {createdFarmerCreds.tempPassword}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(createdFarmerCreds.tempPassword, "Password copied!")}
                    className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-lg transition"
                    title="Copy Password"
                  >
                    <Copy size={14} className="text-gray-500 hover:text-(--foreground)" />
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center py-1 border-t border-gray-200/50 dark:border-gray-800">
                <span className="text-gray-500 font-semibold">Ecosystem Route:</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">/ecosystem/farmer</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-[11px] text-blue-800 dark:text-blue-300">
              {createdFarmerCreds.email && !createdFarmerCreds.email.endsWith("@agrinoria.eco") ? (
                <>📧 An email with temporary password & direct route (<code>/ecosystem/farmer</code>) has been dispatched to <strong>{createdFarmerCreds.email}</strong>. Logging in will auto-set their <code>isVerified</code> status to true.</>
              ) : (
                <>💡 Farmer does not have an active email address. Please share these temporary credentials directly via SMS or verbal orientation.</>
              )}
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const origin = typeof window !== 'undefined' ? window.location.origin : '';
                  const text = `Agri-Noria Farmer Account Credentials\nName: ${createdFarmerCreds.name}\nLogin Email: ${createdFarmerCreds.email}\nPhone: ${createdFarmerCreds.phone || 'N/A'}\nTemporary Password: ${createdFarmerCreds.tempPassword}\nSign In Link: ${origin}/auth/signin?redirect=/ecosystem/farmer\nEcosystem Farmer Route: ${origin}/ecosystem/farmer`;
                  handleCopy(text, "Full credentials copied!");
                }}
                className="flex-1 rounded-xl gap-1.5 text-xs font-bold"
              >
                <Copy size={14} /> Copy Details
              </Button>
              <Button
                type="button"
                onClick={() => setCreatedFarmerCreds(null)}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Import Queue & History Modal */}
      {showQueueModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-950 rounded-3xl p-6 max-w-4xl w-full shadow-2xl border border-gray-100 dark:border-gray-900 space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-900 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <History size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-(--foreground)">Farmer Import Queue & History</h3>
                  <p className="text-xs text-gray-500 font-semibold mt-0.5">
                    Track background batch jobs, retry failed rows, download passwords, or rollback batches
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchImportJobs}
                  disabled={loadingJobs}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={13} className={loadingJobs ? "animate-spin" : ""} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setShowQueueModal(false)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-xl cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {loadingJobs && importJobs.length === 0 ? (
              <div className="h-60 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                <p className="text-sm font-medium text-gray-400">Loading batch history...</p>
              </div>
            ) : importJobs.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-900 mx-auto flex items-center justify-center text-gray-400">
                  <UploadCloud size={28} />
                </div>
                <h4 className="text-base font-bold text-gray-700 dark:text-gray-300">No batch imports recorded yet</h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  When you upload an Excel or CSV file of farmers, the batch job will appear here with live tracking, retry, and rollback controls.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {importJobs.map((job) => {
                  const percent = job.total_count > 0
                    ? Math.min(100, Math.round(((job.processed_count || 0) / job.total_count) * 100))
                    : 0;
                  const isExpanded = !!expandedJobErrors[job.id];
                  const hasCredentials = job.created_farmers && job.created_farmers.filter(f => f.tempPassword).length > 0;
                  const failedRows = Array.isArray(job.failed_rows) ? job.failed_rows : [];

                  return (
                    <div
                      key={job.id}
                      className="p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20 space-y-4 hover:border-gray-200 dark:hover:border-gray-700 transition"
                    >
                      {/* Batch Top Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className={`text-[11px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1.5 ${job.status === "completed"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                              : job.status === "partially_failed"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                                : job.status === "failed"
                                  ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                                  : job.status === "rolled_back"
                                    ? "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-400"
                                    : "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 animate-pulse"
                            }`}>
                            {["queued", "processing"].includes(job.status) && <Loader2 size={11} className="animate-spin" />}
                            {job.status === "completed" && <CheckCircle2 size={11} />}
                            {job.status === "partially_failed" && <AlertTriangle size={11} />}
                            {job.status === "rolled_back" && <RotateCcw size={11} />}
                            {job.status.replace("_", " ")}
                          </span>

                          <h5 className="font-black text-sm text-(--foreground)">{job.file_name}</h5>
                        </div>

                        <span className="text-[11px] font-mono text-gray-500">
                          {new Date(job.created_at).toLocaleString()}
                        </span>
                      </div>

                      {/* Progress bar and metrics */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-500 font-semibold">
                            Progress: {job.processed_count || 0} / {job.total_count} processed ({percent}%)
                          </span>
                          <div className="flex items-center gap-3 font-semibold">
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ✓ {job.success_count || 0} succeeded {job.new_count > 0 && `(${job.new_count} new)`}
                            </span>
                            {job.failed_count > 0 && (
                              <span className="text-red-500 dark:text-red-400 font-bold">
                                ✗ {job.failed_count} failed
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="w-full bg-gray-200/70 dark:bg-gray-800 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${job.status === "completed"
                                ? "bg-emerald-500"
                                : job.status === "partially_failed"
                                  ? "bg-amber-500"
                                  : job.status === "failed"
                                    ? "bg-red-500"
                                    : "bg-blue-600 animate-pulse"
                              }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>

                      {/* Summary text */}
                      {job.summary_message && (
                        <p className="text-xs text-gray-600 dark:text-gray-400 italic">
                          {job.summary_message}
                        </p>
                      )}

                      {/* Batch Actions Toolbar */}
                      <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-850 gap-3 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          {hasCredentials && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDownloadCredentialsExcel(job.created_farmers.filter(f => f.tempPassword))}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 shadow-xs transition-colors cursor-pointer"
                                title="Download Excel sheet with temporary farmer passwords"
                              >
                                <Download size={13} /> Passwords (.XLSX)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadCredentialsCsv(job.created_farmers.filter(f => f.tempPassword))}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 shadow-xs transition-colors cursor-pointer"
                                title="Download CSV file with temporary farmer passwords"
                              >
                                <Download size={13} /> (.CSV)
                              </button>
                            </>
                          )}

                          {failedRows.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setExpandedJobErrors(prev => ({ ...prev, [job.id]: !prev[job.id] }))}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 hover:bg-red-100 dark:hover:bg-red-900/50 shadow-xs transition-colors cursor-pointer"
                            >
                              <AlertCircle size={13} />
                              {isExpanded ? "Hide Errors" : `View Errors (${failedRows.length})`}
                              {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Retry Failed */}
                          {job.failed_count > 0 && !["rolled_back", "processing"].includes(job.status) && (
                            <button
                              type="button"
                              onClick={() => handleRetryFailed(job)}
                              disabled={retryingJobId === job.id}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                            >
                              {retryingJobId === job.id ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                              Retry Failed ({job.failed_count})
                            </button>
                          )}

                          {/* Rollback Batch (Administrative safety feature) */}
                          {job.success_count > 0 && !["rolled_back", "processing"].includes(job.status) && (
                            <button
                              type="button"
                              onClick={() => handleRollbackBatch(job)}
                              disabled={rollingBackJobId === job.id}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors disabled:opacity-50 cursor-pointer"
                              title="Undo this batch: removes imported farmers from your organization"
                            >
                              {rollingBackJobId === job.id ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                              Undo Import (Rollback)
                            </button>
                          )}

                          {job.status === "rolled_back" && (
                            <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold italic flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800/80 px-2.5 py-1 rounded-lg">
                              <RotateCcw size={12} className="text-gray-400" /> Rolled back {job.rolled_back_at ? `on ${new Date(job.rolled_back_at).toLocaleDateString()}` : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Expandable Failed Rows Table */}
                      {isExpanded && failedRows.length > 0 && (
                        <div className="mt-3 p-3 rounded-xl bg-red-50/60 dark:bg-red-950/20 border border-red-200/60 dark:border-red-900/30 space-y-2 animate-in fade-in duration-200 text-xs">
                          <p className="font-bold text-red-800 dark:text-red-300 text-[11px] uppercase tracking-wider">
                            Failed Farmer Rows ({failedRows.length})
                          </p>
                          <div className="max-h-48 overflow-y-auto rounded-lg border border-red-200/40 dark:border-red-900/20 divide-y divide-red-200/40 dark:divide-red-900/20">
                            <table className="w-full text-left">
                              <thead className="bg-red-100/50 dark:bg-red-900/30 text-red-900 dark:text-red-300 font-bold text-[10px] uppercase">
                                <tr>
                                  <th className="p-2">Row #</th>
                                  <th className="p-2">Farmer</th>
                                  <th className="p-2">Phone / Email</th>
                                  <th className="p-2">Error Reason</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-red-200/30 dark:divide-red-900/20">
                                {failedRows.map((errItem, errIdx) => (
                                  <tr key={errIdx} className="hover:bg-red-100/30 dark:hover:bg-red-900/10">
                                    <td className="p-2 font-mono text-gray-500">{errItem.rowNumber || errIdx + 1}</td>
                                    <td className="p-2 font-bold text-gray-800 dark:text-gray-200">
                                      {errItem.farmerData?.fname} {errItem.farmerData?.lname || ''}
                                    </td>
                                    <td className="p-2 font-mono text-gray-600 dark:text-gray-400">
                                      {errItem.farmerData?.phone || errItem.farmerData?.email || 'N/A'}
                                    </td>
                                    <td className="p-2 text-red-600 dark:text-red-400 font-semibold">
                                      {errItem.error}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-900">
              <Button
                onClick={() => setShowQueueModal(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 font-bold text-xs"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Credentials Modal */}
      {bulkImportResults && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-950 rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-gray-100 dark:border-gray-900 space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-(--foreground)">Bulk Import Completed!</h3>
                  <p className="text-xs text-gray-500 font-semibold mt-0.5">
                    {bulkImportResults.newCount} new accounts created • {bulkImportResults.linkedCount} existing farmers linked
                  </p>
                </div>
              </div>
              <button onClick={() => setBulkImportResults(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-900 rounded-xl">
                <X size={18} />
              </button>
            </div>

            {bulkImportResults.credentials && bulkImportResults.credentials.length > 0 ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      Temporary Passwords Generated ({bulkImportResults.credentials.length})
                    </p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                      Download spreadsheet to distribute login credentials & ecosystem routes to your farmers.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadCredentialsExcel(bulkImportResults.credentials)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold gap-1.5 h-9 px-4 whitespace-nowrap inline-flex items-center justify-center cursor-pointer shadow-sm transition-all"
                    >
                      <Download size={14} /> Download (.XLSX)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadCredentialsCsv(bulkImportResults.credentials)}
                      className="border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded-xl text-xs font-bold gap-1.5 h-9 px-4 whitespace-nowrap inline-flex items-center justify-center cursor-pointer shadow-xs transition-all"
                    >
                      <Download size={14} /> Download (.CSV)
                    </button>
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-2xl border border-gray-100 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 sticky top-0 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Farmer</th>
                        <th className="p-3">Login / Phone</th>
                        <th className="p-3">Temporary Password</th>
                        <th className="p-3">Ecosystem Route</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {bulkImportResults.credentials.map((cred, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-900/30">
                          <td className="p-3 font-bold text-(--foreground)">{cred.name}</td>
                          <td className="p-3 font-mono text-gray-600 dark:text-gray-400">{cred.phone || cred.email}</td>
                          <td className="p-3">
                            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                              {cred.tempPassword}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-blue-600 dark:text-blue-400 font-bold text-[11px]">
                            /ecosystem/farmer
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/20 text-xs text-blue-700 dark:text-blue-300">
                All imported farmers already had existing master accounts on Agri-Noria and have been linked to your organization. No new login passwords were created.
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-900">
              <Button
                type="button"
                onClick={() => setBulkImportResults(null)}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 font-bold text-xs"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
