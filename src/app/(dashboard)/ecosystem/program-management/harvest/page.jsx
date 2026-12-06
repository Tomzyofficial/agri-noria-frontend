"use client";

import HarvestOperationsWorkspace from "@/components/harvest/HarvestOperationsWorkspace";
import { useProgramData } from "../useProgramData";

export default function ClusterHarvestPage() {
  const { clusters, currentUser } = useProgramData();
  return (
    <HarvestOperationsWorkspace
      mode="cluster"
      clusters={clusters}
      currentUser={currentUser}
    />
  );
}
