"use client";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import {
  LogOut,
  X,
  Menu,
  LayoutDashboard,
  Landmark,
  Activity,
  ShieldAlert,
  Coins,
  Settings,
  Globe,
  Wallet,
  Truck,
  Banknote,
  Users,
  FileText,
  Lock,
  AlertTriangle,
  ArrowRight
} from "lucide-react";
import { toast } from "react-toastify";
import { signoutBridge } from "@/actions/authActions";
import { verifyVendorSession } from "@/actions/session";
import { NotificationProvider } from "@/hooks/useNotificationContext";
import NotificationDrawer from "@/components/notifications/NotificationDrawer";
import EcosystemHeader from "@/components/dashboard/EcosystemHeader";

function InstitutionLayoutInner({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [isApproved, setIsApproved] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [accountType, setAccountType] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("institution_account_type") || "";
    }
    return "";
  });
  const [notifications, setNotifications] = useState([]);
  const pathname = usePathname();
  const router = useRouter();

  const handleMenuClick = () => setMenuOpen((open) => !open);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);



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

  // Auto-verify session, enforce onboarding/approval locks, and fetch notifications
  useEffect(() => {
    const checkExistingUser = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setIsLoadingSession(false);
        return;
      }
      try {
        let session = null;
        try {
          const sessRes = await fetch("/api/auth/session");
          if (sessRes.ok) {
            session = await sessRes.json().catch(() => null);
          } else {
            session = await verifyVendorSession();
          }
        } catch {
          session = await verifyVendorSession();
        }

        const notifRes = await fetch("/api/proxy/programs/notifications").catch(() => null);

        if (session && !session?.networkError && session?.authenticated !== false) {
          setSessionData(session);
          const role = session.role?.toLowerCase()?.trim() || "";
          setAccountType(role);
          if (typeof window !== "undefined" && role) {
            localStorage.setItem("institution_account_type", role);
          }

          const isInternalGovernance = ["finance", "super admin", "admin"].includes(role);
          const approved = isInternalGovernance || session?.approval_status === "approved";
          setIsApproved(approved);

          const pendingKyc =
            !approved &&
            (!session?.onboarding_status ||
              ["pending", "incomplete"].includes(String(session.onboarding_status).toLowerCase()));

          const allowedUnapprovedRoutes = [
            "/ecosystem/institution",
            "/ecosystem/institution/",
            "/ecosystem/institution/settings",
            "/ecosystem/institution/onboarding",
          ];
          const isAllowedRoute =
            pathname?.includes("/onboarding") || allowedUnapprovedRoutes.includes(pathname);

          if (!approved && !isAllowedRoute) {
            toast.warning(
              pendingKyc
                ? "🔒 Institutional KYC Required: Complete onboarding to unlock operations."
                : "🔒 Institutional Operations Locked: Your account is pending SuperAdmin approval.",
              { toastId: "institution-locked" }
            );
            router.replace("/ecosystem/institution");
            return;
          }
        }

        if (notifRes && notifRes.ok) {
          const notifData = await notifRes.json().catch(() => null);
          if (notifData?.success && Array.isArray(notifData.data)) {
            const savedDismissed = typeof window !== "undefined"
              ? JSON.parse(sessionStorage.getItem("dismissed_notification_ids") || "[]")
              : [];
            const active = notifData.data.filter(n => !savedDismissed.includes(n.id));
            setNotifications(active);
          }
        }
      } catch {
        return;
      } finally {
        setIsLoadingSession(false);
      }
    };
    checkExistingUser();
    const interval = setInterval(checkExistingUser, 30000);
    return () => clearInterval(interval);
  }, [pathname, router]);

  const navMenu = useMemo(() => {
    let items = [];

    switch (accountType) {
      case "government":
        items = [
          { label: "National Dashboard", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Farmer Registry", href: "/ecosystem/institution/farmers", icon: <Globe className="w-4 h-4" />, restricted: true },
          { label: "Programme Management", href: "/ecosystem/institution/programs", icon: <Landmark className="w-4 h-4" />, restricted: true },
          { label: "Monitoring", href: "/ecosystem/institution/monitoring", icon: <Activity className="w-4 h-4" />, restricted: true },
        ];
        break;
      case "finance":
        items = [
          { label: "Financial Dashboard", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Active Programmes", href: "/ecosystem/institution/programs", icon: <Landmark className="w-4 h-4" />, restricted: false },
          { label: "Approvals Center", href: "/ecosystem/institution/approvals", icon: <Coins className="w-4 h-4" />, restricted: false },
          { label: "Treasury Ledger", href: "/ecosystem/institution/treasury", icon: <Banknote className="w-4 h-4" />, restricted: false },
        ];
        break;
      case "bank":
        items = [
          { label: "Portfolio", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Farmer Profiles", href: "/ecosystem/institution/farmers", icon: <Globe className="w-4 h-4" />, restricted: true },
          { label: "Lending", href: "/ecosystem/institution/programs", icon: <Landmark className="w-4 h-4" />, restricted: true },
          { label: "Escrow", href: "/ecosystem/institution/escrow", icon: <Wallet className="w-4 h-4" />, restricted: true },
        ];
        break;
      case "commodity board":
        items = [
          { label: "Dashboard", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Farmer View", href: "/ecosystem/institution/farmers", icon: <Globe className="w-4 h-4" />, restricted: true },
          { label: "Procurement", href: "/ecosystem/institution/procurement", icon: <Landmark className="w-4 h-4" />, restricted: true },
          { label: "Traceability", href: "/ecosystem/institution/traceability", icon: <Activity className="w-4 h-4" />, restricted: true },
        ];
        break;
      case "dfi":
        items = [
          { label: "Dashboard", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Projects", href: "/ecosystem/institution/programs", icon: <Landmark className="w-4 h-4" />, restricted: true },
          { label: "Monitoring", href: "/ecosystem/institution/monitoring", icon: <Activity className="w-4 h-4" />, restricted: true },
          { label: "Reports", href: "/ecosystem/institution/reports", icon: <Globe className="w-4 h-4" />, restricted: true },
        ];
        break;
      case "ngo":
        items = [
          { label: "Dashboard", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Beneficiaries", href: "/ecosystem/institution/farmers", icon: <Globe className="w-4 h-4" />, restricted: true },
          { label: "Projects", href: "/ecosystem/institution/programs", icon: <Landmark className="w-4 h-4" />, restricted: true },
          { label: "Extension Services", href: "/ecosystem/institution/extension", icon: <Activity className="w-4 h-4" />, restricted: true },
          { label: "Distribution", href: "/ecosystem/institution/ngo-distribution", icon: <Truck className="w-4 h-4" />, restricted: true },
        ];
        break;
      case "producer association":
        items = [
          { label: "Overview", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Producers", href: "/ecosystem/institution/farmers", icon: <Users className="w-4 h-4" />, restricted: true },
          { label: "Member Cooperatives", href: "/ecosystem/institution/cooperatives", icon: <Globe className="w-4 h-4" />, restricted: true },
          { label: "Producer Groups", href: "/ecosystem/institution/producer-groups", icon: <Activity className="w-4 h-4" />, restricted: true },
          { label: "Programmes", href: "/ecosystem/institution/programs", icon: <Landmark className="w-4 h-4" />, restricted: true },
          { label: "Commodity Intelligence", href: "/ecosystem/institution/traceability", icon: <Activity className="w-4 h-4" />, restricted: true },
          { label: "Reports", href: "/ecosystem/institution/reports", icon: <FileText className="w-4 h-4" />, restricted: true },
        ];
        break;
      case "cooperative":
        items = [
          { label: "Overview", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Members", href: "/ecosystem/institution/farmers", icon: <Users className="w-4 h-4" />, restricted: true },
          { label: "Member Clusters", href: "/ecosystem/institution/member-clusters", icon: <Activity className="w-4 h-4" />, restricted: true },
          { label: "Farms", href: "/ecosystem/institution/farms", icon: <Globe className="w-4 h-4" />, restricted: true },
          { label: "Programmes", href: "/ecosystem/institution/programs", icon: <Landmark className="w-4 h-4" />, restricted: true },
          { label: "Financing & Inputs", href: "/ecosystem/institution/approvals", icon: <Coins className="w-4 h-4" />, restricted: true },
          { label: "Reports", href: "/ecosystem/institution/reports", icon: <FileText className="w-4 h-4" />, restricted: true },
        ];
        break;
      case "research institution":
        items = [
          { label: "Research Dashboard", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Research Projects", href: "/ecosystem/institution/research-projects", icon: <FileText className="w-4 h-4" />, restricted: true },
          { label: "Participating Farmers", href: "/ecosystem/institution/farmers", icon: <Users className="w-4 h-4" />, restricted: true },
          { label: "Trial Plots", href: "/ecosystem/institution/trial-plots", icon: <Activity className="w-4 h-4" />, restricted: true },
          { label: "Publications", href: "/ecosystem/institution/publications", icon: <Globe className="w-4 h-4" />, restricted: true },
          { label: "Alerts & Advisories", href: "/ecosystem/institution/advisories", icon: <ShieldAlert className="w-4 h-4" />, restricted: true },
        ];
        break;
      default:
        items = [
          { label: "Overview", href: "/ecosystem/institution", icon: <LayoutDashboard className="w-4 h-4" />, restricted: false },
          { label: "Programs", href: "/ecosystem/institution/programs", icon: <Landmark className="w-4 h-4" />, restricted: true },
        ];
    }

    items.push({
      label: "Wallet",
      href: "/ecosystem/institution/wallet",
      icon: <Wallet className="w-4 h-4" />,
      restricted: !["finance", "super admin", "admin"].includes(accountType),
    });

    items.push({
      label: "Settings",
      href: "/ecosystem/institution/settings",
      icon: <Settings className="w-4 h-4" />,
      restricted: false,
    });

    return items;
  }, [accountType]);

  // If on onboarding route, render cleanly full width (matching storage & logistics)
  if (pathname?.includes("/onboarding")) {
    return <div className="min-h-screen bg-(--background)">{children}</div>;
  }

  const activeTarget = pathname || "/ecosystem/institution";
  const navLinksStyle = (path) => {
    const isActive = path === "/ecosystem/institution"
      ? activeTarget === "/ecosystem/institution"
      : activeTarget === path || activeTarget.startsWith(`${path}/`);

    return isActive
      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 p-2 rounded shadow-sm border-l-4 border-blue-600"
      : "hover:bg-gray-100 dark:hover:bg-gray-800 p-2 rounded transition-colors duration-75 ml-1";
  };

  const handleDismissNotification = async (notifId) => {
    // 1. Remove from local display immediately
    setNotifications((prev) => prev.filter((n) => n.id !== notifId));

    // 2. Persist in session storage so polling ignores it
    if (typeof window !== "undefined") {
      try {
        const saved = JSON.parse(sessionStorage.getItem("dismissed_notification_ids") || "[]");
        if (!saved.includes(notifId)) {
          saved.push(notifId);
          sessionStorage.setItem("dismissed_notification_ids", JSON.stringify(saved));
        }
      } catch (e) {
        console.error("Storage error:", e);
      }
    }

    // 3. Mark as read on the backend database
    try {
      await fetch("/api/proxy/programs/notifications/dismiss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notifId }),
      });
    } catch (e) {
      console.error("Failed to dismiss on backend:", e);
    }
  };

  const isPendingKyc =
    (!sessionData ||
      !sessionData.onboarding_status ||
      ["pending", "incomplete"].includes(String(sessionData.onboarding_status).toLowerCase())) &&
    !isApproved;

  return (
    <div className="flex min-h-screen bg-(--background)">
      <aside>
        {menuOpen && (
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-30 lg:hidden"
            onClick={() => setMenuOpen(false)}
          />
        )}

        <div
          className={`${menuOpen ? "left-0 w-64 h-full bg-white shadow-xl" : "-left-64 hidden lg:flex"} transition-all duration-300 fixed z-40 top-0 lg:left-0 lg:w-64 lg:h-screen dark:bg-gray-950 dark:text-(--foreground) lg:bg-white lg:shadow-md p-4 flex flex-col border-r border-gray-100 dark:border-gray-800`} aria-hidden={!menuOpen}
        >
          <div className="mb-8 px-2">
            <h2 className="text-2xl font-black text-blue-600 tracking-tighter uppercase">
              Agri-Noria
            </h2>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">
              Institutional Portal
            </p>
          </div>

          <nav className="flex flex-col space-y-1 flex-grow overflow-y-auto pr-2 custom-scrollbar">
            {navMenu.map((item) => {
              const isLocked = !isApproved && item.restricted;
              if (isLocked) {
                return (
                  <div
                    key={item.label}
                    onClick={() => {
                      toast.warning(
                        isPendingKyc
                          ? "⚠️ KYC Required: Complete your institutional onboarding to unlock operations."
                          : "⏳ Pending Approval: Operational features are locked until SuperAdmin verifies your institution."
                      );
                    }}
                    title="Locked pending SuperAdmin approval"
                    className="flex items-center justify-between gap-2 p-2 rounded font-semibold text-sm text-gray-400 dark:text-gray-600 opacity-60 cursor-not-allowed select-none hover:bg-gray-50 dark:hover:bg-gray-900/40 ml-1"
                  >
                    <span className="flex items-center gap-3 min-w-0 truncate">
                      {item.icon} <span className="truncate">{item.label}</span>
                    </span>
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  </div>
                );
              }

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    setMenuOpen(false);
                  }}
                  onMouseEnter={() => {
                    if (item.href) try { router.prefetch(item.href); } catch {}
                  }}
                  onFocus={() => {
                    if (item.href) try { router.prefetch(item.href); } catch {}
                  }}
                  className={`flex items-center gap-3 font-semibold text-sm cursor-pointer ${navLinksStyle(item.href)}`}
                >
                  {item.icon} {item.label}
                </Link>
              );
            })}

            <div className="mt-auto pt-4 space-y-2 border-t border-gray-100 dark:border-gray-800">
              <div className="px-2.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800 flex items-center gap-2 text-[11px] font-bold text-gray-600 dark:text-gray-300">
                {isLoadingSession ? (
                  <span className="w-20 h-2 rounded bg-gray-200 dark:bg-gray-800 animate-pulse inline-block" />
                ) : isApproved ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                    <span className="truncate">Verified Institution</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-pulse" />
                    <span className="truncate">{isPendingKyc ? "KYC Required" : "Pending Approval"}</span>
                  </>
                )}
              </div>

              <Button
                onClick={handleSignout}
                className="w-full cursor-pointer flex items-center text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 p-2 rounded-xl transition-all font-bold"
                variant="ghost"
              >
                <LogOut className="w-4 mr-2" />
                Sign out
              </Button>
            </div>
          </nav>
        </div>
      </aside>
      <div className="lg:ml-64 flex-1 flex flex-col min-h-screen min-w-0">
        <EcosystemHeader
          onMenuToggle={handleMenuClick}
          title={`${accountType ? accountType.charAt(0).toUpperCase() + accountType.slice(1) : "Institutional"} Gateway`}
          portalName="Institution"
          role={accountType || "institution"}
        />

        {/* SuperAdmin KYC / Approval Status Banner */}
        {!isLoadingSession && sessionData && !isApproved && (pathname === "/ecosystem/institution" || pathname === "/ecosystem/institution/") && (
          <div className="px-4 lg:px-8 pt-6 bg-gray-50 dark:bg-(--background)">
            {isPendingKyc ? (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-amber-900 dark:text-amber-200 shadow-xs">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 mt-0.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm">Institutional KYC Verification Required</h4>
                    <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                      Please submit your institutional registration certificate, charter details, and live biometric selfie to unlock member registries, programme management, and operational wallets.
                    </p>
                  </div>
                </div>
                <Link
                  href="/ecosystem/institution/onboarding"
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
                    Your institutional KYC documents and credentials have been submitted and are awaiting verification by the SuperAdmin. Operational menus and programme actions will unlock automatically once approved.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
        <main className="w-full flex-1 lg:p-8 p-4 bg-gray-50 dark:bg-(--background) transition-all duration-200">
          {notifications.length > 0 && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800/50 shadow-sm flex items-center justify-between gap-4 animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-red-500 text-white shadow-sm">
                  <ShieldAlert className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <p className="font-black text-red-900 dark:text-red-300 text-sm uppercase tracking-wide">
                    {notifications[0].title || "Programme Attention Required"}
                  </p>
                  <p className="text-xs font-semibold text-red-700 dark:text-red-400 mt-0.5">
                    {notifications[0].message}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Link 
                  href="/ecosystem/institution/programs" 
                  prefetch={true}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all whitespace-nowrap shadow-sm"
                >
                  Fund Programme
                </Link>
                <button
                  onClick={() => handleDismissNotification(notifications[0].id)}
                  className="p-1.5 hover:bg-red-200 dark:hover:bg-red-800/50 text-red-800 dark:text-red-200 rounded-xl transition-all cursor-pointer"
                  title="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {children}
        </main>
        <NotificationDrawer />
      </div>
    </div>
  );
}

export default function InstitutionLayout({ children }) {
  return (
    <NotificationProvider role="institution">
      <InstitutionLayoutInner>{children}</InstitutionLayoutInner>
    </NotificationProvider>
  );
}
