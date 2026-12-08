"use client";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LogOut,
  X,
  Menu,
  LayoutDashboard,
  ShoppingCart,
  Package,
  Handshake,
  Settings,
  Lock,
  AlertTriangle,
  ArrowRight,
  Loader2,
  Building2,
} from "lucide-react";
import { toast } from "react-toastify";
import { signoutBridge } from "@/actions/authActions";
import { verifyVendorSession } from "@/actions/session";
import { BuyerDataProvider } from "./useBuyerData";
import { NotificationProvider } from "@/hooks/useNotificationContext";
import NotificationDrawer from "@/components/notifications/NotificationDrawer";
import EcosystemHeader from "@/components/dashboard/EcosystemHeader";
import { WorkspaceSwitcher } from "@/components/dashboard/WorkspaceSwitcher";

function BuyerPartnerLayoutInner({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [isApproved, setIsApproved] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const pathname = usePathname();
  const router = useRouter();
  const [activeMenuHref, setActiveMenuHref] = useState(pathname);
  const [navigatingHref, setNavigatingHref] = useState(null);

  const handleMenuClick = () => setMenuOpen((open) => !open);

  useEffect(() => {
    setActiveMenuHref(pathname);
    setNavigatingHref(null);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (navigatingHref) {
      const timer = setTimeout(() => setNavigatingHref(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [navigatingHref]);

  const handleSignout = async () => {
    try {
      toast.info("Signing out...", { autoClose: 2000, toastId: "signout" });
      const res = await signoutBridge();
      if (!res) {
        toast.error("Signout failed. Try again.");
        return;
      }
      window.location.href = "/";
    } catch {
      toast.error("Signout failed");
    }
  };

  // Verify Session, KYC & SuperAdmin Approval Status
  useEffect(() => {
    const checkSession = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setIsLoadingSession(false);
        return;
      }
      try {
        let session;
        try {
          const res = await fetch("/api/auth/session", { cache: "no-store" });
          if (res.ok) {
            session = await res.json();
          } else {
            session = await verifyVendorSession();
          }
        } catch {
          session = await verifyVendorSession();
        }
        if (!session || session?.networkError || session?.authenticated === false) {
          return;
        }
        setSessionData(session);
        const approved = session?.approval_status === "approved";
        setIsApproved(approved);

        const hasSubmittedOnboarding =
          session?.has_onboarded === true ||
          session?.has_draft === true ||
          ["unverified", "submitted", "completed", "verified"].includes(
            String(session?.onboarding_status || "").toLowerCase()
          ) ||
          approved;

        const needsOnboarding =
          !hasSubmittedOnboarding &&
          (!session?.onboarding_status ||
            ["pending", "incomplete"].includes(String(session?.onboarding_status || "").toLowerCase()));

        if (needsOnboarding && !pathname?.includes("/onboarding")) {
          router.replace("/ecosystem/buyer-partner/onboarding");
          return;
        }

        const operationalRestrictedRoutes = [
          "/ecosystem/buyer-partner/matching",
          "/ecosystem/buyer-partner/orders",
          "/ecosystem/buyer-partner/inventory",
          "/ecosystem/buyer-partner/logistics",
          "/ecosystem/buyer-partner/contracts",
        ];

        const isRestrictedRoute = operationalRestrictedRoutes.some(
          (r) => pathname === r || pathname?.startsWith(r + "/")
        );

        if (!approved && isRestrictedRoute) {
          toast.warning(
            needsOnboarding
              ? "⚠️ KYC Onboarding Required: Please complete onboarding before trading."
              : "🔒 Operations Locked: Your Exporter / Buyer account is pending SuperAdmin approval."
          );
          router.replace("/ecosystem/buyer-partner");
          return;
        }
      } catch (e) {
        console.warn("Session check skipped in buyer-partner layout:", e?.message);
      } finally {
        setIsLoadingSession(false);
      }
    };

    checkSession();
    const interval = setInterval(checkSession, 30000);
    return () => clearInterval(interval);
  }, [pathname, router]);

  // If on onboarding route, render cleanly full width (matching storage & logistics)
  if (pathname?.includes("/onboarding")) {
    return <div className="min-h-screen bg-(--background)">{children}</div>;
  }

  const navMenu = [
    {
      label: "Overview",
      href: "/ecosystem/buyer-partner",
      icon: <LayoutDashboard className="w-4 h-4" />,
      restricted: false,
    },
    {
      label: "Market Matching",
      href: "/ecosystem/buyer-partner/matching",
      icon: <Handshake className="w-4 h-4" />,
      restricted: true,
    },
    {
      label: "My Orders",
      href: "/ecosystem/buyer-partner/orders",
      icon: <ShoppingCart className="w-4 h-4" />,
      restricted: true,
    },
    {
      label: "Inventory",
      href: "/ecosystem/buyer-partner/inventory",
      icon: <Package className="w-4 h-4" />,
      restricted: true,
    },
    {
      label: "Settings",
      href: "/ecosystem/buyer-partner/settings",
      icon: <Settings className="w-4 h-4" />,
      restricted: false,
    },
  ];

  const isPendingKyc =
    (!sessionData ||
      !sessionData.onboarding_status ||
      ["pending", "incomplete"].includes(String(sessionData.onboarding_status).toLowerCase())) &&
    !(sessionData?.has_onboarded === true || sessionData?.has_draft === true) &&
    sessionData?.approval_status !== "approved";

  const displayName =
    sessionData?.company_name ||
    `${sessionData?.fname || ""} ${sessionData?.lname || ""}`.trim() ||
    "Ecosystem Buyer";
  const initialLetter = displayName?.[0]?.toUpperCase() || "B";

  return (
    <BuyerDataProvider>
      <div className="flex min-h-screen bg-(--background)">
        {menuOpen && (
          <div
            onClick={() => setMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-30 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
          />
        )}

        <aside>
          <div
            aria-label="Open menu"
            onClick={handleMenuClick}
            className="lg:hidden fixed z-50 bg-black dark:bg-white right-4 top-4 cursor-pointer shadow-md p-2 rounded"
          >
            {menuOpen ? (
              <X className="text-white dark:text-black" />
            ) : (
              <Menu className="text-white dark:text-black" />
            )}
          </div>

          <div
            className={`${
              menuOpen ? "left-0 w-64 h-full bg-white shadow-xl" : "-left-64"
            } transition-all duration-300 fixed z-40 top-0 lg:left-0 lg:w-64 lg:h-screen dark:bg-gray-950 dark:text-(--foreground) lg:bg-white lg:shadow-md p-4 flex flex-col justify-between border-r border-gray-100 dark:border-gray-800`}
          >
            <div>
              <div className="mb-6 px-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-sm">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-indigo-600 tracking-tighter uppercase">
                      Agri-Noria
                    </h2>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                      {sessionData?.role ? sessionData.role : "Ecosystem Buyer"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <WorkspaceSwitcher currentWorkspace="ecosystem" role="buyer" />
              </div>

              <nav className="flex flex-col space-y-1">
                {navMenu.map((item) => {
                  const currentTarget = activeMenuHref || pathname;
                  const isActive =
                    item.href === "/ecosystem/buyer-partner"
                      ? currentTarget === "/ecosystem/buyer-partner" || currentTarget === "/ecosystem/buyer-partner/"
                      : currentTarget === item.href || currentTarget.startsWith(item.href + "/");
                  const isItemNavigating = navigatingHref === item.href;
                  const isLocked = !isApproved && item.restricted;

                  if (isLocked) {
                    return (
                      <div
                        key={item.href}
                        onClick={() => {
                          toast.warning(
                            isPendingKyc
                              ? "⚠️ KYC Required: Complete your corporate onboarding to unlock trading & orders."
                              : "⏳ Pending Approval: Trading, matching & orders are locked until SuperAdmin approves your account."
                          );
                        }}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl font-bold text-sm text-gray-400 dark:text-gray-600 opacity-60 cursor-not-allowed select-none hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-all"
                      >
                        <div className="flex items-center gap-3">
                          {item.icon}
                          <span>{item.label}</span>
                        </div>
                        <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" title="Locked pending SuperAdmin approval" />
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveMenuHref(item.href);
                        if (item.href !== pathname) {
                          setNavigatingHref(item.href);
                        }
                      }}
                      className={`flex items-center justify-between gap-3 font-bold text-sm p-3 rounded-xl transition-all duration-200 ${
                        isActive
                          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 shadow-sm border-l-4 border-indigo-600"
                          : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {item.icon}
                        <span>{item.label}</span>
                      </div>
                      {isItemNavigating && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <div className="flex items-center gap-3 px-3 py-2 rounded-2xl bg-gray-50/80 dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-black flex items-center justify-center text-sm shrink-0">
                  {initialLetter}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{displayName}</p>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate flex items-center gap-1.5 mt-0.5">
                    {isLoadingSession ? (
                      <span className="w-16 h-2 rounded bg-gray-200 dark:bg-gray-800 animate-pulse inline-block" />
                    ) : isApproved ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 inline-block animate-pulse" />
                        Verified Buyer / Exporter
                      </>
                    ) : (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 inline-block animate-pulse" />
                        {isPendingKyc ? "KYC Required" : "Pending Approval"}
                      </>
                    )}
                  </p>
                </div>
              </div>

              <Button
                onClick={handleSignout}
                className="w-full cursor-pointer flex items-center justify-center text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 p-3 rounded-xl transition-all font-black text-xs tracking-widest"
              >
                <LogOut className="w-4 mr-2" />
                Sign out
              </Button>
            </div>
          </div>
        </aside>

        <div className="lg:ml-64 flex-1 flex flex-col min-h-screen min-w-0 bg-gray-50 dark:bg-black/20">
          <EcosystemHeader
            title="Buyer & Off-Taker Portal"
            portalName="Buyer / Exporter"
            role="buyer"
            onMenuToggle={handleMenuClick}
          />

          {/* SuperAdmin Pending Approval / KYC Banner */}
          {!isLoadingSession && sessionData && !isApproved && (pathname === "/ecosystem/buyer-partner" || pathname === "/ecosystem/buyer-partner/") && (
            <div className="p-4 lg:px-10 pt-6">
              {isPendingKyc ? (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-amber-900 dark:text-amber-200 shadow-xs">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 mt-0.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm">Corporate KYC Onboarding Required</h4>
                      <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                        Please submit your company registration, trade/export license, and biometric selfie to unlock Market Matching, Orders, and Inventory.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/ecosystem/buyer-partner/onboarding"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-amber-600 hover:bg-amber-700 text-white shadow transition-all shrink-0 cursor-pointer"
                  >
                    <span>Complete KYC</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-start gap-3 text-blue-900 dark:text-blue-200 shadow-xs">
                  <Lock className="w-5 h-5 mt-0.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm">Account Pending SuperAdmin Approval</h4>
                    <p className="text-xs text-blue-800/90 dark:text-blue-300/90 leading-relaxed">
                      Your onboarding documents have been submitted and are under review by SuperAdmin. Market Matching, Orders, and Inventory will unlock automatically once approved.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <main className="flex-1 w-full lg:p-10 p-4">
            {children}
          </main>
          <NotificationDrawer />
        </div>
      </div>
    </BuyerDataProvider>
  );
}

export default function BuyerPartnerLayout({ children }) {
  return (
    <NotificationProvider role="buyer">
      <BuyerPartnerLayoutInner>{children}</BuyerPartnerLayoutInner>
    </NotificationProvider>
  );
}
