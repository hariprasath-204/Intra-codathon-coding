"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  Clock,
  ClipboardList,
  Users,
  UserCheck,
  Camera,
  FileCode,
  HelpCircle,
  Cpu,
  Key,
  Layers,
  FileCheck2,
  Sparkles,
  Laptop,
  Trophy,
  Bell,
  History,
  UserCog,
  Settings,
  LogOut,
  ClipboardCopy,
  EyeOff,
  FileCode2,
  Cloud,
  Sliders,
  Shield,
  ShieldCheck,
  Crown,
  AlertTriangle,
} from "lucide-react";

interface CurrentAdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  allowedNavs?: string[];
  isMainAdmin?: boolean;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<CurrentAdminUser | null>(null);
  const [isTimerZeroPendingAdmin, setIsTimerZeroPendingAdmin] = useState<boolean>(false);
  const [isConcludingEvent, setIsConcludingEvent] = useState<boolean>(false);
  const [adminGraceCountdown, setAdminGraceCountdown] = useState<number | null>(null);

  useEffect(() => {
    if (pathname === "/admin/login") {
      setIsAuthorized(true);
      return;
    }
    const auth = sessionStorage.getItem("codathan_admin_auth");
    if (!auth) {
      router.push("/admin/login");
      return;
    }

    // Load admin user profile
    const userStr =
      sessionStorage.getItem("codathan_admin_user") ||
      localStorage.getItem("codathan_admin_user");
    if (userStr) {
      try {
        const parsed: CurrentAdminUser = JSON.parse(userStr);
        setCurrentUser(parsed);

        // RBAC Route Protection:
        // Super Admin / Main Admin has access to all routes ("*")
        const isSuperAdmin =
          parsed.isMainAdmin ||
          parsed.role === "Super Admin" ||
          parsed.allowedNavs?.includes("*");

        if (!isSuperAdmin) {
          const allowed = parsed.allowedNavs || ["/admin/dashboard"];
          // Always allow dashboard and login
          const isAllowed =
            pathname === "/admin/dashboard" ||
            pathname === "/admin/login" ||
            allowed.some((nav) => pathname === nav || pathname.startsWith(nav + "/"));

          if (!isAllowed) {
            // Redirect to their first allowed menu or dashboard
            const fallback =
              allowed.find((n) => n !== "*") || "/admin/dashboard";
            router.replace(fallback);
            return;
          }
        }
      } catch (err) {
        console.error("Failed to parse admin profile:", err);
      }
    }

    setIsAuthorized(true);
  }, [pathname, router]);

  // Global Admin Monitor: Check if live event countdown reached 00:00
  useEffect(() => {
    if (!isAuthorized || pathname === "/admin/login") return;

    const checkStatus = async () => {
      try {
        const res = await fetch("/api/exam/status", { cache: "no-store" });
        const data = await res.json();
        if (data.success) {
          setIsTimerZeroPendingAdmin(Boolean(data.isLive && data.isExpired));
        }
      } catch (_) {}
    };

    checkStatus();
    const interval = setInterval(checkStatus, 4000);
    return () => clearInterval(interval);
  }, [isAuthorized, pathname]);

  useEffect(() => {
    if (adminGraceCountdown === null || adminGraceCountdown <= 0) return;
    const t = setInterval(() => {
      setAdminGraceCountdown((prev) => (prev === null || prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [adminGraceCountdown]);

  const handleGlobalConcludeWithGrace = async () => {
    setIsConcludingEvent(true);
    try {
      const cfgRes = await fetch("/api/config", { cache: "no-store" });
      const cfgData = await cfgRes.json();
      const currentEvent = cfgData?.config?.event || {};
      const nowIso = new Date().toISOString();
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "event",
          data: {
            ...currentEvent,
            status: "ended",
            eventEndAt: nowIso,
            examEndAt: nowIso,
          },
          reason: "Admin confirmed 00:00 conclusion with 1-minute grace period",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsTimerZeroPendingAdmin(false);
        setAdminGraceCountdown(60);
      }
    } catch (e) {
      console.error("Failed to conclude event:", e);
    } finally {
      setIsConcludingEvent(false);
    }
  };

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  if (!isAuthorized) {
    return null;
  }

  // 26 Complete Working Administrative Menus Categorized
  const allMenuCategories = [
    {
      category: "Event & Setup",
      items: [
        { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
        { label: "Event Management", href: "/admin/event", icon: Calendar },
        { label: "General Settings", href: "/admin/general-settings", icon: Settings },
      ],
    },
    {
      category: "Teams & Identity",
      items: [
        { label: "Team Configuration", href: "/admin/team-config", icon: Users },
        { label: "Add Participant", href: "/admin/registrations", icon: UserCheck },
      ],
    },
    {
      category: "Examination & Evaluation",
      items: [
        { label: "Round Setting", href: "/admin/rounds", icon: Layers },
        { label: "Question Setting", href: "/admin/questions", icon: HelpCircle },
        { label: "Timer & Duration Settings", href: "/admin/timer-settings", icon: Clock },
        { label: "Submission Management", href: "/admin/submissions", icon: FileCheck2 },
        { label: "Leaderboard Management", href: "/admin/leaderboard", icon: Trophy },
        { label: "Test Case & Code Results", href: "/admin/testcase-results", icon: FileCode2 },
      ],
    },
    {
      category: "Proctoring & Integrity",
      items: [
        { label: "Copy-Paste Logs", href: "/admin/copy-paste", icon: ClipboardCopy },
        { label: "Tab Switching Monitor", href: "/admin/tab-switching", icon: EyeOff },
        { label: "Session & Device Locks", href: "/admin/sessions", icon: Laptop },
      ],
    },
    {
      category: "Engine & Hardware",
      items: [
        { label: "Execution Queue", href: "/admin/execution-queue", icon: Layers },
        { label: "API Key Management", href: "/admin/api-keys", icon: Key },
      ],
    },
    {
      category: "Platform Control & Logs",
      items: [
        { label: "Notification Broadcast", href: "/admin/notifications", icon: Bell },
        { label: "Activity Audit Logs", href: "/admin/activity-logs", icon: History },
      ],
    },
  ];

  // RBAC Menu Filtering:
  // If Super Admin or Main Admin -> view all 26 modules.
  // Otherwise -> filter items strictly matching allowedNavs. Overview is always allowed.
  const isSuperAdmin =
    !currentUser ||
    currentUser.isMainAdmin ||
    currentUser.role === "Super Admin" ||
    currentUser.allowedNavs?.includes("*");

  const allowedNavSet = new Set(currentUser?.allowedNavs || ["/admin/dashboard"]);

  const menuCategories = allMenuCategories
    .map((group) => {
      const allowedItems = group.items.filter((item) => {
        if (isSuperAdmin) return true;
        if (item.href === "/admin/dashboard") return true;
        return allowedNavSet.has(item.href);
      });
      return {
        ...group,
        items: allowedItems,
      };
    })
    .filter((group) => group.items.length > 0);

  const handleLogout = () => {
    sessionStorage.removeItem("codathan_admin_auth");
    sessionStorage.removeItem("codathan_admin_user");
    localStorage.removeItem("codathan_admin_user");
    router.push("/admin/login");
  };

  return (
    <div className="fixed inset-0 flex flex-row h-screen w-screen bg-transparent overflow-hidden select-none">
      {/* Dynamic Left Sidebar with RBAC Filtering */}
      <aside className="w-72 bg-[#0c0e15]/90 backdrop-blur-xl border-r border-[#c5a059]/30 p-3 shrink-0 flex flex-col justify-between h-full overflow-y-auto z-10">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center gap-2.5 px-2 py-1.5 border-b border-[#c5a059]/30 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#c5a059]/20 border border-[#ffd700]/40 text-[#ffd700] flex items-center justify-center font-bold">
              {isSuperAdmin ? (
                <Crown className="w-4 h-4 text-[#ffd700]" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <span className="font-cinzel font-bold text-xs text-[#ffd700] block tracking-wider truncate">
                {isSuperAdmin ? "ADMIN CONTROL CENTER" : "STAFF CONTROL PORTAL"}
              </span>
            </div>
          </div>

          {/* Navigation Categories */}
          <div className="space-y-4">
            {menuCategories.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1">
                <span className="px-2 text-[10px] font-cinzel font-bold text-[#c5a059] uppercase tracking-widest block">
                  {group.category}
                </span>
                <nav className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${isActive
                          ? "bg-[#c5a059]/25 text-[#ffd700] border border-[#ffd700]/50 shadow-[0_0_10px_rgba(255,215,0,0.2)] font-semibold"
                          : "text-slate-400 hover:text-[#ffd700] hover:bg-[#c5a059]/10"
                          }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0 text-[#ffd700]" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Logout */}
        <div className="pt-4 mt-6 border-t border-[#c5a059]/20 shrink-0 space-y-2">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out Portal
          </button>
        </div>
      </aside>

      {/* Main Workspace with its OWN independent right-side scrollbar */}
      <main className="flex-1 h-full overflow-y-auto p-6 md:p-8 bg-[#06070a]/70 backdrop-blur-sm z-10">
        {isTimerZeroPendingAdmin && pathname !== "/admin/event" && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-950/90 border-2 border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.35)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-pulse">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <div className="text-xs text-rose-100">
                <strong className="font-cinzel text-rose-200 uppercase tracking-wider block">
                  Event Timer Reached 00:00 — Action Required
                </strong>
                <span>Click Yes to grant a 1-minute grace period to participants and conclude the event.</span>
              </div>
            </div>
            <button
              type="button"
              disabled={isConcludingEvent}
              onClick={handleGlobalConcludeWithGrace}
              className="shrink-0 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-cinzel font-bold text-xs uppercase tracking-wider shadow-lg transition-all"
            >
              {isConcludingEvent ? "Concluding..." : "Yes — Give 1 Min Grace & Conclude"}
            </button>
          </div>
        )}
        {adminGraceCountdown !== null && pathname !== "/admin/event" && (
          <div
            className={`mb-6 p-3.5 rounded-xl border text-xs font-cinzel font-bold flex items-center gap-2.5 ${
              adminGraceCountdown > 0
                ? "bg-amber-950/80 border-amber-500/60 text-amber-200"
                : "bg-emerald-950/80 border-emerald-500/60 text-emerald-200"
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              {adminGraceCountdown > 0
                ? `1-MINUTE GRACE PERIOD ACTIVE — TERMINALS SEALING IN 00:${String(adminGraceCountdown).padStart(2, "0")}`
                : "1-MINUTE GRACE PERIOD COMPLETED — EVENT CONCLUDED"}
            </span>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
