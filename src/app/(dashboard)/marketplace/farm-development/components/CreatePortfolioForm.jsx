"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { FaAsterisk } from "react-icons/fa";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import SubmitButton from "@/components/dashboard/SubmitButton";

import { createPortfolioSchema } from "@/_lib/validations/validateFarmDevPortfolio";
import ImageUploadPreview from "@/components/dashboard/ImageUploadPreview";

export default function CreatePortfolioPage() {
   const router = useRouter();
   const [currentStep, setCurrentStep] = useState(1);
   const [loading, setLoading] = useState(false);

   const totalSteps = 3;

   const {
      register,
      handleSubmit,
      setValue,
      trigger,
      reset,
      watch,
      formState: { errors },
   } = useForm({
      resolver: zodResolver(createPortfolioSchema),
      defaultValues: {
         title: "",
         category: "",
         location: "",
         completion_date: "",
         description: "",
         client_type: "",
         project_duration: "",
         budget_range: "",
         featured_image: null,
         gallery_images: [],
      },
      mode: "onChange",
   });
   const galleryPreviews = watch("gallery_images") || [];
   const [featuredPreviewUrl, setFeaturedPreviewUrl] = useState("");
   const [galleryPreviewUrls, setGalleryPreviewUrls] = useState([]);

   useEffect(
      () => () => {
         if (featuredPreviewUrl) URL.revokeObjectURL(featuredPreviewUrl);
      },
      [featuredPreviewUrl],
   );

   useEffect(
      () => () => {
         galleryPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
      },
      [galleryPreviewUrls],
   );

   // STEP VALIDATION USING RHF + ZOD
   const validateStep = async (step) => {
      let fields = [];

      if (step === 1) {
         fields = ["title", "category", "completion_date"];
      }

      if (step === 2) {
         fields = ["description"];
      }

      if (step === 3) {
         fields = ["featured_image"];
      }

      const valid = await trigger(fields);

      if (!valid) {
         toast.error("Please fill all required fields correctly");
      }

      return valid;
   };

   const handleNext = async () => {
      const valid = await validateStep(currentStep);
      if (valid) setCurrentStep((prev) => Math.min(totalSteps, prev + 1));
   };

   const handleBack = () => {
      setCurrentStep((prev) => Math.max(1, prev - 1));
   };

   // FILE HANDLERS
   const handleFeaturedImage = (e) => {
      const file = e.target.files?.[0];
      setFeaturedPreviewUrl(file ? URL.createObjectURL(file) : "");
      setValue("featured_image", file ? [file] : [], { shouldValidate: true, shouldDirty: true, shouldTouch: true });
      e.target.value = "";
   };

   const handleGalleryImages = (e) => {
      const files = Array.from(e.target.files || []);
      setGalleryPreviewUrls(files.map((file) => URL.createObjectURL(file)));
      setValue("gallery_images", files, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
      e.target.value = "";
   };

   // FINAL SUBMIT
   const onSubmit = async (data) => {
      setLoading(true);

      try {
         const submitData = new FormData();

         Object.entries(data).forEach(([key, value]) => {
            if (key === "gallery_images") {
               value.forEach((file) => submitData.append("gallery_images", file));
               return;
            }

            if (key === "featured_image") {
               submitData.append("featured_image", value[0]);
               return;
            }

            if (value !== null && value !== undefined) submitData.append(key, value);
         });

         const response = await fetch("/api/proxy/farm-development/create-portfolio", {
            method: "POST",
            body: submitData,
         });

         const result = await response.json();

         if (!response.ok || !result.success) {
            throw new Error(result.error || "Failed to create listing");
         }

         toast.success("Listing created successfully!");

         reset();
         setFeaturedPreviewUrl("");
         setGalleryPreviewUrls([]);
         setCurrentStep(1);
         router.refresh();
      } catch (error) {
         console.error(error);
         toast.error(error.message || "Something went wrong");
      } finally {
         setLoading(false);
      }
   };

   return (
      <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-4xl space-y-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-lg dark:border-white/10 dark:bg-(--card-dark) sm:p-8">
         <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-green-700 dark:text-green-400">Farm development</p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">Create Farm Development Portfolio</h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Add project details and showcase the finished work.</p>
         </div>

         {/* STEP INDICATOR */}
         <div className="grid grid-cols-3 gap-3" aria-label="Form progress">
            {["Project details", "Description", "Images"].map((label, index) => {
               const step = index + 1;
               const isCurrent = currentStep === step;
               const isComplete = currentStep > step;
               return (
                  <div key={label} aria-current={isCurrent ? "step" : undefined} className={`rounded-lg border px-3 py-3 text-center text-sm font-medium transition-colors ${isCurrent ? "border-green-600 bg-green-50 text-green-800 dark:border-green-400 dark:bg-green-950/40 dark:text-green-300" : isComplete ? "border-green-200 bg-green-50/60 text-green-700 dark:border-green-900 dark:bg-green-950/20 dark:text-green-400" : "border-gray-200 bg-gray-50 text-gray-500 dark:border-white/10 dark:bg-white/5 dark:text-gray-400"}`}>
                     <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs shadow-sm dark:bg-black/20">{step}</span>
                     <span className="hidden sm:inline">{label}</span>
                     <span className="sm:hidden">Step {step}</span>
                  </div>
               );
            })}
         </div>

         {/* STEP 1 */}
         {currentStep === 1 && (
            <section className="space-y-6">
               <div>
                  <Label htmlFor="title" className="flex items-center">
                     Project Title <FaAsterisk className="w-[6px] h-[6px] ml-[2px]" />
                  </Label>
                  <Input id="title" autoComplete="on" {...register("title")} placeholder="e.g., Modern Poultry House Construction" className="mt-2" />
                  {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
               </div>

               <div>
                  <Label htmlFor="category" className="flex items-center">
                     Category <FaAsterisk className="w-[6px] h-[6px] ml-[2px]" />
                  </Label>
                  <select id="category" {...register("category")} className="mt-2 w-full rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/20 dark:border-white/15 dark:bg-black/20">
                     <option value="">Select category</option>
                     <option>Poultry Construction</option>
                     <option>Fish Pond Development</option>
                     <option>Greenhouse Installation</option>
                     <option>Farm Design</option>
                     <option>Irrigation System</option>
                     <option>Farm Fencing</option>
                     <option>Custom Project</option>
                  </select>
                  {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>}
               </div>

               <div>
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" autoComplete="on" {...register("location")} placeholder="Enter project location" className="mt-2" />
               </div>

               <div>
                  <Label htmlFor="completion_date" className="flex items-center">
                     Completion Date <FaAsterisk className="w-[6px] h-[6px] ml-[2px]" />
                  </Label>
                  <Input id="completion_date" type="date" {...register("completion_date")} className="mt-2" />
                  {errors.completion_date && <p className="mt-1 text-sm text-red-600">{errors.completion_date.message}</p>}
               </div>
            </section>
         )}

         {/* STEP 2 */}
         {currentStep === 2 && (
            <section className="space-y-6">
               <div>
                  <Label htmlFor="description" className="flex items-center">
                     Description <FaAsterisk className="w-[6px] h-[6px] ml-[2px]" />
                  </Label>
                  <Textarea id="description" autoComplete="on" {...register("description")} rows={6} className="mt-2 w-full border p-3" placeholder="Well detailed description of the project..." />
                  {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>}
               </div>

               <div className="grid md:grid-cols-2 gap-4">
                  <div>
                     <Label htmlFor="client_type">Client Type</Label>
                     <select id="client_type" {...register("client_type")} className="mt-2 w-full rounded-lg border border-gray-300 bg-white p-3 text-sm dark:border-white/15 dark:bg-black/20">
                        <option value="">Select</option>
                        <option>Individual Farmer</option>
                        <option>Cooperative</option>
                        <option>Private Company</option>
                        <option>Government</option>
                        <option>NGO</option>
                     </select>
                  </div>

                  <div>
                     <Label htmlFor="project_duration">Project Duration</Label>
                     <Input id="project_duration" {...register("project_duration")} autoComplete="on" placeholder="e.g., 3 months" className="mt-2" />
                  </div>
               </div>

               <div>
                  <Label htmlFor="budget_range">Budget Range</Label>
                  <select id="budget_range" {...register("budget_range")} className="mt-2 w-full rounded-lg border border-gray-300 bg-white p-3 text-sm dark:border-white/15 dark:bg-black/20">
                     <option value="">Select</option>
                     <option>₦100k - ₦500k</option>
                     <option>₦500k - ₦1M</option>
                     <option>₦1M - ₦5M</option>
                     <option>₦5M - ₦10M</option>
                     <option>₦10M+</option>
                  </select>
               </div>
            </section>
         )}

         {/* STEP 3 */}
         {currentStep === 3 && (
            <section className="grid gap-5 md:grid-cols-2">
               <div className="rounded-xl border border-dashed border-green-300 bg-green-50/50 p-5 dark:border-green-900 dark:bg-green-950/10">
                  <Label className="mb-1 block font-semibold">Featured image <span className="text-red-600">*</span></Label>
                  <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Choose one image to represent this project.</p>
                  <ImageUploadPreview id="featured-image" text={featuredPreviewUrl ? "Change featured image" : "Choose featured image"} handleChange={handleFeaturedImage} preview={featuredPreviewUrl ? [featuredPreviewUrl] : []} loading={loading} inputProps={{ accept: "image/png,image/jpeg,image/webp" }} />
                  {errors.featured_image && <p className="mt-2 text-sm text-red-600">{errors.featured_image.message}</p>}
               </div>

               <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-5 dark:border-white/15 dark:bg-white/5">
                  <Label className="mb-1 block font-semibold">Gallery images</Label>
                  <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Select up to 5 images to show more of the project.</p>
                  <ImageUploadPreview id="gallery-images" text="Choose gallery images" handleChange={handleGalleryImages} preview={galleryPreviewUrls} loading={loading} inputProps={{ multiple: true, accept: "image/png,image/jpeg,image/webp" }} />
                  <p className="mt-2 text-xs text-gray-500">{galleryPreviews.length} of 5 images selected · JPG, PNG or WEBP, up to 10 MB each</p>
                  {errors.gallery_images && <p className="mt-1 text-sm text-red-600">{errors.gallery_images.message}</p>}
               </div>
            </section>
         )}

         {/* NAVIGATION */}
         <div className="flex justify-between border-t border-gray-200 pt-6 dark:border-white/10">
            {currentStep > 1 ? (
               <Button type="button" onClick={handleBack} disabled={loading} className="rounded-lg border border-gray-300 px-5 py-2 text-gray-700 transition hover:bg-gray-100 disabled:opacity-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10">
                  Back
               </Button>
            ) : (
               <div />
            )}

            {currentStep < 3 ? (
               <Button className="rounded-lg bg-green-700 px-5 py-2 text-white transition hover:bg-green-800 disabled:opacity-50" type="button" onClick={handleNext}>
                  Next
               </Button>
            ) : (
               <SubmitButton loading={loading} />
            )}
         </div>
      </form>
   );
}
