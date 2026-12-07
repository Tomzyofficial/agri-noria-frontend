"use client";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, X, Menu, LayoutDashboard, Package2, WalletMinimal, UserPen, CreditCard } from "lucide-react";
import { FaAd } from "react-icons/fa";
import { toast } from "react-toastify";
import { VerifyNotiBanner } from "@/components/dashboard/VerifyNotiBanner";
import { signoutBridge } from "@/actions/authActions";
import { IoBriefcaseOutline } from "react-icons/io5";
import { GiShoppingCart } from "react-icons/gi";
import { IoSchoolOutline } from "react-icons/io5";
import { verifyVendorSession } from "@/actions/session";
import { FaGlobe } from "react-icons/fa";

import { WorkspaceSwitcher } from "@/components/dashboard/WorkspaceSwitcher";

export default function DashboardLayout({ children }) {
   const [menuOpen, setMenuOpen] = useState(false);
   const [verified, setVerified] = useState(null);
   const [dismissed, setDismissed] = useState(false);
   const pathname = usePathname();
   const router = useRouter();
   const [role, setRole] = useState(null);

   useEffect(() => {
      verifyVendorSession().then((session) => {
         setRole(session?.role?.toLowerCase());
      });
   }, []);

   // Close menu on route change (using pathname as dependency)
   useEffect(() => {
      setMenuOpen(false);
   }, [pathname]);

   // When user in payload doesn't exist in db bounce em back
   useEffect(() => {
      const checkExistingUser = async () => {
         if (typeof navigator !== "undefined" && !navigator.onLine) return;
         try {
            const response = await fetch("/api/proxy/auth/existing-user", {
               method: "GET",
            });
            if (response.status === 401 || response.status === 404) {
               const data = await response.json().catch(() => null);
               if (data?.existing === false && !data?.proxyNetworkError) {
                  router.replace("/auth/signin");
               }
            }
         } catch {
            return;
         }
      };
      checkExistingUser();

      const interval = setInterval(
         () => {
            checkExistingUser();
         },
         24 * 60 * 60 * 1000
      );

      return () => clearInterval(interval);
   }, [router]);

   // Check if vendor is verified
   useEffect(() => {
      const checkVendorVerification = async () => {
         const res = await fetch("/api/proxy/vendor/verification", {
            method: "GET",
         });

         const result = await res.json();
         if (!res.ok) {
            return;
         }

         const isVerified = result.data;

         setVerified(isVerified);
      };
      checkVendorVerification();

      // Restore short-lived dismissal for this session
      const dismissedFlag = typeof window !== "undefined" && sessionStorage.getItem("dismiss_verify_banner");
      if (dismissedFlag) setDismissed(true);
   }, [verified, dismissed]);

   const navMenu = [
      {
         label: "Overview",
         href: "/marketplace/store",
         icon: <LayoutDashboard className="w-4 h-4" />,
      },
      {
         label: "Products",
         href: "/marketplace/store/products",
         icon: <Package2 className="w-4 h-4" />,
      },
      {
         label: "Orders",
         href: "/marketplace/store/orders",
         icon: <GiShoppingCart className="w-4 h-4" />,
      },
      {
         label: "Enrollments",
         href: "/marketplace/store/enrollments",
         icon: <IoSchoolOutline className="w-4 h-4" />,
      },
      {
         label: "Ads",
         href: "/marketplace/store/ads",
         icon: <FaAd className="w-4 h-4" />,
      },
      {
         label: "Profile",
         href: "/marketplace/store/profile",
         icon: <UserPen className="w-4 h-4" />,
      },
      {
         label: "Wallet",
         href: "/marketplace/store/wallet",
         icon: <WalletMinimal className="w-4 h-4" />,
      },
      {
         label: "Job Management",
         href: "/marketplace/store/job-management",
         icon: <IoBriefcaseOutline className="w-4 h-4" />,
      },
      {
         label: "Billing",
         href: "/marketplace/store/billing",
         icon: <CreditCard className="w-4 h-4" />,
      },
   ];

   const handleMenuClick = () => {
      setMenuOpen((open) => !open);
   };

   // Signout
   const handleSignout = async () => {
      try {
         toast.info("Signing out...", { autoClose: 2000, toastId: "signout" });
         const res = await signoutBridge();

         if (!res) {
            toast.error("Signout failed. Try again later.");
            return;
         }
         location.href = "/";
      } catch {
         toast.error("Signout failed. Try again later.");
         return;
      }
   };

   const navLinksStyle = (path) => {
      return path === pathname ? "bg-gray-200 dark:bg-(--card-dark) p-2 rounded" : "hover:bg-gray-200 dark:hover:bg-(--card-dark) dark:focus:bg-(--card-dark) p-2 focus:bg-gray-200 rounded transition delay-50 duration-150 ease-in-out";
   };

   return (
      <div className="flex">
         {/* Sidebar */}
         <aside>
            {/* Sidebar menu toggler */}
            <div aria-label="Open menu" onClick={handleMenuClick} className="lg:hidden fixed z-50 bg-black dark:bg-white right-4 top-4 cursor-pointer shadow-md p-2 rounded">
               {menuOpen ? <X className="text-white dark:text-black" /> : <Menu className="text-white dark:text-black" />}
            </div>

            <div className={`${menuOpen && "left-0 w-64 h-full bg-(--gray-color) dark:bg-black shadow shadow-md"} transition-all duration-300 fixed z-1 -left-64 top-0 lg:left-0 lg:w-64 lg:h-screen dark:bg-(--card-dark) dark:text-(--foreground) lg:bg-(--gray-color) lg:shadow lg:shadow-md p-2`}>
               <nav
                  className={`
                  ${menuOpen ? "flex flex-col" : "hidden"} h-[calc(100%-4rem)] overflow-y-auto lg:flex lg:flex-col space-y-2
               `}
               >
                  <WorkspaceSwitcher currentWorkspace="marketplace" role={role} />

                  {navMenu.map((item) => (
                     <Link key={item.label} href={item.href} className={`flex items-center gap-2 ${navLinksStyle(item.href)}`}>
                        {item.icon} {item.label}
                     </Link>
                  ))}

                  <Button onClick={handleSignout} type="submit" className="cursor-pointer flex items-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-2 rounded-lg transition-colors w-[calc(100%-2rem)] justify-start gap-2 bg-transparent absolute bottom-4 left-4">
                     <span>
                        <LogOut className="w-4 mr-1" />
                     </span>
                     Sign out
                  </Button>
               </nav>
            </div>
         </aside>

         {/* Main content */}
         <main className="lg:ml-64 w-full lg:p-8 p-4">
            {children}
            {verified !== null && !verified && !dismissed && <VerifyNotiBanner setDismissed={setDismissed} />}
         </main>
      </div>
   );
}
