"use client";
import { useState } from "react";
import QuoteModal from "./QuoteModal";
import { ServiceCard } from "./ServiceCard";
import { FaLocationDot } from "react-icons/fa6";
import { CiClock2 } from "react-icons/ci";
import { Button } from "@/components/ui/Button";
import { CgDanger } from "react-icons/cg";
import { PortfolioCard } from "./PortfolioCard";

export default function ProviderDetailClient({ provider }) {
   const [activeTab, setActiveTab] = useState("services");
   const [quoteOpen, setQuoteOpen] = useState(false);
   const [selectedService, setSelectedService] = useState(null);

   const tabs = [
      { key: "services", label: `Services (${provider.services?.length || 0})` },
      { key: "portfolio", label: `Portfolio (${provider.portfolio?.length || 0})` },
   ];

   return (
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "48px 24px" }}>
         {/* Provider header */}
         <div
            style={{
               background: "#FFFFFF",
               borderRadius: "20px",
               border: "1px solid #E8DDD0",
               overflow: "hidden",
               marginBottom: "32px",
               boxShadow: "0 4px 16px rgba(44,26,14,0.06)",
            }}
         >
            {/* Cover gradient */}
            {/* <div
               style={{
                  height: "160px",
                  background: "linear-gradient(135deg, #2C1A0E 0%, #3D6B45 50%, #8B5E3C 100%)",
                  position: "relative",
               }}
            /> */}

            <div style={{ padding: "32px 32px" }}>
               {/* Avatar & badges */}
               <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "12px" }}>
                  <div
                     style={{
                        width: "80px",
                        height: "80px",
                        borderRadius: "16px",
                        background: "linear-gradient(135deg, #3D6B45, #6A9B5F)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#FFF",
                        fontSize: "32px",
                        fontWeight: "700",
                        fontFamily: "Playfair Display, serif",
                        border: "4px solid #FFFFFF",
                        flexShrink: 0,
                     }}
                  >
                     {provider.business_name?.charAt(0)}
                  </div>

                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                     {provider.is_verified ? (
                        <span
                           style={{
                              background: "#EBF5EB",
                              color: "#3D6B45",
                              fontSize: "13px",
                              fontWeight: "600",
                              padding: "6px 14px",
                              borderRadius: "99px",
                              border: "1px solid #9DC07A",
                           }}
                        >
                           ✓ Verified Provider
                        </span>
                     ) : (
                        <span className="flex items-center gap-1 bg-[#FAF5EC] text-[#8B5E3C] text-[13px] font-semibold px-4 py-1 rounded-full border border-[#E8DDD0]">
                           <CgDanger className="text-[13px]" /> Not Verified
                        </span>
                     )}
                  </div>
               </div>

               <h1 style={{ fontFamily: "Playfair Display, serif", fontSize: "clamp(24px, 4vw, 36px)", color: "#2C1A0E", marginBottom: "6px" }}>{provider.business_name ?? "No provider found"}</h1>

               {/* Meta */}
               <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", marginBottom: "16px" }}>
                  {[
                     { icon: <FaLocationDot />, text: provider.address || "N/A" },
                     { icon: <CiClock2 />, text: "Within 24 hours" },
                  ].map(
                     (m) =>
                        m.text && (
                           <span key={m.text} style={{ fontSize: "13px", color: "#8B5E3C", display: "flex", alignItems: "center", gap: "5px" }}>
                              {m.icon} {m.text}
                           </span>
                        )
                  )}
               </div>

               <p className="text-md leading-7 max-w-2xl text-gray-400">{provider.business_desc}</p>
               {/* Rating */}
               <div
                  style={{
                     marginTop: "20px",
                     display: "inline-flex",
                     alignItems: "center",
                     gap: "10px",
                     background: "#FAF5EC",
                     padding: "8px 16px",
                     borderRadius: "99px",
                  }}
               >
                  <span style={{ color: "#E8A84C" }}>★★★★★</span>
                  <span style={{ fontWeight: "700", color: "#2C1A0E" }}>{Number(provider.rating || 0).toFixed(1)}</span>
                  <span style={{ color: "#8B5E3C", fontSize: "13px" }}>({provider.review_count} reviews)</span>
               </div>
            </div>
         </div>

         {/* Tabs */}
         <div
            style={{
               display: "flex",
               gap: "4px",
               background: "#FFFFFF",
               borderRadius: "12px",
               padding: "6px",
               border: "1px solid #E8DDD0",
               marginBottom: "28px",
               width: "fit-content",
            }}
         >
            {tabs.map((t) => (
               <Button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  style={{
                     padding: "8px 20px",
                     borderRadius: "8px",
                     border: "none",
                     background: activeTab === t.key ? "#3D6B45" : "transparent",
                     color: activeTab === t.key ? "#FFF" : "#5C3D1E",
                     fontWeight: "600",
                     fontSize: "14px",
                     cursor: "pointer",
                     transition: "all 0.2s",
                     fontFamily: "DM Sans, sans-serif",
                  }}
               >
                  {t.label}
               </Button>
            ))}
         </div>

         {/* Services tab */}
         {activeTab === "services" && (
            <div>
               {provider.services?.length === 0 ? (
                  <p className="text-center text-[#8B5E3C] p-[48px]">No services listed yet.</p>
               ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" }}>
                     {provider.services?.map((s) => (
                        <div key={s.id}>
                           <ServiceCard service={s} showProvider={false} />
                           <Button
                              onClick={() => {
                                 setSelectedService(s);
                                 setQuoteOpen(true);
                              }}
                              style={{
                                 width: "100%",
                                 marginTop: "8px",
                                 padding: "10px",
                                 background: "#EBF5EB",
                                 color: "#3D6B45",
                                 border: "1px solid #9DC07A",
                                 borderRadius: "8px",
                                 fontWeight: "600",
                                 fontSize: "13px",
                                 cursor: "pointer",
                                 fontFamily: "DM Sans, sans-serif",
                              }}
                           >
                              Request Quote for This Service
                           </Button>
                        </div>
                     ))}
                  </div>
               )}
            </div>
         )}

         {/* Portfolio tab */}
         {activeTab === "portfolio" && (
            <>
               {provider.portfolio?.length === 0 ? (
                  <p className="text-center text-[#8B5E3C] p-[48px]">No portfolio items yet.</p>
               ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-4">
                     {provider.portfolio?.map((project) => (
                        <PortfolioCard key={project.id} project={project} />
                     ))}
                  </div>
               )}
            </>
         )}

         {quoteOpen && (
            <QuoteModal
               provider={provider}
               service={selectedService}
               onClose={() => {
                  setQuoteOpen(false);
                  setSelectedService(null);
               }}
            />
         )}
      </div>
   );
}
