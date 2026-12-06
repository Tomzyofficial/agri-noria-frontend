"use client";

import HarvestOperationsWorkspace from "@/components/harvest/HarvestOperationsWorkspace";
import { useFarmerData } from "../useFarmerData";

export default function FarmerHarvestPage() {
  const { profile } = useFarmerData();
  return <HarvestOperationsWorkspace mode="farmer" profile={profile} />;
}
