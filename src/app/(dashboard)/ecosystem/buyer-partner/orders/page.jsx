"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { useState, useEffect, Suspense } from "react";
import { Search, Filter, ShoppingCart, Clock, CheckCircle, AlertCircle, Package, ShieldCheck, Truck, MapPin, X, Loader2, Phone, Mail, MessageSquare } from "lucide-react";
import { useBuyerData } from "../useBuyerData";
import { Button } from "@/components/ui/Button";
import { useSearchParams, useRouter } from "next/navigation";

export default function OrdersPage() {
   return (
      <Suspense fallback={<div className="text-center py-20 animate-pulse font-black text-gray-300">Loading Orders...</div>}>
         <OrdersContent />
      </Suspense>
   );
}

function OrdersContent() {
   const { loading, buyerOrders, forwardContracts, payForOrder, verifyOrderPayment, confirmOrderDelivery } = useBuyerData();
   const [filteredOrders, setFilteredOrders] = useState([]);
   const [filteredContracts, setFilteredContracts] = useState([]);
   const [activeTab, setActiveTab] = useState("marketplace");
   const [searchTerm, setSearchTerm] = useState("");
   const [statusFilter, setStatusFilter] = useState("");
   const searchParams = useSearchParams();
   const router = useRouter();

   const statuses = [
      "PENDING",
      "PAYMENT_PROCESSING",
      "PAYMENT_PENDING_FINANCE",
      "READY_FOR_SALES",
      "ASSIGNED",
      "PROCESSING",
      "IN_TRANSIT",
      "AWAITING_BUYER_CONFIRMATION",
      "AWAITING_LOGISTICS_CONFIRMATION",
      "DELIVERED",
      "CANCELLED",
   ];

   useEffect(() => {
      const reference = searchParams.get("reference");
      if (reference) {
         verifyOrderPayment(reference).then(() => {
            router.replace("/ecosystem/buyer-partner/orders", { scroll: false });
         });
      }
   }, [searchParams, verifyOrderPayment, router]);

   useEffect(() => {
      setFilteredOrders(buyerOrders || []);
      setFilteredContracts(forwardContracts || []);
   }, [buyerOrders, forwardContracts]);

   useEffect(() => {
      let filtered = buyerOrders || [];

      if (searchTerm) {
         filtered = filtered.filter(
            (order) =>
               order.id?.includes(searchTerm) || order.buyer_name?.toLowerCase().includes(searchTerm.toLowerCase()),
         );
      }

      if (statusFilter) {
         filtered = filtered.filter((order) => order.status.toUpperCase() === statusFilter);
      }
      setFilteredOrders(filtered);

      let filteredC = forwardContracts || [];
      if (searchTerm) {
         filteredC = filteredC.filter(c => c.commodity?.toLowerCase().includes(searchTerm.toLowerCase()));
      }
      setFilteredContracts(filteredC);
   }, [searchTerm, statusFilter, buyerOrders, forwardContracts]);

   return (
      <div className="space-y-8">
         <div>
            <h1 className="text-4xl font-black text-(--foreground) tracking-tight">My Orders</h1>
            <p className="text-sm text-gray-500 font-bold uppercase tracking-widest mt-1">Track and manage your agricultural input purchases</p>
         </div>

         <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-grow flex gap-4 p-4 bg-white dark:bg-gray-950 rounded-3xl border border-gray-100 dark:border-gray-900 shadow-xl">
               <div className="flex-grow relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 w-4 h-4" />
                  <input 
                     type="text" 
                     placeholder="Search order ID or vendor..." 
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="w-full bg-gray-50 dark:bg-gray-900 border-none pl-12 pr-4 py-3 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" 
                  />
               </div>
               <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-6 py-3 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl font-black text-[10px] uppercase tracking-widest focus:ring-2 focus:ring-indigo-500"
               >
                  <option value="">All Statuses</option>
                  {statuses.map((status) => (
                     <option key={status} value={status}>{status}</option>
                  ))}
               </select>
            </div>
         </div>

         {/* Tabs */}
         <div className="flex gap-4 border-b border-gray-100 dark:border-gray-800 pb-1">
            <button
               onClick={() => setActiveTab("marketplace")}
               className={`pb-4 px-2 font-black text-sm uppercase tracking-widest transition-all ${activeTab === "marketplace" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-gray-400 hover:text-gray-600"}`}
            >
               Marketplace Orders
            </button>
            <button
               onClick={() => setActiveTab("pre-harvest")}
               className={`pb-4 px-2 font-black text-sm uppercase tracking-widest transition-all ${activeTab === "pre-harvest" ? "text-amber-600 border-b-2 border-amber-600" : "text-gray-400 hover:text-gray-600"}`}
            >
               Pre-Harvest Contracts
            </button>
         </div>

         <Card className="border-none shadow-2xl bg-white dark:bg-gray-950 rounded-[2.5rem] overflow-hidden">
            <CardHeader className="p-6 sm:p-8 border-b border-gray-50 dark:border-gray-900">
               <CardTitle className="text-xl font-black flex items-center gap-3">
                  <ShoppingCart className={activeTab === "marketplace" ? "text-indigo-600" : "text-amber-600"} /> 
                  {activeTab === "marketplace" ? "Ecosystem Procurement Orders" : "Forward Contracts"} 
                  ({activeTab === "marketplace" ? filteredOrders.length : filteredContracts.length})
               </CardTitle>
            </CardHeader>
            <CardContent className="p-6 sm:p-8">
               {loading ? (
                  <div className="text-center py-20 animate-pulse font-black text-gray-300">Loading Orders...</div>
               ) : activeTab === "marketplace" ? (
                  filteredOrders.length > 0 ? (
                     <div className="space-y-4">
                        {filteredOrders.map((order) => (
                           <OrderRow key={order.id} order={order} onPay={payForOrder} onConfirmDelivery={confirmOrderDelivery} />
                        ))}
                     </div>
                  ) : (
                     <div className="text-center py-20 bg-gray-50 dark:bg-gray-900 rounded-3xl border-2 border-dashed border-gray-100 dark:border-gray-900">
                        <Package className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No ecosystem procurement orders found</p>
                     </div>
                  )
               ) : (
                  filteredContracts.length > 0 ? (
                     <div className="space-y-4">
                        {filteredContracts.map((contract) => (
                           <ContractRow key={contract.id} contract={contract} />
                        ))}
                     </div>
                  ) : (
                     <div className="text-center py-20 bg-gray-50 dark:bg-gray-900 rounded-3xl border-2 border-dashed border-gray-100 dark:border-gray-900">
                        <Package className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No forward contracts found</p>
                     </div>
                  )
               )}
            </CardContent>
         </Card>
      </div>
   );
}

