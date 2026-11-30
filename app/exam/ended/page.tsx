"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import {
  StopCircle,
  Home,
  CheckCircle2,
  ShieldCheck,
  Crown,
} from "lucide-react";

export default function ExamEndedPage() {
  const [team, setTeam] = useState<any>(null);

  useEffect(() => {
    // Release all proctoring locks, keys, and fullscreen upon reaching ended page
    if (typeof document !== "undefined" && document.fullscreenElement) {
      try {
        document.exitFullscreen().catch(() => {});
      } catch (_) {}
    }
    const nav = typeof navigator !== "undefined" ? (navigator as any) : null;
    if (nav?.keyboard && typeof nav.keyboard.unlock === "function") {
      try {
        nav.keyboard.unlock();
      } catch (_) {}
    }

    const teamId = sessionStorage.getItem("codathan_team_id") || localStorage.getItem("codathan_team_id");
    const token = sessionStorage.getItem("codathan_session_token") || localStorage.getItem("codathan_session_token");

    if (teamId) {
      fetch("/api/auth/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId, token }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.team) {
            setTeam(data.team);
          }
        })
        .catch(() => {});
    }
  }, []);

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

        {/* Center: Ended Page Content in One Box */}
        <div className="ww-card p-6 sm:p-10 text-center space-y-6 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
          {/* Status Icon */}
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-800/80 border-2 border-slate-600 text-slate-300 flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(148,163,184,0.2)]">
            <StopCircle className="w-7 h-7 sm:w-8 sm:h-8 text-slate-300" />
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <div className="ww-category-badge">✦ TOURNAMENT OFFICIALLY CONCLUDED ✦</div>
            <h1 className="text-2xl sm:text-4xl font-cinzel font-extrabold text-[#ffd700] tracking-wider uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
              Event Ended
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto font-sans leading-relaxed">
              NATIONAL LEVEL CODATHAN 2k26 has officially been concluded by the event administration.
            </p>
          </div>

          {/* Reassurance Notice */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 text-xs sm:text-sm text-slate-200 leading-relaxed font-sans space-y-2 max-w-2xl mx-auto">
            <div className="flex items-center justify-center gap-2 text-[#ffd700] font-cinzel font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>All Solutions Archived &amp; Sealed</span>
            </div>
            <p className="text-slate-300 text-xs sm:text-sm">
              The coding arena has been closed. All candidate progress, code submissions, and test case results have been safely stored for official judging and leaderboard compilation.
            </p>
          </div>

          {/* Status Metrics Block */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 flex flex-col sm:flex-row items-center justify-around gap-4 text-xs font-mono max-w-2xl mx-auto">
            <div className="space-y-1">
              <span className="text-slate-400 block text-[11px] font-sans">ARENA STATE</span>
              <span className="text-rose-400 font-bold uppercase">CONCLUDED</span>
            </div>
            <div className="hidden sm:block w-px h-8 bg-slate-800" />
            <div className="space-y-1">
              <span className="text-slate-400 block text-[11px] font-sans">EVALUATION</span>
              <span className="text-[#ffd700] font-bold">IN PROGRESS</span>
            </div>
            <div className="hidden sm:block w-px h-8 bg-slate-800" />
            <div className="space-y-1">
              <span className="text-slate-400 block text-[11px] font-sans">SUBMISSIONS</span>
              <span className="text-emerald-400 font-bold">ARCHIVED &amp; SEALED</span>
            </div>
          </div>

          {/* Security & Keys Released Badge */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs sm:text-sm flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(16,185,129,0.15)] text-center font-cinzel font-bold max-w-2xl mx-auto">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>TOURNAMENT CONCLUDED • ALL SECURITY RESTRICTIONS &amp; SHORTCUTS RELEASED</span>
          </div>

          {/* Institutional Signature */}
          <div className="pt-1 text-xs text-slate-400 space-y-0.5 font-sans">
            <p className="font-cinzel font-bold text-[#e7ca7a]">{siteConfig.institution}</p>
            <p>{siteConfig.department}</p>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-center">
            <Link href="/">
              <button className="btn-ww-primary !py-2.5 !px-8 rounded-lg text-xs font-cinzel flex items-center gap-2 hover:border-[#ffd700]/70 transition-all shadow-md">
                <Home className="w-4 h-4" />
                <span>RETURN TO HOME</span>
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
