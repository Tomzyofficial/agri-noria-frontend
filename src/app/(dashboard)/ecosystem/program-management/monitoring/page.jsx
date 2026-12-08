"use client";
import { useState, useEffect } from "react";
import useSWR from "swr";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { 
   Layers, Users, ShieldCheck, UserPlus, Trash2, MapPin, Search, 
   CheckCircle2, AlertCircle, RefreshCw, Phone, Mail, Award, Activity, 
   Sprout, ChevronRight, Check, X, Loader2, ArrowRight, FileText, Eye, Video, ExternalLink
} from "lucide-react";
import { toast } from "react-toastify";
import Link from "next/link";
import { useRouter } from "next/navigation";

const fetcher = (url) => fetch(url).then((res) => res.json());

export default function ProgrammeMonitoringPage() {
   const [selectedProgramId, setSelectedProgramId] = useState(null);
   const [searchOfficer, setSearchOfficer] = useState("");
   const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
   const [selectedOfficerToAssign, setSelectedOfficerToAssign] = useState(null);
   const [isAssigning, setIsAssigning] = useState(false);
   const [isRemovingId, setIsRemovingId] = useState(null);
   const [reviewingReportId, setReviewingReportId] = useState(null);
   const [rejectingReport, setRejectingReport] = useState(null);
   const [rejectionReason, setRejectionReason] = useState("");
   const [selectedReport, setSelectedReport] = useState(null);
   const [zoomMedia, setZoomMedia] = useState(null);
   const [activeViewTab, setActiveViewTab] = useState("officers"); // "officers" | "farmers" | "reports"

   // 0. Fetch user session to identify Program Director
   const { data: sessionRes } = useSWR("/api/proxy/auth/verify-vendor", fetcher, { revalidateOnFocus: false });
   const currentUserId = sessionRes?.userId || sessionRes?.id || null;
   const userRole = (sessionRes?.role || "").toLowerCase();
   const isDirector = userRole === 'program director' || userRole === 'director' || userRole.includes('director') || userRole === 'super admin' || userRole === 'admin';
   const router = useRouter();

   // Strict role-based guard: Cluster Supervisors cannot access Programme Monitoring
   useEffect(() => {
      if (userRole && (userRole.includes("supervisor") || userRole === "cluster supervisor")) {
         toast.error("Access restricted: Programme Monitoring is reserved for Program Directors.");
         router.replace("/ecosystem/program-management");
      }
   }, [userRole, router]);

   // 1. Fetch programs (strictly filter for program director)
   const { data: programsRes, isLoading: loadingPrograms, mutate: mutatePrograms } = useSWR(
      "/api/proxy/programs", 
      fetcher, 
      { revalidateOnFocus: true }
   );
   const rawPrograms = programsRes?.data || [];
   const programs = (isDirector && currentUserId)
      ? rawPrograms.filter(p => p.program_director_id === currentUserId)
      : rawPrograms;

   // Auto-select first program if none selected or if selected is not among assigned programs
   useEffect(() => {
      if (programs.length > 0) {
         if (!selectedProgramId || !programs.some(p => p.id === selectedProgramId)) {
            setSelectedProgramId(programs[0].id);
         }
      } else {
         setSelectedProgramId(null);
      }
   }, [programs, selectedProgramId]);

   const currentProgram = programs.find((p) => p.id === selectedProgramId) || programs[0] || null;

   // 2. Fetch assigned field officers for selected program
   const { 
      data: assignedOfficersRes, 
      isLoading: loadingAssignedOfficers, 
      mutate: mutateAssignedOfficers 
   } = useSWR(
      currentProgram ? `/api/proxy/programs/${currentProgram.id}/field-officers` : null,
      fetcher,
      { revalidateOnFocus: true }
   );
   const assignedOfficers = assignedOfficersRes?.data || [];

   // 3. Fetch all available ecosystem field officers
   const { 
      data: availableOfficersRes, 
      isLoading: loadingAvailableOfficers 
   } = useSWR(
      isAssignModalOpen ? "/api/proxy/programs/field-officers/available" : null,
      fetcher
   );
   const availableOfficers = availableOfficersRes?.data || [];

   // 4. Fetch enrolled farmers / verifications for this program
   const {
      data: enrollmentsRes,
      isLoading: loadingEnrollments
   } = useSWR(
      currentProgram ? "/api/proxy/programs/director/enrollments" : null,
      fetcher
   );
   const allEnrollments = enrollmentsRes?.data?.farmers || [];
   const programFarmers = allEnrollments.filter(f => f.program_id === currentProgram?.id);

   // 5. Fetch field officer supervisions & inspection reports for this program
   const {
      data: fieldReportsRes,
      isLoading: loadingFieldReports,
      mutate: mutateFieldReports,
   } = useSWR(
      currentProgram ? `/api/proxy/programs/${currentProgram.id}/field-reports` : null,
      fetcher,
      { revalidateOnFocus: true }
   );
   const programInspections = fieldReportsRes?.data?.inspections || [];
   const programSupervisions = fieldReportsRes?.data?.supervisions || [];
   const totalFieldReports = programInspections.length + programSupervisions.length;

   if (userRole && (userRole.includes("supervisor") || userRole === "cluster supervisor")) {
      return (
         <div className="p-8 text-center text-sm font-bold text-gray-500">
            Access restricted. Redirecting to your dashboard...
         </div>
      );
   }

   // Handle assigning field officer
   const handleAssignOfficer = async () => {
      if (!selectedOfficerToAssign || !currentProgram) return;
      setIsAssigning(true);
      try {
         const res = await fetch(`/api/proxy/programs/${currentProgram.id}/field-officers`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ officerId: selectedOfficerToAssign.id })
         });
         const json = await res.json();
         if (res.ok && json.success) {
            toast.success(json.message || "Field officer successfully assigned to program!");
            setIsAssignModalOpen(false);
            setSelectedOfficerToAssign(null);
            await mutateAssignedOfficers();
         } else {
            toast.error(json.error || "Failed to assign field officer");
         }
      } catch (err) {
         toast.error("Network error while assigning officer");
      } finally {
         setIsAssigning(false);
      }
   };

   const handleReviewInspection = async (reportId, action, reason = "") => {
      if (!currentProgram) return;
      if (action === "reject" && !reason.trim()) {
         toast.error("Please enter a reason for rejecting this inspection report.");
         return;
      }
      setReviewingReportId(reportId);
      try {
         const res = await fetch(`/api/proxy/programs/${currentProgram.id}/field-reports/${reportId}/review`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action, reason }),
         });
         const json = await res.json();
         if (res.ok && json.success) {
            toast.success(json.message || `Inspection report ${action === "approve" ? "approved" : "rejected"}.`);
            setRejectingReport(null);
            setRejectionReason("");
            await mutateFieldReports();
         } else {
            toast.error(json.error || "Failed to update inspection report");
         }
      } catch {
         toast.error("Network error while reviewing inspection report");
      } finally {
         setReviewingReportId(null);
      }
   };

   // Handle removing field officer
   const handleRemoveOfficer = async (officerId) => {
      if (!currentProgram) return;
      if (!confirm("Are you sure you want to remove this field officer from the program?")) return;
      setIsRemovingId(officerId);
      try {
         const res = await fetch(`/api/proxy/programs/${currentProgram.id}/field-officers/${officerId}`, {
            method: "DELETE"
         });
         const json = await res.json();
         if (res.ok && json.success) {
            toast.success("Field officer unassigned from program");
            await mutateAssignedOfficers();
         } else {
            toast.error(json.error || "Failed to remove officer");
         }
      } catch (err) {
         toast.error("Network error");
      } finally {
         setIsRemovingId(null);
      }
   };

   // Filter assigned officers
   const filteredAssignedOfficers = assignedOfficers.filter(o => {
      const q = searchOfficer.toLowerCase();
      const name = `${o.fname || ""} ${o.lname || ""}`.toLowerCase();
      return name.includes(q) || (o.email && o.email.toLowerCase().includes(q)) || (o.role && o.role.toLowerCase().includes(q));
   });

   // Filter available officers (exclude already assigned)
   const assignedIds = new Set(assignedOfficers.map(o => o.officer_id || o.id));
   const unassignedAvailableOfficers = availableOfficers.filter(o => !assignedIds.has(o.id));

   return (
      <div className="space-y-6 pb-20">
         {/* Top Header */}
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
               <div className="flex items-center gap-2">
                  <span className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-xl">
                     <Layers className="w-5 h-5" />
                  </span>
                  <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                     Programme <span className="text-amber-600">Monitoring</span>
                  </h1>
               </div>
               <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Assign ecosystem field officers to programs, orchestrate ground verification teams, and monitor farm progress.
               </p>
            </div>

            <div className="flex items-center gap-3">
               <button
                  onClick={() => setIsAssignModalOpen(true)}
                  disabled={!currentProgram}
                  className="cursor-pointer flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-600/20 transition-all disabled:opacity-50"
               >
                  <UserPlus className="w-4 h-4" />
                  Assign Field Officer
               </button>
            </div>
         </div>

         {/* Program Selector Tabs / Dropdown */}
         {loadingPrograms ? (
            <div className="flex items-center justify-center p-12 bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
               <Loader2 className="w-6 h-6 animate-spin text-amber-600 mr-2" />
               <span className="text-sm text-gray-500 font-medium">Loading programs...</span>
            </div>
         ) : programs.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
               <div className="space-y-1">
                  <p className="text-sm font-bold text-gray-700 dark:text-gray-300">No Programs Assigned</p>
                  <p className="text-xs text-gray-500">You are currently not assigned as a Program Director to any active program. Contact your institution sponsor to assign you to a program.</p>
               </div>
            </div>
         ) : (
            <div className="space-y-4">
               {/* Program Selection Bar */}
               <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                  {programs.map((prog) => {
                     const isSelected = prog.id === currentProgram?.id;
                     return (
                        <button
                           key={prog.id}
                           onClick={() => setSelectedProgramId(prog.id)}
                           className={`cursor-pointer shrink-0 px-4 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-3 border ${
                              isSelected
                                 ? "bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-600/20"
                                 : "bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:border-amber-300"
                           }`}
                        >
                           <Sprout className={`w-4 h-4 ${isSelected ? "text-white" : "text-amber-600"}`} />
                           <div className="text-left">
                              <p className="leading-tight">{prog.name}</p>
                              <p className={`text-[10px] font-normal lowercase tracking-normal ${isSelected ? "text-amber-100" : "text-gray-400"}`}>
                                 {prog.region || "All regions"} • {prog.commodity || "General"}
                              </p>
                           </div>
                        </button>
                     );
                  })}
               </div>

               {/* Selected Program KPI Header */}
               {currentProgram && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                     <Card className="bg-white dark:bg-gray-900 border-none shadow-sm p-4">
                        <div className="flex items-center gap-3">
                           <div className="p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-600 rounded-xl">
                              <Users className="w-5 h-5" />
                           </div>
                           <div className="text-left">
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Assigned Officers</p>
                              <p className="text-2xl font-black text-gray-900 dark:text-white">{assignedOfficers.length}</p>
                              <p className="text-[11px] text-gray-500 font-medium">Field agents monitoring this program</p>
                           </div>
                        </div>
                     </Card>

                     <Card className="bg-white dark:bg-gray-900 border-none shadow-sm p-4">
                        <div className="flex items-center gap-3">
                           <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-xl">
                              <Sprout className="w-5 h-5" />
                           </div>
                           <div className="text-left">
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Enrolled Farmers</p>
                              <p className="text-2xl font-black text-gray-900 dark:text-white">
                                 {currentProgram.enrolled_farmers || programFarmers.length}
                              </p>
                              <p className="text-[11px] text-gray-500 font-medium">
                                 Target: {currentProgram.target_farmers || "500"} farmers
                              </p>
                           </div>
                        </div>
                     </Card>

                     <Card className="bg-white dark:bg-gray-900 border-none shadow-sm p-4">
                        <div className="flex items-center gap-3">
                           <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl">
                              <MapPin className="w-5 h-5" />
                           </div>
                           <div className="text-left">
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Hectares Under Watch</p>
                              <p className="text-2xl font-black text-gray-900 dark:text-white">
                                 {currentProgram.target_hectares || "1,000"} Ha
                              </p>
                              <p className="text-[11px] text-gray-500 font-medium">GIS & boundary tracking ready</p>
                           </div>
                        </div>
                     </Card>

                     <Card className="bg-white dark:bg-gray-900 border-none shadow-sm p-4">
                        <div className="flex items-center gap-3">
                           <div className="p-3 bg-purple-50 dark:bg-purple-900/20 text-purple-600 rounded-xl">
                              <Activity className="w-5 h-5" />
                           </div>
                           <div className="text-left">
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Verification Rate</p>
                              <p className="text-2xl font-black text-gray-900 dark:text-white">
                                 {programFarmers.length > 0 
                                    ? `${Math.round((programFarmers.filter(f => f.program_enrollment_status === 'verified').length / programFarmers.length) * 100)}%` 
                                    : "100%"}
                              </p>
                              <p className="text-[11px] text-gray-500 font-medium">Approved candidate ratio</p>
                           </div>
                        </div>
                     </Card>
                  </div>
               )}

               {/* View Switcher: Assigned Officers vs Enrolled Farmers */}
               <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-2">
                  <div className="flex gap-2">
                     <button
                        onClick={() => setActiveViewTab("officers")}
                        className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                           activeViewTab === "officers"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                              : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        }`}
                     >
                        <Users className="w-4 h-4" />
                        Assigned Field Officers ({assignedOfficers.length})
                     </button>
                     <button
                        onClick={() => setActiveViewTab("farmers")}
                        className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                           activeViewTab === "farmers"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                              : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        }`}
                     >
                        <Sprout className="w-4 h-4" />
                        Enrolled Farmers & Farms ({programFarmers.length})
                     </button>
                     <button
                        onClick={() => setActiveViewTab("reports")}
                        className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                           activeViewTab === "reports"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                              : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        }`}
                     >
                        <FileText className="w-4 h-4" />
                        Supervisions & Reports ({totalFieldReports})
                     </button>
                  </div>

                  {activeViewTab === "officers" && (
                      <div className="flex items-center gap-3">
                         <div className="relative w-64">
                            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                            <input
                               type="text"
                               placeholder="Search officers..."
                               value={searchOfficer}
                               onChange={(e) => setSearchOfficer(e.target.value)}
                               className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl outline-none focus:border-amber-500"
                            />
                         </div>
                         <button
                            onClick={() => setIsAssignModalOpen(true)}
                            disabled={!currentProgram}
                            className="cursor-pointer flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-xs transition-all disabled:opacity-50 shrink-0"
                            title="Assign a field officer to this program"
                         >
                            <UserPlus className="w-3.5 h-3.5" />
                            Assign Officer
                         </button>
                      </div>
                   )}
               </div>

               {/* SECTION 1: Assigned Officers */}
               {activeViewTab === "officers" && (
                  <div className="space-y-4">
                     {loadingAssignedOfficers ? (
                        <div className="p-8 text-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
                           <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
                           <p className="text-xs text-gray-500">Loading assigned field officers...</p>
                        </div>
                     ) : filteredAssignedOfficers.length === 0 ? (
                        <div className="p-12 text-center bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 space-y-4">
                           <div className="w-12 h-12 bg-amber-50 dark:bg-amber-900/20 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                              <Users className="w-6 h-6" />
                           </div>
                           <div>
                              <h3 className="font-bold text-gray-900 dark:text-white text-base">No Field Officers Assigned Yet</h3>
                              <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">
                                 Assign ecosystem field officers to this program so they can conduct farm inspections, capture farm boundaries, and supervise enrolled farmers.
                              </p>
                           </div>
                           <button
                              onClick={() => setIsAssignModalOpen(true)}
                              className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all"
                           >
                              <UserPlus className="w-4 h-4" />
                              Assign First Officer
                           </button>
                        </div>
                     ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                           {filteredAssignedOfficers.map((officer) => (
                              <Card key={officer.id || officer.officer_id} className="bg-white dark:bg-gray-900 border-none shadow-sm p-5 text-left flex flex-col justify-between hover:shadow-md transition-all">
                                 <div>
                                    <div className="flex items-start justify-between">
                                       <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 font-black text-sm flex items-center justify-center">
                                             {officer.fname?.[0]?.toUpperCase() || "O"}{officer.lname?.[0]?.toUpperCase() || "F"}
                                          </div>
                                          <div>
                                             <h4 className="font-bold text-sm text-gray-900 dark:text-white leading-tight">
                                                {officer.fname} {officer.lname}
                                             </h4>
                                             <span className="inline-block mt-0.5 px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded text-[10px] font-bold uppercase tracking-wider">
                                                {officer.role || "Field Officer"}
                                             </span>
                                          </div>
                                       </div>
                                       <span className="px-2 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 text-[10px] font-bold uppercase rounded-full">
                                          Active
                                       </span>
                                    </div>

                                    <div className="mt-4 space-y-2 text-xs text-gray-600 dark:text-gray-400">
                                       {officer.email && (
                                          <div className="flex items-center gap-2">
                                             <Mail className="w-3.5 h-3.5 text-gray-400" />
                                             <span className="truncate">{officer.email}</span>
                                          </div>
                                       )}
                                       {officer.phone && (
                                          <div className="flex items-center gap-2">
                                             <Phone className="w-3.5 h-3.5 text-gray-400" />
                                             <span>{officer.phone}</span>
                                          </div>
                                       )}
                                       <div className="flex items-center gap-2 text-[11px] text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800">
                                          <Activity className="w-3.5 h-3.5 text-amber-500" />
                                          <span>Total inspections: <strong>{officer.total_inspections || 0}</strong></span>
                                       </div>
                                    </div>
                                 </div>

                                 <div className="mt-5 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                                    <span className="text-[10px] text-gray-400 font-medium">
                                       Assigned {officer.assigned_at ? new Date(officer.assigned_at).toLocaleDateString() : "Recently"}
                                    </span>
                                    <button
                                       onClick={() => handleRemoveOfficer(officer.officer_id || officer.id)}
                                       disabled={isRemovingId === (officer.officer_id || officer.id)}
                                       className="cursor-pointer text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all disabled:opacity-50"
                                       title="Remove officer from this program"
                                    >
                                       {isRemovingId === (officer.officer_id || officer.id) ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                       ) : (
                                          <Trash2 className="w-3.5 h-3.5" />
                                       )}
                                       <span>Remove</span>
                                    </button>
                                 </div>
                              </Card>
                           ))}
                        </div>
                     )}
                  </div>
               )}

               {/* SECTION 2: Enrolled Farmers & Farm Verification Status */}
               {activeViewTab === "farmers" && (
                  <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
                     <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                        <div>
                           <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                              Farmers in {currentProgram.name}
                           </h3>
                           <p className="text-xs text-gray-500">
                              These farmers and their farms appear directly in assigned field officers' dashboards for ground verification.
                           </p>
                        </div>
                        <Link
                           href="/ecosystem/program-management/approvals"
                           className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1"
                        >
                           Review Pending Approvals <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                     </div>

                     {loadingEnrollments ? (
                        <div className="p-8 text-center">
                           <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
                           <p className="text-xs text-gray-500">Loading enrolled farmers...</p>
                        </div>
                     ) : programFarmers.length === 0 ? (
                        <div className="p-10 text-center text-gray-400">
                           <Sprout className="w-8 h-8 mx-auto mb-2 opacity-40 text-amber-600" />
                           <p className="text-xs font-bold uppercase tracking-wider">No farmers currently enrolled in this program</p>
                           <p className="text-[11px] text-gray-500 mt-1">
                              When farmers register or apply to this program, they will appear here and in your Approvals queue.
                           </p>
                        </div>
                     ) : (
                        <div className="overflow-x-auto">
                           <table className="w-full text-left text-xs">
                              <thead className="bg-gray-50 dark:bg-gray-800/50 uppercase text-[10px] font-black tracking-wider text-gray-500">
                                 <tr>
                                    <th className="p-3">Farmer</th>
                                    <th className="p-3">AIN / Phone</th>
                                    <th className="p-3">Commodity</th>
                                    <th className="p-3">Farm Size</th>
                                    <th className="p-3">Boundary Mapped</th>
                                    <th className="p-3">Approval Status</th>
                                 </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-medium">
                                 {programFarmers.map((f) => (
                                    <tr key={f.profile_id || f.farmer_id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                                       <td className="p-3">
                                          <p className="font-bold text-gray-900 dark:text-white">{f.fname} {f.lname}</p>
                                          <p className="text-[10px] text-gray-400">{f.email || "No email"}</p>
                                       </td>
                                       <td className="p-3">
                                          <p className="font-mono text-[11px]">{f.ain || "Pending AIN"}</p>
                                          <p className="text-[10px] text-gray-400">{f.phone || "N/A"}</p>
                                       </td>
                                       <td className="p-3">
                                          <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 rounded text-[10px] font-bold uppercase">
                                             {f.commodity || currentProgram.commodity || "General"}
                                          </span>
                                       </td>
                                       <td className="p-3">
                                          {f.farm_size_hectares ? `${f.farm_size_hectares} Ha` : "—"}
                                       </td>
                                       <td className="p-3">
                                          {f.boundary_polygon ? (
                                             <span className="inline-flex items-center gap-1 text-emerald-600 font-bold text-[11px]">
                                                <CheckCircle2 className="w-3.5 h-3.5" /> Mapped
                                             </span>
                                          ) : (
                                             <span className="inline-flex items-center gap-1 text-gray-400 text-[11px]">
                                                Pending field mapping
                                             </span>
                                          )}
                                       </td>
                                       <td className="p-3">
                                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                             f.program_enrollment_status === 'verified'
                                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                : f.program_enrollment_status === 'rejected'
                                                ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400"
                                                : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                                          }`}>
                                             {f.program_enrollment_status === 'verified' ? 'Approved' : f.program_enrollment_status || 'Pending'}
                                          </span>
                                       </td>
                                    </tr>
                                 ))}
                              </tbody>
                           </table>
                        </div>
                     )}
                  </div>
               )}

               {/* SECTION 3: Field Officer Supervisions & Inspection Reports */}
               {activeViewTab === "reports" && (
                  <div className="space-y-6">
                     {loadingFieldReports ? (
                        <div className="p-8 text-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
                           <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
                           <p className="text-xs text-gray-500">Loading field officer supervisions and reports...</p>
                        </div>
                     ) : totalFieldReports === 0 ? (
                        <div className="p-12 text-center bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 space-y-2">
                           <FileText className="w-10 h-10 text-gray-300 mx-auto" />
                           <h3 className="font-bold text-gray-900 dark:text-white text-sm">No Field Supervisions or Reports Yet</h3>
                           <p className="text-xs text-gray-500 max-w-md mx-auto">
                              Field supervisions and inspection reports submitted by officers assigned to {currentProgram.name} will appear here automatically.
                           </p>
                        </div>
                     ) : (
                        <>
                           {/* Farm & Cluster Supervisions */}
                           <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
                              <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                                 <div>
                                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                                       Field Supervisions ({programSupervisions.length})
                                    </h3>
                                    <p className="text-xs text-gray-500">
                                       Stage-by-stage crop supervision logs recorded by assigned field officers.
                                    </p>
                                 </div>
                              </div>
                              {programSupervisions.length === 0 ? (
                                 <div className="p-8 text-center text-xs text-gray-400">No supervision logs recorded yet.</div>
                              ) : (
                                 <div className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {programSupervisions.map((sup) => {
                                       const stages = [
                                          { label: "Clearing", status: sup.clearing_status, notes: sup.clearing_notes },
                                          { label: "Irrigation", status: sup.irrigation_status, notes: sup.irrigation_notes },
                                          { label: "Ridging", status: sup.ridging_status, notes: sup.ridging_notes },
                                          { label: "Weeding", status: sup.weeding_status, notes: sup.weeding_notes },
                                          { label: "Harvesting", status: sup.harvesting_status, notes: sup.harvesting_notes },
                                       ];
                                       return (
                                          <div key={sup.id} className="p-4 space-y-3 hover:bg-gray-50/50 dark:hover:bg-gray-800/20">
                                             <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                   <p className="font-bold text-sm text-gray-900 dark:text-white">
                                                      {sup.farmer_name || sup.cluster_name || "Supervised Farm / Cluster"}
                                                      {sup.commodity ? ` • ${sup.commodity}` : ""}
                                                   </p>
                                                   <p className="text-[11px] text-gray-500">
                                                      Officer: <strong className="text-gray-700 dark:text-gray-300">{sup.officer_name || "Field Officer"}</strong>
                                                      {sup.officer_role ? ` (${sup.officer_role})` : ""}
                                                   </p>
                                                </div>
                                                <span className="text-[10px] font-bold text-gray-400">
                                                   Updated {sup.updated_at ? new Date(sup.updated_at).toLocaleDateString() : "Recently"}
                                                </span>
                                             </div>
                                             <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                                {stages.map((st) => (
                                                   <div key={st.label} className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                                                      <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">{st.label}</p>
                                                      <p className={`text-xs font-bold capitalize mt-0.5 ${
                                                         st.status === "completed" || st.status === "approved"
                                                            ? "text-emerald-600"
                                                            : st.status === "in_progress"
                                                            ? "text-amber-600"
                                                            : "text-gray-600 dark:text-gray-300"
                                                      }`}>
                                                         {(st.status || "pending").replace(/_/g, " ")}
                                                      </p>
                                                      {st.notes && (
                                                         <p className="text-[10px] text-gray-500 mt-1 line-clamp-2" title={st.notes}>{st.notes}</p>
                                                      )}
                                                   </div>
                                                ))}
                                             </div>
                                          </div>
                                       );
                                    })}
                                 </div>
                              )}
                           </div>

                           {/* Field Inspection & Verification Reports */}
                           <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
                              <div className="p-4 border-b border-gray-100 dark:border-gray-800">
                                 <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                                    Field Inspection Reports ({programInspections.length})
                                 </h3>
                                 <p className="text-xs text-gray-500">
                                    Geotagged farm inspection and verification reports submitted by field officers.
                                 </p>
                              </div>
                              {programInspections.length === 0 ? (
                                 <div className="p-8 text-center text-xs text-gray-400">No inspection reports submitted yet.</div>
                              ) : (
                                 <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                       <thead className="bg-gray-50 dark:bg-gray-800/50 uppercase text-[10px] font-black tracking-wider text-gray-500">
                                          <tr>
                                             <th className="p-3">Officer</th>
                                             <th className="p-3">Farmer / Cluster</th>
                                             <th className="p-3">Status</th>
                                             <th className="p-3">Notes / Findings</th>
                                             <th className="p-3">GPS / Evidence</th>
                                             <th className="p-3">Date</th>
                                             <th className="p-3 text-right">Actions</th>
                                          </tr>
                                       </thead>
                                       <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-medium">
                                          {programInspections.map((rep) => {
                                             const stLower = (rep.status || "pending").toLowerCase();
                                             const isApprovedRep = ["verified", "approved", "pass"].includes(stLower);
                                             const isRejectedRep = ["rejected", "failed", "fail"].includes(stLower);
                                             return (
                                             <tr
                                                key={rep.id}
                                                onClick={() => setSelectedReport(rep)}
                                                className="hover:bg-amber-50/40 dark:hover:bg-gray-800/40 cursor-pointer transition-colors"
                                                title="Click row to view full inspection report, photos & video"
                                             >
                                                <td className="p-3">
                                                   <p className="font-bold text-gray-900 dark:text-white">{rep.officer_name || "Field Officer"}</p>
                                                   <p className="text-[10px] text-gray-400 uppercase">{rep.officer_role || "Officer"}</p>
                                                </td>
                                                <td className="p-3">
                                                   <p className="font-bold text-gray-800 dark:text-gray-200">{rep.farmer_name || rep.cluster_name || "—"}</p>
                                                   {rep.commodity && <p className="text-[10px] text-gray-400">{rep.commodity}</p>}
                                                </td>
                                                <td className="p-3">
                                                   <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                      isApprovedRep
                                                         ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                         : isRejectedRep
                                                         ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400"
                                                         : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                                                   }`}>
                                                      {rep.status || "Pending"}
                                                   </span>
                                                   {rep.rejection_reason && (
                                                      <p className="text-[10px] text-red-500 mt-1 max-w-[180px]" title={rep.rejection_reason}>
                                                         Reason: {rep.rejection_reason}
                                                      </p>
                                                   )}
                                                </td>
                                                <td className="p-3 max-w-xs">
                                                   <p className="text-gray-600 dark:text-gray-300 line-clamp-2">{rep.notes || "No notes"}</p>
                                                </td>
                                                <td className="p-3">
                                                   <div className="flex flex-col gap-1">
                                                      {rep.latitude && rep.longitude && (
                                                         <span className="text-[10px] font-mono text-gray-500">
                                                            {Number(rep.latitude).toFixed(4)}, {Number(rep.longitude).toFixed(4)}
                                                         </span>
                                                      )}
                                                      <div className="flex flex-wrap items-center gap-2">
                                                         {Array.isArray(rep.image_urls) && rep.image_urls.length > 0 && (
                                                            <span className="text-[10px] font-bold text-amber-600 inline-flex items-center gap-1">
                                                               <Eye className="w-3 h-3" /> {rep.image_urls.length} Photo(s)
                                                            </span>
                                                         )}
                                                         {rep.video_url && (
                                                            <span className="text-[10px] font-bold text-indigo-600 inline-flex items-center gap-1">
                                                               <Video className="w-3 h-3" /> Video
                                                            </span>
                                                         )}
                                                      </div>
                                                   </div>
                                                </td>
                                                <td className="p-3 text-gray-400">
                                                   {rep.timestamp_recorded || rep.created_at
                                                      ? new Date(rep.timestamp_recorded || rep.created_at).toLocaleDateString()
                                                      : "—"}
                                                </td>
                                                <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                                                   <div className="inline-flex items-center gap-1.5">
                                                      <button
                                                         type="button"
                                                         onClick={() => setSelectedReport(rep)}
                                                         className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                                      >
                                                         <Eye className="w-3 h-3" /> View
                                                      </button>
                                                      {!isApprovedRep && !isRejectedRep && (
                                                         <>
                                                            <button
                                                               type="button"
                                                               onClick={() => handleReviewInspection(rep.id, "approve")}
                                                               disabled={reviewingReportId === rep.id}
                                                               className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                                            >
                                                               <Check className="w-3 h-3" /> Approve
                                                            </button>
                                                            <button
                                                               type="button"
                                                               onClick={() => { setRejectingReport(rep); setRejectionReason(""); }}
                                                               disabled={reviewingReportId === rep.id}
                                                               className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                                            >
                                                               <X className="w-3 h-3" /> Reject
                                                            </button>
                                                         </>
                                                      )}
                                                   </div>
                                                </td>
                                             </tr>
                                             );
                                          })}
                                       </tbody>
                                    </table>
                                 </div>
                              )}
                           </div>
                        </>
                     )}
                  </div>
               )}
            </div>
         )}

         {/* MODAL: Assign Ecosystem Field Officer */}
         {isAssignModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
               <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl max-w-xl w-full p-6 border border-gray-100 dark:border-gray-800 space-y-5 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
                     <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-amber-50 dark:bg-amber-900/30 text-amber-600 rounded-xl">
                           <UserPlus className="w-5 h-5" />
                        </div>
                        <div>
                           <h3 className="font-black text-base text-gray-900 dark:text-white">
                              Assign Field Officer
                           </h3>
                           <p className="text-xs text-gray-500">
                              Program: <strong className="text-amber-600">{currentProgram?.name}</strong>
                           </p>
                        </div>
                     </div>
                     <button
                        onClick={() => { setIsAssignModalOpen(false); setSelectedOfficerToAssign(null); }}
                        className="cursor-pointer p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl text-gray-400 hover:text-gray-600"
                     >
                        <X className="w-5 h-5" />
                     </button>
                  </div>

                  <div>
                     <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                        Select an accredited Field Officer, Agronomist, or Enumerator from the ecosystem to assign to this program:
                     </p>

                     {loadingAvailableOfficers ? (
                        <div className="p-8 text-center">
                           <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
                           <p className="text-xs text-gray-500">Loading ecosystem officers...</p>
                        </div>
                     ) : unassignedAvailableOfficers.length === 0 ? (
                        <div className="p-8 text-center bg-gray-50 dark:bg-gray-800/40 rounded-2xl">
                           <Users className="w-8 h-8 text-gray-400 mx-auto mb-2 opacity-50" />
                           <p className="text-xs font-bold text-gray-700 dark:text-gray-300">No additional field officers available</p>
                           <p className="text-[11px] text-gray-400 mt-1">All qualified field officers are already assigned to this program.</p>
                        </div>
                     ) : (
                        <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                           {unassignedAvailableOfficers.map((officer) => {
                              const isSelected = selectedOfficerToAssign?.id === officer.id;
                              return (
                                 <button
                                    key={officer.id}
                                    type="button"
                                    onClick={() => setSelectedOfficerToAssign(officer)}
                                    className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                                       isSelected
                                          ? "bg-amber-50 dark:bg-amber-900/20 border-amber-500 shadow-sm"
                                          : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-amber-300"
                                    }`}
                                 >
                                    <div className="flex items-center gap-3">
                                       <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                                          isSelected ? "bg-amber-600 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                                       }`}>
                                          {officer.fname?.[0] || "O"}{officer.lname?.[0] || "F"}
                                       </div>
                                       <div>
                                          <p className="font-bold text-xs text-gray-900 dark:text-white">
                                             {officer.fname} {officer.lname}
                                          </p>
                                          <p className="text-[10px] text-gray-400">
                                             {officer.email || officer.phone || "No contact"} • <span className="font-semibold text-amber-600">{officer.role || "Field Officer"}</span>
                                          </p>
                                       </div>
                                    </div>
                                    {isSelected && <Check className="w-4 h-4 text-amber-600" />}
                                 </button>
                              );
                           })}
                        </div>
                     )}
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                     <button
                        type="button"
                        onClick={() => { setIsAssignModalOpen(false); setSelectedOfficerToAssign(null); }}
                        className="cursor-pointer px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl"
                     >
                        Cancel
                     </button>
                     <button
                        type="button"
                        onClick={handleAssignOfficer}
                        disabled={!selectedOfficerToAssign || isAssigning}
                        className="cursor-pointer px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-600/20 transition-all disabled:opacity-50 flex items-center gap-2"
                     >
                        {isAssigning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {isAssigning ? "Assigning..." : "Confirm Assignment"}
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* MODAL: Full Field Inspection Report Details (Photos, Video & GPS) */}
         {selectedReport && (() => {
            const repLower = String(selectedReport.status || "pending").toLowerCase();
            const isRepApproved = ["verified", "approved", "pass"].includes(repLower);
            const isRepRejected = ["rejected", "failed", "fail"].includes(repLower);
            const images = Array.isArray(selectedReport.image_urls) ? selectedReport.image_urls.filter(Boolean) : [];
            const geoMeta = selectedReport.geospatial_metadata && typeof selectedReport.geospatial_metadata === "object"
               ? selectedReport.geospatial_metadata
               : null;
            return (
               <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                  <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                     {/* Modal Header */}
                     <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-amber-50/70 dark:bg-amber-950/20 shrink-0">
                        <div>
                           <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-black text-base sm:text-lg text-gray-900 dark:text-white">
                                 Field Inspection Report Details
                              </h3>
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                 isRepApproved
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    : isRepRejected
                                    ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                    : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                              }`}>
                                 {selectedReport.status || "Pending"}
                              </span>
                           </div>
                           <p className="text-xs text-gray-500 mt-0.5">
                              Recorded {selectedReport.timestamp_recorded || selectedReport.created_at
                                 ? new Date(selectedReport.timestamp_recorded || selectedReport.created_at).toLocaleString()
                                 : "Recently"}
                           </p>
                        </div>
                        <button
                           type="button"
                           onClick={() => setSelectedReport(null)}
                           className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                        >
                           <X className="w-5 h-5" />
                        </button>
                     </div>

                     {/* Scrollable Body */}
                     <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
                        {/* Officer & Farmer Summary */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1">
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Submitted By Field Officer</p>
                              <p className="font-black text-sm text-gray-900 dark:text-white">{selectedReport.officer_name || "Field Officer"}</p>
                              <p className="text-gray-500 capitalize">{selectedReport.officer_role || "Field Officer"}</p>
                              {selectedReport.officer_email && (
                                 <a href={`mailto:${selectedReport.officer_email}`} className="text-amber-600 hover:underline inline-flex items-center gap-1 pt-0.5 font-semibold">
                                    <Mail className="w-3 h-3" /> {selectedReport.officer_email}
                                 </a>
                              )}
                           </div>

                           <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1">
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Inspected Farmer / Cluster</p>
                              <p className="font-black text-sm text-gray-900 dark:text-white">
                                 {selectedReport.farmer_name || selectedReport.cluster_name || "Assigned Farm"}
                              </p>
                              {selectedReport.commodity && (
                                 <p className="text-emerald-600 dark:text-emerald-400 font-bold">Commodity: {selectedReport.commodity}</p>
                              )}
                              {selectedReport.cluster_name && (
                                 <p className="text-gray-500">Cluster: {selectedReport.cluster_name}</p>
                              )}
                           </div>
                        </div>

                        {/* Geospatial Coordinates */}
                        <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/50 flex flex-wrap items-center justify-between gap-3">
                           <div className="space-y-0.5">
                              <p className="text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                 <MapPin className="w-3.5 h-3.5" /> Geotagged Inspection Location
                              </p>
                              {selectedReport.latitude && selectedReport.longitude ? (
                                 <p className="font-mono font-bold text-gray-800 dark:text-gray-200">
                                    Lat: {Number(selectedReport.latitude).toFixed(6)}, Lng: {Number(selectedReport.longitude).toFixed(6)}
                                    {geoMeta?.accuracy ? ` (Accuracy: ±${Math.round(geoMeta.accuracy)}m)` : ""}
                                 </p>
                              ) : (
                                 <p className="text-gray-500 italic">No GPS coordinates captured with this report</p>
                              )}
                           </div>
                           {selectedReport.latitude && selectedReport.longitude && (
                              <a
                                 href={`https://www.google.com/maps?q=${selectedReport.latitude},${selectedReport.longitude}`}
                                 target="_blank"
                                 rel="noreferrer"
                                 className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs"
                              >
                                 <ExternalLink className="w-3.5 h-3.5" /> View on Map
                              </a>
                           )}
                        </div>

                        {/* Full Notes & Findings */}
                        <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1.5">
                           <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Inspection Findings &amp; Notes</p>
                           <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-wrap">
                              {selectedReport.notes || "No field notes provided."}
                           </p>
                           {selectedReport.rejection_reason && (
                              <div className="mt-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300">
                                 <strong>Rejection Reason:</strong> {selectedReport.rejection_reason}
                              </div>
                           )}
                        </div>

                        {/* Evidence Photos */}
                        <div className="space-y-2.5">
                           <div className="flex items-center justify-between">
                              <p className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                                 Inspection Photos ({images.length})
                              </p>
                           </div>
                           {images.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                 {images.map((src, idx) => {
                                    const looksLikeVideo =
                                       typeof src === "string" &&
                                       (src.startsWith("data:video/") || /\.(mp4|webm|mov|ogg)(\?|$)/i.test(src));
                                    return (
                                       <div
                                          key={idx}
                                          className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-black aspect-video relative group"
                                       >
                                          {looksLikeVideo ? (
                                             <video controls playsInline className="w-full h-full object-contain" src={src} />
                                          ) : (
                                             <button
                                                type="button"
                                                onClick={() => setZoomMedia(src)}
                                                className="w-full h-full cursor-pointer block relative"
                                             >
                                                <img
                                                   src={src}
                                                   alt={`Inspection photo ${idx + 1}`}
                                                   className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                                />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                                                   <Eye className="w-5 h-5 text-white" />
                                                </div>
                                             </button>
                                          )}
                                       </div>
                                    );
                                 })}
                              </div>
                           ) : (
                              <div className="p-4 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 text-center text-gray-400">
                                 No photos attached to this report.
                              </div>
                           )}
                        </div>

                        {/* Evidence Video */}
                        {selectedReport.video_url && (
                           <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                 <p className="text-[10px] font-black uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                                    <Video className="w-3.5 h-3.5 text-indigo-500" /> Field Inspection Video
                                 </p>
                                 <a
                                    href={selectedReport.video_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[11px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                                 >
                                    <ExternalLink className="w-3 h-3" /> Open Video
                                 </a>
                              </div>
                              <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-black">
                                 <video
                                    controls
                                    playsInline
                                    className="w-full max-h-80 object-contain mx-auto"
                                    src={selectedReport.video_url}
                                 />
                              </div>
                           </div>
                        )}
                     </div>

                     {/* Modal Footer */}
                     <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
                        <button
                           type="button"
                           onClick={() => setSelectedReport(null)}
                           className="px-4 py-2 text-xs font-bold rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                        >
                           Close
                        </button>
                        {!isRepApproved && !isRepRejected && (
                           <div className="flex items-center gap-2">
                              <button
                                 type="button"
                                 onClick={() => {
                                    const repToReject = selectedReport;
                                    setSelectedReport(null);
                                    setRejectingReport(repToReject);
                                    setRejectionReason("");
                                 }}
                                 className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                 <X className="w-3.5 h-3.5" /> Reject Report
                              </button>
                              <button
                                 type="button"
                                 disabled={reviewingReportId === selectedReport.id}
                                 onClick={async () => {
                                    await handleReviewInspection(selectedReport.id, "approve");
                                    setSelectedReport(null);
                                 }}
                                 className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                 <Check className="w-3.5 h-3.5" /> Approve Inspection
                              </button>
                           </div>
                        )}
                     </div>
                  </div>
               </div>
            );
         })()}

         {/* Lightbox Zoom for Inspection Photos */}
         {zoomMedia && (
            <div
               className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
               onClick={() => setZoomMedia(null)}
            >
               <div className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                  <button
                     type="button"
                     onClick={() => setZoomMedia(null)}
                     className="absolute -top-10 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                     <X className="w-5 h-5" />
                  </button>
                  <img src={zoomMedia} alt="Inspection Zoom" className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl" />
               </div>
            </div>
         )}

         {/* MODAL: Reject Inspection Report with Reason */}
         {rejectingReport && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
               <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl max-w-md w-full p-6 border border-gray-100 dark:border-gray-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
                     <div>
                        <h3 className="font-black text-base text-gray-900 dark:text-white">Reject Field Inspection</h3>
                        <p className="text-xs text-gray-500">
                           Officer: <strong>{rejectingReport.officer_name || "Field Officer"}</strong> • Farmer: <strong>{rejectingReport.farmer_name || "—"}</strong>
                        </p>
                     </div>
                     <button type="button" onClick={() => setRejectingReport(null)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800">
                        <X className="w-4 h-4" />
                     </button>
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                        Reason for Rejection <span className="text-red-500">*</span>
                     </label>
                     <textarea
                        rows={4}
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Explain what is missing or inaccurate (this will be emailed to the field officer and shown on their dashboard)..."
                        className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-xs outline-none focus:ring-2 focus:ring-red-500"
                     />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                     <button
                        type="button"
                        onClick={() => setRejectingReport(null)}
                        className="px-4 py-2 text-xs font-bold rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                     >
                        Cancel
                     </button>
                     <button
                        type="button"
                        onClick={() => handleReviewInspection(rejectingReport.id, "reject", rejectionReason)}
                        disabled={reviewingReportId === rejectingReport.id || !rejectionReason.trim()}
                        className="px-4 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 cursor-pointer"
                     >
                        {reviewingReportId === rejectingReport.id ? "Rejecting..." : "Confirm Reject & Notify"}
                     </button>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
}
