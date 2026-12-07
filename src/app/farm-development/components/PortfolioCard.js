"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { CalendarDays, Clock3, MapPin, Users, WalletCards, X } from "lucide-react";
import { formatDate, formatLabel } from "@/utils/otherUtils";
import { ImageGalleryDisplay } from "@/components/dashboard/ImageGalleryDisplay";

function DetailItem({ icon: Icon, label, value }) {
   if (!value) return null;

   return (
      <div className="flex min-w-0 gap-3 rounded-xl border border-[#EEE7DC] bg-[#FCFAF7] px-4 py-3">
         <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#6A8A58]" />
         <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">{label}</p>
            <p className="mt-0.5 break-words text-sm font-semibold text-[#4F3A2A]">{value}</p>
         </div>
      </div>
   );
}

export function PortfolioCard({ project }) {
   const [modalOpen, setModalOpen] = useState(false);

   useEffect(() => {
      if (!modalOpen) return undefined;

      const handleEscape = (event) => {
         if (event.key === "Escape") setModalOpen(false);
      };

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleEscape);

      return () => {
         document.body.style.overflow = previousOverflow;
         document.removeEventListener("keydown", handleEscape);
      };
   }, [modalOpen]);

   if (!project) return null;

   const galleryImages = [project.featured_image, ...(Array.isArray(project.gallery_images) ? project.gallery_images : [])].filter((image, index, images) => image && images.indexOf(image) === index);

   const description = project.description?.trim();

   return (
      <>
         <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_8px_30px_rgba(44,26,14,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#B8CDA5] hover:shadow-[0_16px_36px_rgba(44,26,14,0.10)]">
            <div className="relative aspect-[16/11] overflow-hidden bg-[#E8EFE4]">
               {project.featured_image ? (
                  <Image src={project.featured_image} alt={project.title || "Portfolio project"} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
               ) : (
                  <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#F4F0E6] to-[#DDE8D5]">
                     <span className="text-4xl" aria-hidden="true">
                        🌾
                     </span>
                  </div>
               )}
               {project.category && <span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/95 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#3D6B45] shadow-sm backdrop-blur">{formatLabel(project.category)}</span>}
            </div>

            <div className="flex flex-1 flex-col p-5">
               <h3 className="line-clamp-2 min-h-12 text-[18px] font-bold leading-[1.35] text-[#2C1A0E]">{project.title || "Untitled project"}</h3>
               <p className="mt-2 line-clamp-3 min-h-[60px] text-[13px] leading-[1.65] text-[#755E49]">{description || "No project description provided."}</p>

               <button type="button" onClick={() => setModalOpen(true)} className="mt-5 w-full rounded-xl border border-[#B6CAA4] bg-[#EBF5EB] px-4 py-3 text-sm font-bold text-[#3D6B45] transition-colors hover:border-[#3D6B45] hover:bg-[#3D6B45] hover:text-white">
                  View project
               </button>
            </div>
         </article>

         {modalOpen && (
            <div
               className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1D160F]/60 p-3 backdrop-blur-sm sm:p-6"
               role="presentation"
               onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setModalOpen(false);
               }}
            >
               <div role="dialog" aria-modal="true" aria-labelledby={`portfolio-title-${project.id}`} className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-[0_24px_80px_rgba(25,18,12,0.28)]">
                  <button type="button" onClick={() => setModalOpen(false)} aria-label="Close project details" className="absolute right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full border border-white/70 bg-white/95 text-[#2C1A0E] shadow-md transition-colors hover:bg-[#F3F0EA]">
                     <X className="h-5 w-5" />
                  </button>

                  <div className="grid lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
                     <div className="min-w-0 bg-[#F4F1EA] p-3 sm:p-5">{galleryImages.length > 0 ? <ImageGalleryDisplay image={galleryImages} listingName={project.title} /> : <div className="grid h-[400px] place-items-center rounded-md bg-[#E8EFE4] text-5xl">🌾</div>}</div>

                     <div className="p-5 sm:p-7">
                        {project.category && <span className="inline-flex rounded-full bg-[#EBF5EB] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#3D6B45]">{formatLabel(project.category)}</span>}
                        <h2 id={`portfolio-title-${project.id}`} className="mt-3 text-2xl font-bold leading-tight text-[#2C1A0E]">
                           {project.title || "Untitled project"}
                        </h2>

                        {description && (
                           <div className="mt-5">
                              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">About this project</p>
                              <p className="mt-2 text-sm leading-7 text-[#5C3D1E]">{description}</p>
                           </div>
                        )}

                        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                           <DetailItem icon={MapPin} label="Location" value={project.location || project.project_location} />
                           <DetailItem icon={CalendarDays} label="Completed" value={project.completion_date ? formatDate(project.completion_date, false, false) : null} />
                           <DetailItem icon={Clock3} label="Duration" value={project.project_duration} />
                           <DetailItem icon={Users} label="Client" value={project.client_type} />
                           <DetailItem icon={WalletCards} label="Budget range" value={project.budget_range} />
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         )}
      </>
   );
}
