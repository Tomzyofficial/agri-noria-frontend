"use client";

import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LogOut,
  Loader2,
  LayoutDashboard,
  Wallet,
  Settings,
  Lock,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { toast } from "react-toastify";
import { signoutBridge } from "@/actions/authActions";
import { verifyVendorSession } from "@/actions/session";
import { WorkspaceSwitcher } from "@/components/dashboard/WorkspaceSwitcher";
import { NotificationProvider } from "@/hooks/useNotificationContext";
import NotificationDrawer from "@/components/notifications/NotificationDrawer";
import EcosystemHeader from "@/components/dashboard/EcosystemHeader";

function InsuranceLayoutInner({ children }) {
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

  // Verify Session, KYC Onboarding & Approval Status
  useEffect(() => {
    if (pathname?.includes("/onboarding")) {
      setIsLoadingSession(false);
      return;
    }

    const checkSession = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setIsLoadingSession(false);
        return;
      }
      try {
        let session;
        try {
          const res = await fetch("/api/auth/session");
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

        const kycPending =
          (!session.onboarding_status ||
            session.onboarding_status === "pending" ||
            session.onboarding_status === "incomplete") &&
          !approved;

        if (kycPending && !pathname?.includes("/onboarding")) {
          router.replace("/ecosystem/insurance/onboarding");
          return;
        }

        const restrictedRoutes = ["/ecosystem/insurance/wallet"];
        if (!approved && restrictedRoutes.some((r) => pathname?.startsWith(r))) {
          toast.warning("Underwriting Wallet is locked until SuperAdmin approves your insurer KYC.");
          router.replace("/ecosystem/insurance");
          return;
        }
      } catch (e) {
        console.warn("Session check skipped in insurance layout:", e?.message);
      } finally {
        setIsLoadingSession(false);
      }
    };

    checkSession();
    const interval = setInterval(checkSession, 30000);
    return () => clearInterval(interval);
  }, [pathname, router]);

  const navMenu = [
    {
      label: "Underwriting Hub",
      href: "/ecosystem/insurance",
      icon: <LayoutDashboard className="w-4 h-4" />,
      restricted: false,
    },
    {
      label: "My Wallet",
      href: "/ecosystem/insurance/wallet",
      icon: <Wallet className="w-4 h-4" />,
      restricted: true,
    },
    {
      label: "Settings",
      href: "/ecosystem/insurance/settings",
      icon: <Settings className="w-4 h-4" />,
      restricted: false,
    },
  ];

  if (pathname?.includes("/onboarding")) {
    return <div className="min-h-screen bg-slate-950 text-slate-100">{children}</div>;
  }

  const isPendingKyc =
    (!sessionData ||
      !sessionData.onboarding_status ||
      sessionData.onboarding_status === "pending" ||
      sessionData.onboarding_status === "incomplete") &&
    sessionData?.approval_status !== "approved";

  const displayName =
    sessionData?.company_name ||
    `${sessionData?.fname || ""} ${sessionData?.lname || ""}`.trim() ||
    "Agricultural Insurer";
  const initialLetter = displayName?.[0]?.toUpperCase() || "I";

  return (
    <div className="flex min-h-screen bg-slate-50/70 dark:bg-slate-950 antialiased font-sans">
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="lg:hidden fixed inset-0 z-30 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
        />
      )}

      {/* Modern Institutional Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between shrink-0 shadow-sm transition-transform duration-300 ease-in-out ${
          menuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          <div className="p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-tr from-teal-600 via-emerald-600 to-teal-500 rounded-xl flex items-center justify-center shadow-md shadow-teal-600/25 text-white">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-black text-lg text-slate-900 dark:text-white tracking-tight">
                    Agri-Noria
                  </h2>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200/50 dark:border-teal-800/40">
                    RISK
                  </span>
                </div>
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">
                  Insurance Portal
                </p>
              </div>
            </div>
          </div>

          <div className="px-4 pt-4">
            <WorkspaceSwitcher currentWorkspace="ecosystem" role="insurance" />
          </div>

          <nav className="py-4 px-3 space-y-1.5">
            <div className="px-3 pb-2 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
              e-NWR Underwriting &amp; Risk
            </div>
            {navMenu.map((item) => {
              const currentTarget = activeMenuHref || pathname;
              const isActive =
                item.href === "/ecosystem/insurance"
                  ? currentTarget === "/ecosystem/insurance" || currentTarget === "/ecosystem/insurance/"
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
                          ? "KYC Required: Complete insurer accreditation first."
                          : "Pending Approval: Wallet unlocks after SuperAdmin approves your insurer license."
                      );
                    }}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs text-slate-400 dark:text-slate-600 opacity-60 cursor-not-allowed select-none"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-slate-400">{item.icon}</div>
                      <span>{item.label}</span>
                    </div>
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    setMenuOpen(false);
                    setActiveMenuHref(item.href);
                    if (item.href !== pathname) setNavigatingHref(item.href);
                  }}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl font-bold text-xs transition-colors duration-75 group ${
                    isActive
                      ? "bg-teal-600 text-white shadow-md shadow-teal-600/25"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`${
                        isActive
                          ? "text-white"
                          : "text-slate-400 dark:text-slate-500 group-hover:text-teal-600 dark:group-hover:text-teal-400"
                      } transition-colors`}
                    >
                      {item.icon}
                    </div>
                    <span>{item.label}</span>
                  </div>
                  {isActive ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                  ) : isItemNavigating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600 shrink-0" />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Insurer Profile & Sign Out */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          <div className="flex items-center gap-3 px-3 py-2 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-500 text-white font-black flex items-center justify-center text-sm shadow-sm shrink-0">
              {initialLetter}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {displayName}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                {isLoadingSession ? (
                  <span className="w-16 h-2 rounded bg-slate-200 dark:bg-slate-800 animate-pulse inline-block" />
                ) : isApproved ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 inline-block animate-pulse" />
                    NAICOM Verified Underwriter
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
            type="button"
            variant="ghost"
            onClick={handleSignout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer bg-transparent"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:ml-64 flex-1 flex flex-col min-h-screen min-w-0">
        <EcosystemHeader
          title="Underwriting & Risk Portal"
          portalName="Insurance"
          role="insurance"
          onMenuToggle={handleMenuClick}
        />

        {!isLoadingSession && sessionData && !isApproved && (
          <div className="px-4 md:px-8 pt-6">
            {isPendingKyc ? (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-amber-900 dark:text-amber-200">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 mt-0.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm">Insurer KYC Verification Required</h4>
                    <p className="text-xs opacity-90">
                      Submit your NAICOM regulatory license, CAC certificate, and live biometric verification to underwrite e-NWR commodities.
                    </p>
                  </div>
                </div>
                <Link
                  href="/ecosystem/insurance/onboarding"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-amber-600 hover:bg-amber-700 text-white shadow shrink-0"
                >
                  <span>Complete KYC</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-start gap-3 text-blue-900 dark:text-blue-200">
                <Lock className="w-5 h-5 mt-0.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm">Account Pending SuperAdmin Approval</h4>
                  <p className="text-xs opacity-90">
                    Your underwriting credentials are under compliance review. Risk requests, e-NWR quoting, and wallet features unlock automatically once approved.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        <main className="flex-1 w-full lg:p-8 p-4">{children}</main>
        <NotificationDrawer />
      </div>
    </div>
  );
}

export default function InsuranceLayout({ children }) {
  return (
    <NotificationProvider role="insurance">
      <InsuranceLayoutInner>{children}</InsuranceLayoutInner>
    </NotificationProvider>
  );
}
