"use client";

import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createDroneListingSchema } from "@/_lib/validations/validateDroneListing";
import SubmitButton from "@/components/dashboard/SubmitButton";
import { toast } from "react-toastify";
import axios from "axios";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import Breadcrumbs from "@/components/dashboard/BreadCrumbs";
import ImageUploadPreview from "@/components/dashboard/ImageUploadPreview";
import { useRouter } from "next/navigation";

export default function AddDroneListingPage() {
   const {
      register,
      handleSubmit,
      watch,
      reset,
      formState: { errors },
      resetField,
   } = useForm({
      resolver: zodResolver(createDroneListingSchema),
   });
   const [loading, setLoading] = useState(false);
   const [imagePreviews, setImagePreviews] = useState([]);

   const listingType = watch("listingType");
   const provideService = watch("provideService");
   const imageField = register("image");

   const showSaleFields = listingType === "sale" || listingType === "both";
   const showRentFields = listingType === "rent" || listingType === "both";
   const router = useRouter();

   useEffect(() => {
      if (!showSaleFields) {
         resetField("salePrice");
         resetField("condition");
         resetField("warranty");
      }
   }, [showSaleFields, resetField]);

   useEffect(() => {
      if (!showRentFields) {
         resetField("rentalPrice");
         resetField("rentalPeriod");
      }
   }, [showRentFields, resetField]);

   useEffect(() => {
      if (!provideService) {
         resetField("serviceType");
      }
   }, [provideService, resetField]);

   useEffect(() => {
      return () => imagePreviews.forEach((preview) => URL.revokeObjectURL(preview));
   }, [imagePreviews]);

   const handleImageChange = (event) => {
      imageField.onChange(event);
      setImagePreviews(Array.from(event.target.files ?? []).map((file) => URL.createObjectURL(file)));
   };

   const clearImagePreviews = () => setImagePreviews([]);

   // const onInvalid = (errors) => {
   //    const firstError = Object.values(errors)[0];

   //    if (firstError?.message) {
   //       toast.error(String(firstError.message, "path", firstError.path));
   //    }
   // };

   const onSubmit = async (data) => {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
         if (value == null) return;

         if (value instanceof FileList) {
            Array.from(value).forEach((file) => {
               formData.append(key, file);
            });
         } else {
            formData.append(key, value);
         }
      });

      try {
         setLoading(true);
         await axios.post("/api/proxy/vendor/drone/create", formData);
         toast.success("Listing created successfully");
         reset();
         clearImagePreviews();
         router.push("/marketplace/drone/inventory");
      } catch (error) {
         console.error(error);
         toast.error("Failed to create listing. Please try again later.");
      } finally {
         setLoading(false);
      }
   };

   return (
      <div className="p-6">
         <Breadcrumbs
            breadcrumbs={[
               { label: "Inventory", href: "/marketplace/drone/inventory" },

               {
                  label: "Create new listing",
                  href: "/marketplace/drone/inventory/add-new",
                  active: true,
               },
            ]}
         />
         <div className="max-w-5xl my-10 mx-auto bg-gray-50 dark:bg-(--card-dark) rounded-md">
            <form noValidate onSubmit={handleSubmit(onSubmit)} onReset={clearImagePreviews} className="rounded-xl shadow p-6 space-y-10">
               <section>
                  <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-5 dark:border-white/15 dark:bg-white/5">
                     <Label className="mb-1 block font-semibold">Gallery images</Label>
                     <p className="mb-4 text-sm text-gray-500 text-start dark:text-gray-400">Select up to 5 images to show more of the product.</p>
                     <ImageUploadPreview handleChange={handleImageChange} preview={imagePreviews} loading={loading} inputProps={{ ...imageField, id: "image", multiple: true }} text="Choose gallery images" />
                     <p className="mt-2 text-xs text-gray-500 text-start">{imagePreviews.length} of 5 images selected · JPG, PNG or WEBP, up to 10 MB each</p>
                  </div>
                  {errors.image && <p className="text-sm text-red-500 mt-1">{errors.image.message}</p>}
               </section>

               <section>
                  <h2 className="text-xl font-semibold mb-5">Drone Information</h2>
                  <div className="grid md:grid-cols-2 gap-5">
                     <div>
                        <Label htmlFor="listingName">
                           Drone Name
                           <Input id="listingName" placeholder="e.g., DJI Mavic 3" {...register("listingName")} />
                        </Label>
                        {errors.listingName && <p className="text-sm text-red-500 mt-1">{errors.listingName.message}</p>}
                     </div>

                     <div>
                        <Label htmlFor="manufacturer">
                           Manufacturer
                           <Input id="manufacturer" placeholder="e.g., DJI" {...register("manufacturer")} />
                        </Label>
                        {errors.manufacturer && <p className="text-sm text-red-500 mt-1">{errors.manufacturer.message}</p>}
                     </div>

                     <div>
                        <Label htmlFor="model">
                           Model
                           <Input id="model" placeholder="e.g., Mavic 3" {...register("model")} />
                        </Label>
                        {errors.model && <p className="text-sm text-red-500 mt-1">{errors.model.message}</p>}
                     </div>

                     <div>
                        <Label htmlFor="category">
                           Category
                           <select id="category" {...register("category")}>
                              <option value="">Choose category</option>
                              <option value="testing1">testing 1</option>
                              <option value="testing2">testing 2</option>
                              <option value="testing3">testing 3</option>
                              <option value="testing4">testing 4</option>
                              <option value="testing5">testing 5</option>
                           </select>
                        </Label>
                        {errors.category && <p className="text-sm text-red-500 mt-1">{errors.category.message}</p>}
                     </div>
                     <div>
                        <Label htmlFor="listingType">
                           Listing Type
                           <select id="listingType" {...register("listingType")}>
                              <option value="">Choose listing type</option>
                              <option value="rent">For Rent</option>
                              <option value="sale">For Sell</option>
                              <option value="both">Sell & Rent</option>
                           </select>
                        </Label>
                        {errors.listingType && <p className="text-sm text-red-500 mt-1">{errors.listingType.message}</p>}
                     </div>

                     <div>
                        <Label htmlFor="location">
                           Location
                           <Input type="text" placeholder="e.g., block 1 street" id="location" {...register("location")} />
                        </Label>
                        {errors.location && <p className="text-sm text-red-500 mt-1">{errors.location.message}</p>}
                     </div>
                     <div>
                        <Label htmlFor="quantity">
                           Quantity
                           <Input type="number" placeholder="e.g., 10" id="quantity" {...register("quantity")} />
                        </Label>
                        {errors.quantity && <p className="text-sm text-red-500 mt-1">{errors.quantity.message}</p>}
                     </div>
                     <div>
                        <Label htmlFor="unit">
                           Unit
                           <select id="unit" {...register("unit")}>
                              <option value="">Choose unit</option>
                              <option value="piece">Piece</option>
                              <option value="container">Container</option>
                              <option value="box">Box</option>
                           </select>
                        </Label>
                        {errors.unit && <p className="text-sm text-red-500 mt-1">{errors.unit.message}</p>}
                     </div>
                  </div>

                  <div className="mt-4">
                     <Label htmlFor="description">
                        Description
                        <Textarea placeholder="Clear description..." rows={5} id="description" {...register("description")} />
                     </Label>
                     {errors.description && <p className="text-sm text-red-500 mt-1">{errors.description.message}</p>}
                  </div>
               </section>

               {showSaleFields && (
                  <section>
                     <h2 className="text-xl font-semibold mb-5">Sale Information</h2>
                     <div className="grid md:grid-cols-2 gap-5">
                        <div>
                           <Label htmlFor="salePrice">
                              Selling Price
                              <Input id="salePrice" placeholder="e.g., 1000" type="number" {...register("salePrice")} />
                           </Label>
                           {errors.salePrice && <p className="text-sm text-red-500 mt-1">{errors.salePrice.message}</p>}
                        </div>

                        <div>
                           <Label htmlFor="condition">
                              Condition
                              <select id="condition" {...register("condition")}>
                                 <option value="">Choose Condition</option>
                                 <option value="new">New</option>
                                 <option value="used">Used</option>
                                 <option value="refurbished">Refurbished</option>
                              </select>
                           </Label>
                           {errors.condition && <p className="text-sm text-red-500 mt-1">{errors.condition.message}</p>}
                        </div>

                        <div>
                           <Label htmlFor="warranty">
                              Warranty Period <span className="text-gray-500 text-sm">(Optional)</span>
                              <Input id="warranty" placeholder="e.g., 2 years" {...register("warranty")} />
                           </Label>
                           {errors.warranty && <p className="text-sm text-red-500 mt-1">{errors.warranty.message}</p>}
                        </div>
                     </div>
                  </section>
               )}

               {showRentFields && (
                  <section>
                     <h2 className="text-xl font-semibold mb-5">Rental Information</h2>
                     <div className="grid md:grid-cols-2 gap-5">
                        <div>
                           <Label htmlFor="rentalPrice">
                              Rental price
                              <Input name="rentalPrice" placeholder="e.g., 1000" type="number" className="Input" {...register("rentalPrice")} />
                           </Label>
                           {errors.rentalPrice && <p className="text-sm text-red-500 mt-1">{errors.rentalPrice.message}</p>}
                        </div>

                        <div>
                           <Label htmlFor="rentalPeriod">
                              Rental Period
                              <select id="rentalPeriod" className="Input" {...register("rentalPeriod")}>
                                 <option value="">Choose Rental Period</option>
                                 <option value="per_day">Per Day</option>
                                 <option value="per_week">Per Week</option>
                                 <option value="per_month">Per Month</option>
                              </select>
                           </Label>
                           {errors.rentalPeriod && <p className="text-sm text-red-500 mt-1">{errors.rentalPeriod.message}</p>}
                        </div>
                     </div>
                  </section>
               )}

               <section>
                  <h2 className="text-xl font-semibold mb-5">Technical Specifications</h2>
                  <div className="grid md:grid-cols-2 gap-5">
                     <div>
                        <Label htmlFor="maxPayload">
                           Maximum Payload
                           <Input placeholder="Maximum Payload" id="maxPayload" {...register("maxPayload")} />
                        </Label>
                        {errors.maxPayload && <p className="text-sm text-red-500 mt-1">{errors.maxPayload.message}</p>}
                     </div>

                     <div>
                        <Label htmlFor="operatingRange">
                           Operating Range
                           <Input placeholder="Operating Range" name="operatingRange" id="operatingRange" {...register("operatingRange")} />
                        </Label>
                        {errors.operatingRange && <p className="text-sm text-red-500 mt-1">{errors.operatingRange.message}</p>}
                     </div>

                     <div>
                        <Label htmlFor="cameraType">
                           Camera Type
                           <Input placeholder="Camera Type" id="cameraType" {...register("cameraType")} />
                        </Label>
                        {errors.cameraType && <p className="text-sm text-red-500 mt-1">{errors.cameraType.message}</p>}
                     </div>

                     <div>
                        <Label htmlFor="flightTime">
                           Flight Time
                           <Input placeholder="Flight Time" id="flightTime" {...register("flightTime")} />
                        </Label>
                        {errors.flightTime && <p className="text-sm text-red-500 mt-1">{errors.flightTime.message}</p>}
                     </div>
                  </div>
               </section>

               <section>
                  <h2 className="text-xl font-semibold mb-5">Drone Services</h2>
                  <div>
                     <Label className="flex items-center gap-3">
                        <Input type="checkbox" {...register("provideService")} />

                        <span>
                           I also provide drone operation services <span className="text-gray-500">(Optional)</span>
                        </span>
                     </Label>
                     {errors.provideService && <p className="text-sm text-red-500 mt-1">{errors.provideService.message}</p>}
                  </div>
                  {provideService && (
                     <div className="mt-4">
                        <Label>Service Type</Label>
                        <Input type="text" {...register("serviceType")} placeholder="Servce type (Spraying, Mapping, Monitoring...) " />
                        {errors.serviceType && <p className="text-sm text-red-500 mt-1">{errors.serviceType.message}</p>}
                     </div>
                  )}
               </section>

               <div className="flex justify-end gap-4">
                  <Button type="reset" onClick={() => reset()} className="cursor-pointer px-6 py-3 rounded-md bg-gray-400 text-white">
                     Reset
                  </Button>

                  <SubmitButton loading={loading} />
               </div>
            </form>
         </div>
      </div>
   );
}
