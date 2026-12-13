"use client";

import { useState } from "react";
import useSWR from "swr";
import { History, Loader2, ChevronDown, ChevronUp, CalendarDays, MapPin } from "lucide-react";

const fetcher = (url) => fetch(url).then((r) => r.json());
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—");
const label = (s) => String(s || "—").replace(/_/g, " ");

const DOT = {
  programme: "bg-blue-500",
  participation: "bg-purple-500",
  inputs: "bg-amber-500",
  operations: "bg-cyan-500",
  harvest: "bg-lime-500",
  training: "bg-pink-500",
};

/**
 * A farmer's or cluster supervisor's own programme participation history.
 * The backend returns no financial data for this view (no amounts, loans or repayments).
 */
export default function ProgramParticipationHistory({ title = "My Programme History" }) {
  const { data, isLoading } = useSWR("/api/proxy/programs/participation/history", fetcher, { revalidateOnFocus: false });
  const [open, setOpen] = useState(null);
  const history = data?.success && Array.isArray(data.data) ? data.data : [];

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5">
      <h3 className="text-base font-black flex items-center gap-2 mb-4 text-slate-900 dark:text-white">
        <History className="w-5 h-5 text-purple-500" /> {title}
      </h3>

      {isLoading && <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-purple-500" /></div>}
      {!isLoading && history.length === 0 && (
        <p className="text-sm text-slate-500 text-center py-6">You have not participated in any programme yet.</p>
      )}

      <div className="space-y-3">
        {history.map((p) => {
          const expanded = open === p.program_id;
          return (
            <div key={p.program_id} className="rounded-xl border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setOpen(expanded ? null : p.program_id)}
                className="w-full text-left p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-slate-900 dark:text-white">{p.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${p.status === "completed" ? "bg-slate-200 text-slate-700" : "bg-emerald-100 text-emerald-700"}`}>
                      {label(p.status)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{p.commodity || "—"}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{p.region || "—"}</span>
                    <span>By {p.creator_name || "—"}</span>
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-slate-500">
                  <div>
                    <span className="block text-[9px] font-bold uppercase text-slate-400">Programme created</span>
                    <span className="flex items-center gap-1 font-semibold"><CalendarDays className="w-3 h-3" />{fmtDate(p.created_at)}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] font-bold uppercase text-slate-400">You joined</span>
                    <span className="flex items-center gap-1 font-semibold text-purple-600"><CalendarDays className="w-3 h-3" />{fmtDate(p.joined_at)}</span>
                  </div>
                  {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {expanded && (
                <div className="px-4 pb-4">
                  <p className="text-[11px] text-slate-500 mb-3">
                    Joined via <strong>{p.joined_via || "—"}</strong> · Enrolment: <strong>{label(p.enrollment_status)}</strong>
                    {p.director_name && <> · Director: <strong>{p.director_name}</strong></>}
                    {" "}· Runs {fmtDate(p.start_date)} – {fmtDate(p.end_date)}
                  </p>
                  <ol className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-2 space-y-2.5">
                    {p.timeline.map((e, i) => (
                      <li key={i} className="ml-4">
                        <span className={`absolute -left-[7px] mt-1 w-3 h-3 rounded-full ${DOT[e.category] || "bg-slate-400"}`} />
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{e.title}</span>
                          <span className="text-[10px] text-slate-400">{fmtDate(e.date)}</span>
                        </div>
                        {e.detail && <p className="text-[11px] text-slate-500">{e.detail}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
