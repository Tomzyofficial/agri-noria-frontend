import { Unauthorized } from "@/components/dashboard/Unauthorized";
import { verifyVendorSession } from "@/actions/session";
import EditPortfolioForm from "@/app/(dashboard)/marketplace/farm-development/components/EditPortfolioForm";
import axios from "axios";
import { apiUrl } from "@/_lib/api";
import { isAllowedMarketplaceRole } from "@/utils/roleHelper";
import Breadcrumbs from "@/components/dashboard/BreadCrumbs";

export default async function Page({ params }) {
   const session = await verifyVendorSession();
   if (!session?.authenticated || !isAllowedMarketplaceRole(session.role, "farm development")) {
      return <Unauthorized />;
   }

   const { id } = await params;
   let project = null;

   try {
      const { data } = await axios.get(apiUrl(`/api/farm-development/portfolio/${id}`));
      project = data.data;
   } catch {}

   return (
      <div>
         <Breadcrumbs
            breadcrumbs={[
               { label: "Service Portfolio", href: "/marketplace/farm-development/portfolio" },
               { label: "Edit Service Portfolio", href: `/marketplace/farm-development/portfolio/${id}/edit`, active: true },
            ]}
         />
         <EditPortfolioForm project={project} />
      </div>
   );
}
