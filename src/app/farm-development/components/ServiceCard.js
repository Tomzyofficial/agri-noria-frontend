"use client";
import { formatPrice } from "@/utils/formatPrice";
import { formatLabel } from "@/utils/otherUtils";
import Image from "next/image";
import { oppositeFormatLabel } from "@/utils/otherUtils";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function ServiceCard({ service, showProvider = true }) {
   const minPrice = service.min_budget ? formatPrice(service.min_budget, service.country_code, service.currency) : null;
   const maxPrice = service.max_budget ? formatPrice(service.max_budget, service.country_code, service.currency) : null;
   const description = service.description?.trim();

   return (
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_8px_30px_rgba(44,26,14,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#B8CDA5] hover:shadow-[0_16px_36px_rgba(44,26,14,0.10)]">
         <div className="relative aspect-[16/10] overflow-hidden bg-[#E8EFE4]">
            {service.featured_image ? (
               <Image
                  src={service.featured_image}
                  alt={service.title || "Farm service"}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
               />
            ) : (
               <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#F4F0E6] to-[#DDE8D5]">
                  <span className="text-4xl" aria-hidden="true">
                     🌱
                  </span>
               </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent" />
            <span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/95 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#3D6B45] shadow-sm backdrop-blur">
               {formatLabel(service.category)}
            </span>
         </div>

         <div className="flex flex-1 flex-col p-5">
            <h4 className="line-clamp-2 min-h-12 text-[18px] font-bold leading-[1.35] text-[#2C1A0E]">
               {formatLabel(service.title)}
            </h4>

            <p className="mt-2 line-clamp-3 min-h-[60px] text-[13px] leading-[1.65] text-[#755E49]">
               {description || "More details are available from the provider."}
            </p>

            <div className="mt-5 border-t border-[#EEE8DE] pt-4">
               <div className="mb-4">
                  {(minPrice || maxPrice) ? (
                     <div className="flex flex-wrap items-baseline gap-x-1.5">
                        {minPrice && <span className="text-[17px] font-bold text-[#2C1A0E]">{minPrice}</span>}
                        {minPrice && maxPrice && <span className="text-xs text-stone-400">—</span>}
                        {maxPrice && <span className="text-[17px] font-bold text-[#2C1A0E]">{maxPrice}</span>}
                        {service.price_type && (
                           <span className="ml-1 text-xs font-medium text-[#8B5E3C]">
                              {formatLabel(service.price_type)}
                           </span>
                        )}
                     </div>
                  ) : (
                     <span className="text-[13px] font-semibold text-[#8B5E3C]">Rate on request</span>
                  )}
               </div>

               {showProvider && (
                  <div className="flex items-center justify-between gap-3">
                     <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">Provider</p>
                        <p className="truncate text-[13px] font-semibold text-[#4F3A2A]">
                           {service.business_name || service.fname || "Verified provider"}
                        </p>
                     </div>
                     <Link
                        href={`/farm-development/provider/${oppositeFormatLabel(service.business_name || service.fname)}`}
                        aria-label={`View ${service.business_name || service.fname || "provider"} profile`}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#B6CAA4] px-3.5 py-2 text-[12px] font-bold text-[#3D6B45] transition-colors hover:border-[#3D6B45] hover:bg-[#3D6B45] hover:text-white"
                     >
                        View
                        <ArrowUpRight size={14} strokeWidth={2.25} />
                     </Link>
                  </div>
               )}
            </div>
         </div>
      </article>
   );
}

export function StatBadge({ value, label, icon }) {
   return (
      <div style={{ textAlign: "center" }}>
         <div style={{ fontSize: "40px", marginBottom: "4px" }}>{icon}</div>
         <div style={{ fontFamily: "Playfair Display, serif", fontSize: "36px", fontWeight: "900", color: "#2C1A0E", lineHeight: 1 }}>{value}</div>
         <div style={{ fontSize: "14px", color: "#8B5E3C", marginTop: "4px" }}>{label}</div>
      </div>
   );
}
