"use client";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, X, Menu, LayoutDashboard, CreditCard, Play, UserPen, Calendar, Megaphone } from "lucide-react";
import { VerifyNotiBanner } from "@/components/dashboard/VerifyNotiBanner";
import { toast } from "react-toastify";
import { signoutBridge } from "@/actions/authActions";

export default function DashboardLayout({ children }) {
   const [menuOpen, setMenuOpen] = useState(false);
   const [verified, setVerified] = useState(null);
   const [dismissed, setDismissed] = useState(false);
   const pathname = usePathname();
   const router = useRouter();

   const handleMenuClick = () => {
      setMenuOpen((open) => !open);
   };

   // Close menu on route change (using pathname as dependency)
   useEffect(() => {
      setMenuOpen(false);
   }, [pathname]);

   // Close menu on route change (using pathname as dependency)
   useEffect(() => {
      setMenuOpen(false);
   }, [pathname]);

   // When user in payload doesn't exist in, db bounce em back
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

         if (!res.ok) {
            return;
         }

         const result = await res.json();
         const isVerified = result.data;

         setVerified(isVerified);
      };
      checkVendorVerification();

      // Restore short-lived dismissal for this session
      const dismissedFlag = typeof window !== "undefined" && sessionStorage.getItem("dismiss_verify_banner");
      if (dismissedFlag) setDismissed(true);
   }, [verified, dismissed]);

   // Signout
   const handleSignout = async () => {
      try {
         toast.info("Signing out...", { autoClose: 2000, toastId: "signout" });
         const res = await signoutBridge();

         if (!res) {
            toast.error("Signout failed. Try again.");
            return;
         }
         window.location.href = "/";
      } catch (error) {
         toast.error("Signout failed");
         return;
      }
   };

   const sidebarNavMenu = [
      {
         label: "Overview",
         href: "/marketplace/trainer",
         icon: <LayoutDashboard className="w-4 h-4" />,
      },
      {
         label: "Create Training",
         href: "/marketplace/trainer/create-training",
         icon: <Calendar className="w-4 h-4" />,
      },
      {
         label: "Upload Material",
         href: "/marketplace/trainer/upload-material",
         icon: <Play className="w-4 h-4" />,
      },
      {
         label: "Profile",
         href: "/marketplace/trainer/profile",
         icon: <UserPen className="w-4 h-4" />,
      },
      {
         label: "Billing",
         href: "/marketplace/trainer/billing",
         icon: <CreditCard className="w-4 h-4" />,
      },
      //  {
      //    label: "Ads",
      //    href: "/marketplace/ads",
      //    icon: <Megaphone className="w-4 h-4" />,
      //  },
   ];

   const navLinksStyle = (path) => {
      const active = path === pathname || (path === "/marketplace/ads" && pathname.startsWith("/marketplace/ads"));
      return active ? "bg-gray-200 dark:bg-(--card-dark) p-2 rounded" : "hover:bg-gray-200 dark:hover:bg-(--card-dark) dark:focus:bg-(--card-dark) p-2 focus:bg-gray-200 rounded transition delay-50 duration-150 ease-in-out";
   };

   return (
      <div className="flex">
         {/* Sidebar */}
         <aside>
            {/* Sidebar menu toggler */}
            <div aria-label="Open menu" onClick={handleMenuClick} className="lg:hidden fixed z-50 bg-black dark:bg-white right-4 top-4 cursor-pointer shadow-md p-2 rounded">
               {menuOpen ? <X className="text-white dark:text-black" /> : <Menu className="text-white dark:text-black" />}
            </div>

            <div className={`${menuOpen && "left-0 w-64 h-full bg-(--gray-color) dark:bg-black shadow shadow-md"} transition-all duration-300 fixed z-1 -left-64 top-0 lg:left-0 lg:w-64 lg:h-screen dark:bg-black dark:text-(--foreground) lg:bg-(--gray-color) lg:shadow lg:shadow-md p-2`}>
               <nav
                  className={`
                  ${menuOpen ? "flex flex-col" : "hidden"} h-[calc(100%-4rem)] overflow-y-auto lg:flex lg:flex-col space-y-2
               `}
               >
                  {sidebarNavMenu.map((item) => (
                     <Link key={item.label} href={item.href} className={`flex items-center gap-2 ${navLinksStyle(item.href)}`}>
                        {item.icon} {item.label}
                     </Link>
                  ))}
                  <Button onClick={handleSignout} type="submit" className="cursor-pointer flex items-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 px-4 py-2 rounded-lg transition-colors w-[calc(100%-2rem)] justify-start gap-2 bg-transparent absolute bottom-4 left-4">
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
