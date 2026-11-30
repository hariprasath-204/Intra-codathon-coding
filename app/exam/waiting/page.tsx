"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { siteConfig } from "@/config/site";
import {
  Clock,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Play,
  Hourglass,
  Sparkles,
  RefreshCw,
  LogOut,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ExamWaitingPage() {
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [eventStatus, setEventStatus] = useState<string>("ready_to_start");
  const [durationMinutes, setDurationMinutes] = useState<number>(120);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);

  useEffect(() => {
    const teamId = sessionStorage.getItem("codathan_team_id") || localStorage.getItem("codathan_team_id");
    const token = sessionStorage.getItem("codathan_session_token") || localStorage.getItem("codathan_session_token");

    if (!teamId || !token) {
      router.push("/login");
      return;
    }

    // Load team details
    fetch("/api/auth/verify-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId, token }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.team) {
          setTeam(data.team);
        } else if (data.code === "INVALID_TOKEN") {
          router.push("/login");
        }
      })
      .catch(() => {});

    // Status polling check
    const checkEventStatus = async () => {
      try {
        const res = await fetch(`/api/exam/status?teamId=${teamId}`);
        const data = await res.json();
        if (data.success) {
          setEventStatus(data.eventStatus);
          if (data.durationMinutes) {
            setDurationMinutes(data.durationMinutes);
          }

          if (data.isLive) {
            setIsStarting(true);
            setTimeout(() => {
              router.push("/exam");
            }, 1200);
          } else if (data.isEnded) {
            router.push("/exam/ended");
          }
        }
      } catch (e) {
        console.warn("Event status check error:", e);
      }
    };

    checkEventStatus();
    const interval = setInterval(checkEventStatus, 2500);

    return () => clearInterval(interval);
  }, [router]);

  const handleManualCheck = async () => {
    setIsChecking(true);
    try {
      const teamId = sessionStorage.getItem("codathan_team_id") || localStorage.getItem("codathan_team_id");
      const res = await fetch(`/api/exam/status?teamId=${teamId}`);
      const data = await res.json();
      if (data.success) {
        setEventStatus(data.eventStatus);
        if (data.isLive) {
          setIsStarting(true);
          router.push("/exam");
        } else if (data.isEnded) {
          router.push("/exam/ended");
        }
      }
    } finally {
      setTimeout(() => setIsChecking(false), 500);
    }
  };

  const member1 = team?.members?.[0];
  const member2 = team?.members?.[1];

  return (
    <div className="min-h-screen bg-[#06070a] text-slate-200 flex flex-col justify-center items-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background ambient gold aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#ffd700]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl mx-auto w-full space-y-6 relative z-10">
        {/* Top Header Card: Member 1 (Left) - Team Name (Center) - Member 2 (Right) */}
        {team && (
          <div className="ww-card p-4 sm:p-5 rounded-2xl border border-[#c5a059]/35 bg-[#0b0e17]/90 shadow-xl backdrop-blur-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 text-center md:text-left">
              {/* Left Side: Member 1 Detail */}
              <div className="flex items-center justify-center md:justify-start">
                {member1 ? (
                  <div className="p-2.5 px-3.5 rounded-xl bg-[#070912]/90 border border-[#c5a059]/30 flex items-center gap-3 w-full sm:w-auto shadow-sm">
                    <div className="w-9 h-9 rounded-full bg-[#ffd700]/10 border border-[#ffd700]/40 flex items-center justify-center text-[#ffd700] shrink-0 font-cinzel font-bold text-xs">
                      {member1.isLeader ? <Crown className="w-4 h-4 text-[#ffd700]" /> : "1"}
                    </div>
                    <div className="text-left leading-tight">
                      <div className="font-cinzel font-bold text-xs sm:text-sm text-slate-100 flex items-center gap-1.5">
                        <span className="truncate max-w-[140px] sm:max-w-[180px]">{member1.name}</span>
                        {member1.isLeader && (
                          <span className="text-[10px] text-[#ffd700] font-sans font-semibold px-1.5 py-0.2 bg-[#ffd700]/15 rounded border border-[#ffd700]/40 shrink-0">
                            Leader
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {member1.registerNumber}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 font-sans">Member 1</div>
                )}
              </div>

              {/* Center of Top: Team Name & ID */}
              <div className="text-center px-2">
                <div className="text-[11px] font-mono tracking-widest text-[#c5a059] uppercase font-bold">
                  {team.id}
                </div>
                <h2 className="text-xl sm:text-2xl font-cinzel font-extrabold text-[#ffd700] tracking-wider drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] truncate">
                  {team.teamName}
                </h2>
                {team.collegeName && (
                  <p className="text-[11px] text-slate-400 font-sans truncate max-w-xs mx-auto mt-0.5">
                    {team.collegeName}
                  </p>
                )}
              </div>

              {/* Right Side: Member 2 Detail */}
              <div className="flex items-center justify-center md:justify-end">
                {member2 ? (
                  <div className="p-2.5 px-3.5 rounded-xl bg-[#070912]/90 border border-[#c5a059]/30 flex items-center gap-3 w-full sm:w-auto md:flex-row-reverse md:text-right shadow-sm">
                    <div className="w-9 h-9 rounded-full bg-[#ffd700]/10 border border-[#ffd700]/40 flex items-center justify-center text-[#ffd700] shrink-0 font-cinzel font-bold text-xs">
                      {member2.isLeader ? <Crown className="w-4 h-4 text-[#ffd700]" /> : "2"}
                    </div>
                    <div className="text-left md:text-right leading-tight">
                      <div className="font-cinzel font-bold text-xs sm:text-sm text-slate-100 flex items-center justify-start md:justify-end gap-1.5">
                        <span className="truncate max-w-[140px] sm:max-w-[180px]">{member2.name}</span>
                        {member2.isLeader && (
                          <span className="text-[10px] text-[#ffd700] font-sans font-semibold px-1.5 py-0.2 bg-[#ffd700]/15 rounded border border-[#ffd700]/40 shrink-0">
                            Leader
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {member2.registerNumber}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 font-sans">Member 2</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Center: Waiting Page Content in One Box */}
        <div className="ww-card p-6 sm:p-10 text-center space-y-6 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
          {/* Header text inside the box */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-cinzel font-extrabold text-[#ffd700] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] tracking-wide uppercase">
              Waiting for Event to Start
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto font-sans leading-relaxed">
              The examination hall is currently locked. The synchronized timer and coding terminal will launch automatically the moment the Event Administrator starts the event.
            </p>
          </div>

          {/* Live Status content */}
          {isStarting ? (
            <div className="space-y-3 py-6 animate-pulse">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <Play className="w-8 h-8 fill-current animate-ping" />
              </div>
              <h2 className="font-cinzel text-xl font-bold text-emerald-400">
                EVENT COMMENCED!
              </h2>
              <p className="text-xs text-slate-300 font-sans">
                Transporting your squad into the secure examination arena...
              </p>
            </div>
          ) : (
            <div className="space-y-6 pt-2">
              <div className="flex items-center justify-center gap-3">
                <span className="relative flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500"></span>
                </span>
                <span className="font-cinzel text-xs sm:text-sm font-bold text-[#ffd700] tracking-wider uppercase">
                  Awaiting Administrator Signal
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 flex flex-col sm:flex-row items-center justify-around gap-4 text-xs font-mono">
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[11px] font-sans">CURRENT STATE</span>
                  <span className="text-amber-400 font-bold uppercase">{eventStatus.replace(/_/g, " ")}</span>
                </div>
                <div className="hidden sm:block w-px h-8 bg-slate-800" />
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[11px] font-sans">SYNCHRONIZED DURATION</span>
                  <span className="text-[#ffd700] font-bold">{durationMinutes} MINUTES</span>
                </div>
                <div className="hidden sm:block w-px h-8 bg-slate-800" />
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[11px] font-sans">TERMINAL DISPATCH</span>
                  <span className="text-emerald-400 font-bold">AUTOMATIC AUTO-LAUNCH</span>
                </div>
              </div>

              <p className="text-xs text-slate-400 font-sans max-w-md mx-auto">
                Please remain on this page. Do not close or refresh your browser. All registered teams will enter the arena simultaneously.
              </p>

              <div className="pt-2 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleManualCheck}
                  disabled={isChecking || isStarting}
                  className="btn-ww-secondary !py-2.5 !px-6 rounded-lg text-xs font-cinzel flex items-center gap-2 hover:border-[#ffd700]/70 transition-all shadow-md"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? "animate-spin" : ""}`} />
                  <span>{isChecking ? "Checking Status..." : "Check Status"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
