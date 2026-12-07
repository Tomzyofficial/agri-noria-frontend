"use client";

import { useState, useEffect } from "react";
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
import { editPortfolioSchema } from "@/_lib/validations/validateFarmDevPortfolio";
import ImageUploadPreview from "@/components/dashboard/ImageUploadPreview";

export default function EditPortfolioForm({ project }) {
   const router = useRouter();
   const [currentStep, setCurrentStep] = useState(1);
   const [loading, setLoading] = useState(false);
   const [featuredImagePreview, setFeaturedImagePreview] = useState(project.featured_image || null);
   const [galleryImagePreviews, setGalleryImagePreviews] = useState(project.gallery_images || []);

   useEffect(
      () => () => {
         featuredImagePreview && URL.revokeObjectURL(featuredImagePreview);
         galleryImagePreviews.forEach((url) => URL.revokeObjectURL(url));
      },
      [featuredImagePreview, galleryImagePreviews]
   );

   const totalSteps = 3;

   const { register, handleSubmit, setValue, watch, trigger } = useForm({
      resolver: zodResolver(editPortfolioSchema),
      defaultValues: {
         title: project.title || "",
         category: project.category || "",
         location: project.location || "",
         completion_date: project.completion_date || "",
         description: project.description || "",
         client_type: project.client_type || "",
         project_duration: project.project_duration || "",
         budget_range: project.budget_range || "",
         featured_image: undefined,
         gallery_images: [],
      },
      mode: "onChange",
   });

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
      setFeaturedImagePreview(file ? URL.createObjectURL(file) : null);
      setValue("featured_image", file, { shouldValidate: true });
   };

   const handleGalleryImages = (e) => {
      const files = Array.from(e.target.files || []);
      setGalleryImagePreviews(files.map((file) => URL.createObjectURL(file)));
      setValue("gallery_images", files, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
   };

   // FINAL SUBMIT
   const onSubmit = async (data) => {
      setLoading(true);
      try {
         const submitData = new FormData();

         Object.entries(data).forEach(([key, value]) => {
            // Handle gallery images separately
            if (key === "gallery_images") {
               if (Array.isArray(value) && value.length > 0) {
                  value.forEach((file) => {
                     submitData.append("gallery_images", file);
                  });
               }

               return;
            }

            // Handle featured image separately
            if (key === "featured_image") {
               if (value instanceof File) {
                  submitData.append("featured_image", value);
               }

               return;
            }

            // Skip null/undefined values
            if (value !== null && value !== undefined) {
               submitData.append(key, value);
            }
         });

         const response = await fetch(`/api/proxy/farm-development/portfolio/update/${project.id}`, {
            method: "PATCH",
            body: submitData,
         });

         const result = await response.json();

         if (!response.ok || !result.success) {
            throw new Error(result.error || "Failed to create listing");
         }

         toast.success("Portfolio edited successfully!");
         router.push("/marketplace/farm-development/portfolio");
      } catch (error) {
         console.error(error);
         toast.error(error.message || "Something went wrong");
      } finally {
         setLoading(false);
      }
   };

   return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-white p-6 rounded-lg shadow">
         <h1 className="text-2xl font-bold mb-6">Edit Farm Development Portfolio</h1>

         {/* STEP INDICATOR */}
         <div className="flex gap-2 mb-6 text-sm">
            {[1, 2, 3].map((s) => (
               <div key={s} className={`px-3 py-1 rounded-full ${currentStep === s ? "bg-green-600 text-white" : "bg-gray-200"}`}>
                  Step {s}
               </div>
            ))}
         </div>

         {/* STEP 1 */}
         {currentStep === 1 && (
            <section className="space-y-6">
               <div>
                  <Label htmlFor="title" className="flex items-center">
                     Project Title
                  </Label>
                  <Input id="title" autoComplete="on" {...register("title")} placeholder="e.g., Modern Poultry House Construction" />
               </div>

               <div>
                  <Label htmlFor="category" className="flex items-center">
                     Category
                  </Label>
                  <select id="category" {...register("category")} className="w-full border p-3">
                     <option value="">Select category</option>
                     <option>Poultry Construction</option>
                     <option>Fish Pond Development</option>
                     <option>Greenhouse Installation</option>
                     <option>Farm Design</option>
                     <option>Irrigation System</option>
                     <option>Farm Fencing</option>
                     <option>Custom Project</option>
                  </select>
               </div>

               <div>
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" autoComplete="on" {...register("location")} placeholder="Enter project location" />
               </div>

               <div>
                  <Label htmlFor="completion_date" className="flex items-center">
                     Completion Date
                  </Label>
                  <Input id="completion_date" type="date" {...register("completion_date")} />
               </div>
            </section>
         )}

         {/* STEP 2 */}
         {currentStep === 2 && (
            <section className="space-y-6">
               <div>
                  <Label htmlFor="description" className="flex items-center">
                     Description
                  </Label>
                  <Textarea id="description" autoComplete="on" {...register("description")} rows={6} className="w-full border p-3" placeholder="Well detailed description of the project..." />
               </div>

               <div className="grid md:grid-cols-2 gap-4">
                  <div>
                     <Label htmlFor="client_type">Client Type</Label>
                     <select id="client_type" {...register("client_type")} className="w-full border p-3">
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
                     <Input id="project_duration" {...register("project_duration")} autoComplete="on" placeholder="e.g., 3 months" />
                  </div>
               </div>

               <div>
                  <Label htmlFor="budget_range">Budget Range</Label>
                  <select id="budget_range" {...register("budget_range")} className="w-full border p-3">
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
            <section className="space-y-6">
               <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-xl border border-dashed border-green-300 bg-green-50/50 p-5 dark:border-green-900 dark:bg-green-950/10">
                     <Label className="mb-1 block font-semibold">Featured image</Label>
                     <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Choose one image to represent this project.</p>
                     <ImageUploadPreview id="featured_image" text="Choose featured image" handleChange={handleFeaturedImage} preview={featuredImagePreview ? [featuredImagePreview] : []} loading={loading} inputProps={{ accept: "image/png,image/jpeg,image/webp" }} />
                  </div>

                  <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-5 dark:border-white/15 dark:bg-white/5">
                     <Label className="mb-1 block font-semibold">Gallery images</Label>
                     <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Select up to 5 images to show more of the project.</p>
                     <ImageUploadPreview id="gallery_images" text="Choose gallery images" handleChange={handleGalleryImages} preview={galleryImagePreviews} loading={loading} inputProps={{ multiple: true, accept: "image/png,image/jpeg,image/webp" }} />
                     <p className="mt-2 text-xs text-gray-500">{galleryImagePreviews.length} of 5 images selected · JPG, PNG or WEBP, up to 10 MB each</p>
                  </div>
               </div>
            </section>
         )}

         {/* NAVIGATION */}
         <div className="flex justify-between pt-6">
            {currentStep > 1 ? (
               <Button type="button" className="bg-gray-200 rounded-lg p-2" onClick={handleBack}>
                  Back
               </Button>
            ) : (
               <div />
            )}

            {currentStep < 3 ? (
               <Button className="px-4  py-2 bg-green-600 text-white rounded disabled:opacity-50" type="button" onClick={handleNext}>
                  Next
               </Button>
            ) : (
               <SubmitButton loading={loading} />
            )}
         </div>
      </form>
   );
}