function OrderRow({ order, onPay, onConfirmDelivery }) {
   const [paying, setPaying] = useState(false);
   const [confirmModalOpen, setConfirmModalOpen] = useState(false);
   const [confirmNotes, setConfirmNotes] = useState("Goods inspected and received in good condition.");
   const [confirmingDelivery, setConfirmingDelivery] = useState(false);

   const getStatusInfo = (status) => {
      const s = (status || "").toUpperCase();
      switch (s) {
         case "PENDING":
            return { icon: <Clock className="w-3 h-3" />, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400" };
         case "PAYMENT_PROCESSING":
         case "PAYMENT_PENDING_FINANCE":
            return { icon: <Clock className="w-3 h-3" />, color: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400" };
         case "READY_FOR_SALES":
         case "PROCESSING":
         case "PROCESSED":
         case "IN_PROGRESS":
            return { icon: <ShoppingCart className="w-3 h-3" />, color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400" };
         case "PAID":
         case "CONFIRMED":
            return { icon: <CheckCircle className="w-3 h-3" />, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" };
         case "ASSIGNED":
         case "SHIPPED":
         case "IN_TRANSIT":
            return { icon: <Truck className="w-3 h-3" />, color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400" };
         case "AWAITING_BUYER_CONFIRMATION":
            return { icon: <Clock className="w-3 h-3" />, color: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" };
         case "AWAITING_LOGISTICS_CONFIRMATION":
            return { icon: <Clock className="w-3 h-3" />, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" };
         case "DELIVERED":
            return { icon: <CheckCircle className="w-3 h-3" />, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400" };
         case "CANCELLED":
            return { icon: <AlertCircle className="w-3 h-3" />, color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400" };
         default:
            return { icon: null, color: "bg-gray-100 text-gray-700" };
      }
   };

   const handlePayment = async () => {
      setPaying(true);
      await onPay(order.id);
      setPaying(false);
   };

   const handleSubmitDeliveryConfirmation = async () => {
      if (!onConfirmDelivery) return;
      setConfirmingDelivery(true);
      const result = await onConfirmDelivery(order.id, confirmNotes);
      setConfirmingDelivery(false);
      if (result) {
         setConfirmModalOpen(false);
      }
   };

   const { icon, color } = getStatusInfo(order.status);
   const itemsList = Array.isArray(order.items) ? order.items : [];
   const itemCount = itemsList.length;
   const itemsSummary =
      itemsList.length > 0
         ? itemsList.map((i) => `${i.product_name || "Commodity"} (${i.quantity})`).join(", ")
         : order.buyer_name || "Ecosystem Order";
   const statusLower = (order.status || "").toLowerCase();
   const canBuyerConfirmDelivery = Boolean(
      order.distributor_id &&
      !order.buyer_confirmed_delivery &&
      ["assigned", "processing", "in_progress", "shipped", "in_transit", "awaiting_buyer_confirmation"].includes(statusLower)
   );
   const formatWhatsAppLink = (phone) => {
      if (!phone) return null;
      let clean = String(phone).replace(/[^0-9]/g, "");
      if (clean.startsWith("0")) clean = "234" + clean.slice(1);
      const msg = encodeURIComponent(
         `Hello ${order.logistics_partner_name || "Logistics Team"}, regarding Order #${order.id.split("-")[0]} (Ticket #${order.logistics_ticket_number || "Pending"}).`
      );
      return `https://wa.me/${clean}?text=${msg}`;
   };

   return (
      <div className="p-5 sm:p-6 bg-gray-50/50 dark:bg-gray-900/30 rounded-3xl border border-gray-100 dark:border-gray-800 flex flex-col gap-5 hover:shadow-lg transition-all group text-left">
         <div className="flex flex-col lg:flex-row justify-between items-start gap-5">
            <div className="flex items-start gap-4 min-w-0">
               <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white dark:bg-gray-800 rounded-2xl flex items-center justify-center shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors shrink-0">
                  <Package size={24} />
               </div>
               <div className="min-w-0 space-y-1.5">
                  <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-white leading-snug break-words">
                     {itemsSummary}
                  </h3>
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                     Order ID: <span className="font-mono text-gray-500 dark:text-gray-300">{order.id.split('-')[0]}</span>
                     {" "}• {itemCount} {itemCount === 1 ? "item" : "items"}
                     {order.delivery_address ? ` • Drop: ${order.delivery_address}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                     {order.payment_status && order.payment_status !== "unpaid" && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-1 rounded-lg">
                           <ShieldCheck size={11} /> {order.payment_status.replaceAll("_", " ")}
                        </span>
                     )}
                     {order.logistics_ticket_id && (
                        <>
                           <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg ${order.logistics_confirmed_delivery ? "text-emerald-700 bg-emerald-50 dark:bg-emerald-900/20" : "text-amber-700 bg-amber-50 dark:bg-amber-900/20"}`}>
                              <Truck size={11} /> {order.logistics_confirmed_delivery ? "Logistics POD Submitted" : "In Logistics Transit"}
                           </span>
                           <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg ${order.buyer_confirmed_delivery ? "text-emerald-700 bg-emerald-50 dark:bg-emerald-900/20" : "text-blue-700 bg-blue-50 dark:bg-blue-900/20"}`}>
                              <CheckCircle size={11} /> {order.buyer_confirmed_delivery ? "You Confirmed Receipt" : "Awaiting Your Confirmation"}
                           </span>
                        </>
                     )}
                  </div>
               </div>
            </div>

            <div className="flex flex-col items-start lg:items-end shrink-0 gap-2.5 w-full lg:w-auto">
               <p className="text-2xl font-black tracking-tighter text-gray-900 dark:text-white">
                  ₦{parseFloat(order.total_amount).toLocaleString()}
               </p>
               <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                     {new Date(order.created_at).toLocaleDateString()}
                  </span>
                  <span className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap ${color}`}>
                     {icon} {(order.status || "").replace(/_/g, " ")}
                  </span>
               </div>

               {order.status === "pending" && (
                  <Button
                     onClick={handlePayment}
                     disabled={paying}
                     className="mt-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-2.5 h-auto text-[11px] font-black uppercase tracking-wider shadow-lg shadow-indigo-500/20"
                  >
                     {paying ? "Processing..." : "Pay with Paystack"}
                  </Button>
               )}
               {order.status === "payment_pending_finance" && (
                  <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-violet-600">
                     Awaiting finance confirmation
                  </p>
               )}
               {canBuyerConfirmDelivery && (
                  <Button
                     onClick={() => {
                        setConfirmNotes("Goods inspected and received in good condition.");
                        setConfirmModalOpen(true);
                     }}
                     className="mt-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-5 py-2.5 h-auto text-[11px] font-black uppercase tracking-wider shadow-lg shadow-emerald-500/20 inline-flex items-center gap-2"
                  >
                     <CheckCircle className="w-4 h-4 shrink-0" />
                     <span>Confirm Delivery Received</span>
                  </Button>
               )}
            </div>
         </div>

         {/* Assigned Logistics Provider, Contact Details & POD Panel */}
         {order.distributor_id && (
            <div className="p-4 rounded-2xl bg-white dark:bg-gray-900/70 border border-gray-200/80 dark:border-gray-800 space-y-3 text-xs">
               <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100 dark:border-gray-800">
                  <div className="flex flex-wrap items-center gap-2">
                     <Truck className="w-4 h-4 text-indigo-500 shrink-0" />
                     <span className="font-black text-sm text-gray-900 dark:text-white">
                        {order.logistics_partner_name || "Assigned Logistics Carrier"}
                     </span>
                     {order.logistics_contact_name && order.logistics_contact_name !== order.logistics_partner_name && (
                        <span className="text-gray-500 dark:text-gray-400">
                           (Rep: {order.logistics_contact_name})
                        </span>
                     )}
                  </div>
                  {order.logistics_ticket_number && (
                     <span className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold">
                        Ticket #{order.logistics_ticket_number}
                        {order.logistics_ticket_status ? ` • ${order.logistics_ticket_status.replace(/_/g, " ")}` : ""}
                     </span>
                  )}
               </div>

               <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {/* Column 1: Direct Contact (Phone, WhatsApp, Email) */}
                  <div className="space-y-1.5">
                     <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                        Logistics Contact
                     </p>
                     <div className="flex flex-wrap items-center gap-2">
                        {order.logistics_partner_phone ? (
                           <>
                              <a
                                 href={`tel:${order.logistics_partner_phone}`}
                                 className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] transition"
                              >
                                 <Phone className="w-3 h-3 shrink-0" />
                                 <span>{order.logistics_partner_phone}</span>
                              </a>
                              <a
                                 href={formatWhatsAppLink(order.logistics_partner_phone)}
                                 target="_blank"
                                 rel="noreferrer"
                                 className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-green-500/10 hover:bg-green-500/20 text-green-600 dark:text-green-400 font-bold text-[11px] transition"
                              >
                                 <MessageSquare className="w-3 h-3 shrink-0" />
                                 <span>WhatsApp</span>
                              </a>
                           </>
                        ) : (
                           <span className="text-gray-400 italic">No phone listed</span>
                        )}
                     </div>
                     {order.logistics_partner_email ? (
                        <a
                           href={`mailto:${order.logistics_partner_email}`}
                           className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline break-all"
                        >
                           <Mail className="w-3.5 h-3.5 shrink-0" />
                           <span>{order.logistics_partner_email}</span>
                        </a>
                     ) : (
                        <p className="text-[11px] text-gray-400 italic">No email listed</p>
                     )}
                  </div>

                  {/* Column 2: Vehicle & Haulage Fee */}
                  <div className="space-y-1">
                     <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                        Assigned Vehicle
                     </p>
                     <p className="font-bold text-gray-800 dark:text-gray-200">
                        {order.vehicle_title || "Assigned Dispatch Vehicle"}
                     </p>
                     <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                        {order.vehicle_plate && (
                           <span className="font-mono px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-bold">
                              Plate: {order.vehicle_plate}
                           </span>
                        )}
                        {Number(order.logistics_fee || 0) > 0 && (
                           <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              Haulage: ₦{Number(order.logistics_fee).toLocaleString()}
                           </span>
                        )}
                     </div>
                  </div>

                  {/* Column 3: Route & POD Evidence */}
                  <div className="space-y-1.5">
                     <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                        Route &amp; Proof of Delivery
                     </p>
                     <p className="text-[11px] text-gray-600 dark:text-gray-300 truncate" title={order.pickup_location}>
                        <strong>Pickup:</strong> {order.pickup_location || "Central Ecosystem Warehouse"}
                     </p>
                     <p className="text-[11px] text-gray-600 dark:text-gray-300 truncate" title={order.delivery_address || order.logistics_destination}>
                        <strong>Drop:</strong> {order.delivery_address || order.logistics_destination || "Buyer Address"}
                     </p>
                     {order.delivery_proof_url && (
                        <div className="flex items-center gap-3 pt-0.5">
                           <a
                              href={order.delivery_proof_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-bold text-emerald-600 hover:underline"
                           >
                              View Logistics POD Photo
                           </a>
                           {order.delivery_latitude && order.delivery_longitude && (
                              <a
                                 href={`https://www.google.com/maps?q=${order.delivery_latitude},${order.delivery_longitude}`}
                                 target="_blank"
                                 rel="noreferrer"
                                 className="text-[11px] font-mono text-gray-500 hover:text-emerald-600 flex items-center gap-1"
                              >
                                 <MapPin className="w-3 h-3" /> GPS
                              </a>
                           )}
                        </div>
                     )}
                  </div>
               </div>
            </div>
         )}

         {/* Buyer Delivery Confirmation Modal */}
         {confirmModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
               <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-emerald-50 dark:bg-emerald-950/30">
                     <div>
                        <h3 className="text-base font-black text-(--foreground) flex items-center gap-2">
                           <CheckCircle className="w-5 h-5 text-emerald-600" />
                           Confirm Delivery Received
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                           Order #{order.id.split('-')[0]} • {order.logistics_partner_name || "Assigned Carrier"}
                           {order.logistics_partner_phone ? ` • ${order.logistics_partner_phone}` : ""}
                           {order.logistics_partner_email ? ` • ${order.logistics_partner_email}` : ""}
                        </p>
                     </div>
                     <button
                        type="button"
                        onClick={() => setConfirmModalOpen(false)}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
                     >
                        <X className="w-5 h-5" />
                     </button>
                  </div>

                  <div className="p-6 space-y-4">
                     {order.delivery_proof_url && (
                        <div className="space-y-1.5">
                           <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                              Carrier POD Photo
                           </span>
                           <div className="rounded-xl overflow-hidden border border-emerald-200 dark:border-emerald-800 max-h-44">
                              <img
                                 src={order.delivery_proof_url}
                                 alt="Logistics POD"
                                 className="w-full h-44 object-cover"
                              />
                           </div>
                           {order.delivery_notes && (
                              <p className="text-xs text-gray-500 italic">&ldquo;{order.delivery_notes}&rdquo;</p>
                           )}
                        </div>
                     )}

                     {!order.logistics_confirmed_delivery && (
                        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                           Note: The logistics carrier has not submitted their offload POD yet. Your confirmation will be recorded, and the order will finalize to Delivered once both parties confirm.
                        </div>
                     )}

                     <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">
                           Inspection &amp; Receipt Notes (Optional)
                        </label>
                        <textarea
                           rows={2}
                           value={confirmNotes}
                           onChange={(e) => setConfirmNotes(e.target.value)}
                           className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm bg-transparent focus:ring-2 focus:ring-emerald-500 outline-none"
                        />
                     </div>

                     <div className="flex items-center justify-end gap-3 pt-2">
                        <Button
                           type="button"
                           variant="outline"
                           onClick={() => setConfirmModalOpen(false)}
                           disabled={confirmingDelivery}
                        >
                           Cancel
                        </Button>
                        <Button
                           type="button"
                           onClick={handleSubmitDeliveryConfirmation}
                           disabled={confirmingDelivery}
                           className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2"
                        >
                           {confirmingDelivery ? (
                              <>
                                 <Loader2 className="w-4 h-4 animate-spin" /> Confirming...
                              </>
                           ) : (
                              <>
                                 <CheckCircle className="w-4 h-4" /> Confirm Goods Received
                              </>
                           )}
                        </Button>
                     </div>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
}

function ContractRow({ contract }) {
   return (
      <div className="p-6 bg-gray-50/50 dark:bg-gray-900/30 rounded-3xl border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 hover:shadow-lg transition-all group">
         <div className="flex items-center gap-6">
            <div className="w-14 h-14 bg-white dark:bg-gray-800 rounded-2xl flex items-center justify-center shadow-sm group-hover:bg-amber-600 group-hover:text-white transition-colors">
               <Package size={24} />
            </div>
            <div>
               <h3 className="text-lg font-black">{contract.commodity || "Pre-Harvest Contract"}</h3>
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Contract ID: {contract.id.split('-')[0]} • {contract.quantity_tons} Tons</p>
               {contract.escrow_status && (
                  <span className={`inline-flex items-center gap-1 mt-2 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${contract.escrow_status === 'pending_deposit' ? 'text-amber-600 bg-amber-50 dark:bg-amber-900/20' : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20'}`}>
                     <ShieldCheck size={10} /> {contract.escrow_status.replaceAll("_", " ")}
                  </span>
               )}
            </div>
         </div>
         <div className="flex flex-col items-end shrink-0">
            <p className="text-2xl font-black tracking-tighter">₦{parseFloat(contract.total_price).toLocaleString()}</p>
            <div className="flex items-center gap-3 mt-2">
               <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{new Date(contract.created_at).toLocaleDateString()}</span>
               <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${contract.contract_status === 'pending_approval' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {contract.contract_status === 'pending_approval' ? <Clock className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />}
                  {contract.contract_status.replaceAll("_", " ")}
               </span>
            </div>
         </div>
      </div>
   );
}
