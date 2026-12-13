"use client";

import { useState } from "react";
import useSWR from "swr";
import { X, Download, Loader2, History, Users, Landmark, Activity } from "lucide-react";
import { toast } from "react-toastify";

const fetcher = (url) => fetch(url).then((r) => r.json());

const naira = (v) => `₦${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
// jsPDF's built-in fonts have no ₦ glyph, so the PDF uses "NGN".
const ngn = (v) => `NGN ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—");
const fmtDateTime = (d) => (d ? new Date(d).toLocaleString(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const label = (s) => String(s || "—").replace(/_/g, " ");

const CATEGORY_STYLES = {
  programme: "bg-blue-500",
  finance: "bg-emerald-500",
  participation: "bg-purple-500",
  inputs: "bg-amber-500",
  operations: "bg-cyan-500",
  harvest: "bg-lime-500",
  training: "bg-pink-500",
};

function Stat({ title, value, sub }) {
  return (
    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <span className="block text-[10px] font-bold uppercase text-slate-400">{title}</span>
      <span className="block text-lg font-black text-slate-900 dark:text-white">{value}</span>
      {sub && <span className="block text-[10px] text-slate-500">{sub}</span>}
    </div>
  );
}

async function downloadAuditPdf(audit) {
  const { jsPDF } = await import("jspdf");
  const { autoTable } = await import("jspdf-autotable");
  const { program: p, participation: part, finance: f } = audit;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  let y = 48;

  doc.setFont("helvetica", "bold").setFontSize(18).text("Programme History & Audit Report", 40, y);
  y += 22;
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(100);
  doc.text(`Agri-Noria  |  Generated ${fmtDateTime(audit.generated_at)}`, 40, y);
  doc.setTextColor(0);
  y += 24;

  const section = (title) => {
    y = (doc.lastAutoTable?.finalY ?? y) + 24;
    if (y > 760) { doc.addPage(); y = 48; }
    doc.setFont("helvetica", "bold").setFontSize(12).text(title, 40, y);
    y += 8;
  };
  const kv = (rows) =>
    autoTable(doc, {
      startY: y,
      body: rows,
      theme: "plain",
      styles: { fontSize: 9, cellPadding: 3 },
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 170 } },
      margin: { left: 40, right: 40 },
    });
  const table = (head, body) =>
    autoTable(doc, {
      startY: y,
      head: [head],
      body: body.length ? body : [[{ content: "No records", colSpan: head.length, styles: { halign: "center", textColor: 150 } }]],
      theme: "striped",
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [22, 101, 52] },
      margin: { left: 40, right: 40 },
    });

  doc.setFont("helvetica", "bold").setFontSize(12).text("Programme", 40, y);
  y += 8;
  kv([
    ["Name", p.name],
    ["Commodity / Region", `${p.commodity || "—"} / ${p.region || "—"}`],
    ["Created by", `${p.creator_name || "—"}${p.creator_role ? ` (${p.creator_role})` : ""}`],
    ["Program Director", p.director_name ? `${p.director_name}${p.director_email ? ` <${p.director_email}>` : ""}` : "Not appointed"],
    ["Created on", fmtDate(p.created_at)],
    ["Start / End date", `${fmtDate(p.start_date)} - ${fmtDate(p.end_date)}`],
    ["Status", `${label(p.status)} (repayment: ${label(p.repayment_status)})`],
  ]);

  section("Participation");
  kv([
    ["Farmers", `${part.farmers_total} of ${part.farmers_target || "—"} target (${part.farmers_verified} verified)`],
    ["Clusters", String(part.clusters_total)],
    ["Hectares", `${part.hectares_total} of ${part.hectares_target || "—"} target`],
    ["Field officers", String(part.field_officers_total)],
  ]);

  section("Financial Summary");
  kv([
    ["Bank", f.bank_name || "—"],
    ["Loan principal", ngn(f.bank_principal)],
    ["Interest", `${ngn(f.bank_interest)} (${f.bank_interest_rate}%)`],
    ["Total due to bank", ngn(f.bank_total_due)],
    ["Sponsor funding", ngn(f.sponsor_funding)],
    ["Inputs financed", `${ngn(f.inputs_financed)} (${f.inputs_financed_count} request(s))`],
    ["Farmer repayments", `${ngn(f.repayments_recovered)} recovered of ${ngn(f.repayments_financed)}${f.repayment_rate_pct != null ? ` (${f.repayment_rate_pct}%)` : ""}`],
    ["Outstanding farmer balance", ngn(f.repayments_outstanding)],
    ["Settlement", f.settlement ? `${label(f.settlement.status)}${f.settlement.approved_at ? ` on ${fmtDate(f.settlement.approved_at)}` : ""}` : "Not started"],
    ["Bank repaid", f.settlement ? ngn(f.settlement.bank_repaid) : "—"],
    ["Paid to institution", f.settlement?.institution_payout != null ? ngn(f.settlement.institution_payout) : "—"],
  ]);

  section("Funding");
  table(["Funder", "Role", "Principal", "Rate", "Repaid", "Status", "Date"],
    f.fundings.map((x) => [x.funder_name || "—", x.funder_role, ngn(x.principal_amount), `${x.interest_rate_pct}%`, ngn(x.total_repaid), label(x.status), fmtDate(x.created_at)]));

  section("Participating Farmers");
  table(["Name", "Phone", "Cluster", "Commodity", "Hectares", "Status", "Joined"],
    audit.farmers.map((x) => [x.name || "—", x.phone || "—", x.cluster_name || "—", x.commodity || "—", x.farm_size_hectares, label(x.enrollment_status), fmtDate(x.joined_at)]));

  section("Participating Clusters");
  table(["Cluster", "Region", "Supervisor", "Members", "Hectares", "Status", "Joined"],
    audit.clusters.map((x) => [x.name, x.region || "—", x.supervisor_name || "—", x.member_count, x.total_hectares, label(x.enrollment_status), fmtDate(x.joined_at)]));

  section("Program Director");
  table(["Name", "Email", "Phone", "Enrolments Reviewed", "Appointed"],
    audit.program_director
      ? [[audit.program_director.name || "—", audit.program_director.email || "—", audit.program_director.phone || "—", audit.program_director.enrolments_reviewed, fmtDate(audit.program_director.assigned_at)]]
      : []);

  section("Field Officers");
  table(["Name", "Phone", "Email", "Status", "Verifications", "Last Activity", "Assigned"],
    (audit.field_officers || []).map((x) => [x.name || "—", x.phone || "—", x.email || "—", label(x.status), x.verifications, fmtDate(x.last_activity_at), fmtDate(x.assigned_at)]));

  section("Input Requests");
  table(["Requester", "Package", "Value", "Funds", "Items", "Distributor", "Requested", "Delivered"],
    audit.input_requests.map((x) => [x.requester || "—", x.package_name || "—", ngn(x.value), label(x.funds_status), label(x.items_status), x.distributor_name || "—", fmtDate(x.created_at), fmtDate(x.delivered_at)]));

  section("Farmer Repayments");
  table(["Farmer", "Financed", "Recovered", "Balance", "Status", "Opened", "Completed"],
    audit.repayments.map((x) => [x.farmer_name || "—", ngn(x.financing_amount), ngn(x.recovered_amount), ngn(x.balance), label(x.status), fmtDate(x.created_at), fmtDate(x.completed_at)]));

  section("Full Activity Timeline");
  table(["Date", "Category", "Event", "Details", "Amount"],
    audit.timeline.map((e) => [fmtDateTime(e.date), label(e.category), e.title, e.detail || "", e.amount != null ? ngn(e.amount) : ""]));

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8).setTextColor(150);
    doc.text(`${p.name} - Programme Audit  |  Page ${i} of ${pages}`, pageW / 2, 820, { align: "center" });
  }

  const safeName = String(p.name || "programme").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
  doc.save(`${safeName}-audit-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * Full programme history & audit. Visible only to the creating institution and the Program
 * Director (enforced by the backend). Never shows the Agri-Noria coordination fee.
 */
export default function ProgramAuditModal({ programId, programName, onClose }) {
  const { data, isLoading } = useSWR(programId ? `/api/proxy/programs/${programId}/audit` : null, fetcher);
  const [downloading, setDownloading] = useState(false);
  const audit = data?.success ? data.data : null;

  const handleDownload = async () => {
    if (!audit) return;
    setDownloading(true);
    try {
      await downloadAuditPdf(audit);
    } catch (err) {
      console.error(err);
      toast.error("Could not generate the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 flex items-start justify-center overflow-y-auto p-4" onClick={onClose}>
      <div
        className="w-full max-w-5xl my-6 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 p-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center"><History className="w-5 h-5" /></div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Programme History & Audit</h2>
              <p className="text-xs text-slate-500">{audit?.program?.name || programName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!audit || downloading}
              className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Download PDF
            </button>
            <button type="button" onClick={onClose} className="h-9 w-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-6">
          {isLoading && (
            <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-emerald-500" /></div>
          )}
          {!isLoading && !audit && (
            <p className="text-sm text-red-500 text-center py-10">{data?.error || "Could not load the programme audit."}</p>
          )}

          {audit && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <Stat title="Created" value={fmtDate(audit.program.created_at)} sub={`by ${audit.program.creator_name || "—"}`} />
                <Stat title="Duration" value={`${fmtDate(audit.program.start_date)}`} sub={`to ${fmtDate(audit.program.end_date)}`} />
                <Stat title="Status" value={label(audit.program.status)} sub={`Repayment: ${label(audit.program.repayment_status)}`} />
                <Stat title="Program Director" value={audit.program.director_name || "—"} sub={audit.program.director_email} />
              </div>

              <div>
                <h3 className="text-sm font-black mb-2 flex items-center gap-2"><Users className="w-4 h-4 text-purple-500" /> Participation</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Stat title="Farmers" value={audit.participation.farmers_total} sub={`Target ${audit.participation.farmers_target || "—"} · ${audit.participation.farmers_verified} verified`} />
                  <Stat title="Clusters" value={audit.participation.clusters_total} />
                  <Stat title="Hectares" value={audit.participation.hectares_total} sub={`Target ${audit.participation.hectares_target || "—"}`} />
                  <Stat title="Field Officers" value={audit.participation.field_officers_total} />
                </div>
              </div>

              <div>
                <h3 className="text-sm font-black mb-2 flex items-center gap-2"><Landmark className="w-4 h-4 text-emerald-500" /> Finance</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Stat title="Amount Loaned" value={naira(audit.finance.bank_principal)} sub={audit.finance.bank_name ? `by ${audit.finance.bank_name}` : undefined} />
                  <Stat title="Interest" value={naira(audit.finance.bank_interest)} sub={`${audit.finance.bank_interest_rate}% · total due ${naira(audit.finance.bank_total_due)}`} />
                  <Stat title="Inputs Financed" value={naira(audit.finance.inputs_financed)} sub={`${audit.finance.inputs_financed_count} request(s)`} />
                  <Stat title="Farmer Repayments" value={naira(audit.finance.repayments_recovered)} sub={`of ${naira(audit.finance.repayments_financed)} · outstanding ${naira(audit.finance.repayments_outstanding)}`} />
                  <Stat title="Settlement" value={label(audit.finance.settlement?.status || "not started")} sub={audit.finance.settlement?.approved_at ? `Approved ${fmtDate(audit.finance.settlement.approved_at)}` : undefined} />
                  <Stat title="Bank Repaid" value={audit.finance.settlement ? naira(audit.finance.settlement.bank_repaid) : "—"} />
                  <Stat title="Paid to Institution" value={audit.finance.settlement?.institution_payout != null ? naira(audit.finance.settlement.institution_payout) : "—"} />
                  <Stat title="Sponsor Funding" value={naira(audit.finance.sponsor_funding)} />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-black mb-2">Farmers ({audit.farmers.length})</h3>
                  <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 sticky top-0">
                        <tr><th className="text-left p-2">Name</th><th className="text-left p-2">Cluster</th><th className="text-right p-2">Ha</th><th className="text-left p-2">Joined</th></tr>
                      </thead>
                      <tbody>
                        {audit.farmers.length === 0 && <tr><td colSpan={4} className="p-3 text-center text-slate-400">No farmers</td></tr>}
                        {audit.farmers.map((f, i) => (
                          <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                            <td className="p-2 font-semibold">{f.name || "—"}</td><td className="p-2">{f.cluster_name || "Direct"}</td>
                            <td className="p-2 text-right">{f.farm_size_hectares}</td><td className="p-2">{fmtDate(f.joined_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-black mb-2">Clusters ({audit.clusters.length})</h3>
                  <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 sticky top-0">
                        <tr><th className="text-left p-2">Cluster</th><th className="text-left p-2">Supervisor</th><th className="text-right p-2">Members</th><th className="text-left p-2">Joined</th></tr>
                      </thead>
                      <tbody>
                        {audit.clusters.length === 0 && <tr><td colSpan={4} className="p-3 text-center text-slate-400">No clusters</td></tr>}
                        {audit.clusters.map((c, i) => (
                          <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                            <td className="p-2 font-semibold">{c.name}</td><td className="p-2">{c.supervisor_name || "—"}</td>
                            <td className="p-2 text-right">{c.member_count}</td><td className="p-2">{fmtDate(c.joined_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-black mb-2">Program Director</h3>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500">
                      <tr>
                        <th className="text-left p-2">Name</th><th className="text-left p-2">Email</th><th className="text-left p-2">Phone</th>
                        <th className="text-right p-2">Enrolments Reviewed</th><th className="text-left p-2">Appointed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {audit.program_director ? (
                        <tr className="border-t border-slate-100 dark:border-slate-800">
                          <td className="p-2 font-semibold">{audit.program_director.name || "—"}</td>
                          <td className="p-2">{audit.program_director.email || "—"}</td>
                          <td className="p-2">{audit.program_director.phone || "—"}</td>
                          <td className="p-2 text-right">{audit.program_director.enrolments_reviewed}</td>
                          <td className="p-2">{fmtDate(audit.program_director.assigned_at)}</td>
                        </tr>
                      ) : (
                        <tr><td colSpan={5} className="p-3 text-center text-slate-400">No Program Director appointed</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-black mb-2">Field Officers ({(audit.field_officers || []).length})</h3>
                <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 sticky top-0">
                      <tr>
                        <th className="text-left p-2">Name</th><th className="text-left p-2">Contact</th><th className="text-left p-2">Status</th>
                        <th className="text-right p-2">Verifications</th><th className="text-left p-2">Last Activity</th><th className="text-left p-2">Assigned</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(audit.field_officers || []).length === 0 && <tr><td colSpan={6} className="p-3 text-center text-slate-400">No field officers assigned</td></tr>}
                      {(audit.field_officers || []).map((o, i) => (
                        <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                          <td className="p-2 font-semibold">{o.name || "—"}</td>
                          <td className="p-2">{o.phone || o.email || "—"}</td>
                          <td className="p-2 capitalize">{label(o.status)}</td>
                          <td className="p-2 text-right">{o.verifications}</td>
                          <td className="p-2">{fmtDate(o.last_activity_at)}</td>
                          <td className="p-2">{fmtDate(o.assigned_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-black mb-3 flex items-center gap-2"><Activity className="w-4 h-4 text-cyan-500" /> Full Activity Timeline ({audit.timeline.length})</h3>
                <ol className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-2 space-y-3">
                  {audit.timeline.map((e, i) => (
                    <li key={i} className="ml-4">
                      <span className={`absolute -left-[7px] mt-1.5 w-3 h-3 rounded-full ${CATEGORY_STYLES[e.category] || "bg-slate-400"}`} />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{e.title}</p>
                        <span className="text-[10px] text-slate-400">{fmtDateTime(e.date)}</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {e.detail}
                        {e.amount != null && <span className="ml-1 font-bold text-emerald-600">{naira(e.amount)}</span>}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
