import CreateListingForm from "../../components/CreateListingForm";
import { Unauthorized } from "@/components/dashboard/Unauthorized";
import { verifyVendorSession } from "@/actions/session";
import { isAllowedMarketplaceRole } from "@/utils/roleHelper";
import Breadcrumbs from "@/components/dashboard/BreadCrumbs";

export default async function Page() {
   const session = await verifyVendorSession();
   if (!session?.authenticated || !isAllowedMarketplaceRole(session.role, "farm development")) {
      return <Unauthorized />;
   }
   return (
      <>
         <Breadcrumbs
            breadcrumbs={[
               { label: "Listings", href: "/marketplace/farm-development/listings" },
               { label: "Create Listing", href: "/marketplace/farm-development/listings/create", active: true },
            ]}
         />
         <CreateListingForm />
      </>
   );
}
