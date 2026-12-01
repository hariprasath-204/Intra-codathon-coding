"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { StopCircle, Home } from "lucide-react";

export default function ExamEndedPage() {
  useEffect(() => {
    // Lock body overflow so no scrollbar appears on the ended page
    if (typeof document !== "undefined") {
      document.body.style.overflow = "hidden";
    }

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

    return () => {
      if (typeof document !== "undefined") {
        document.body.style.overflow = "";
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#06070a] text-slate-200 flex flex-col justify-center items-center px-4 sm:px-6 select-none">
      {/* Background ambient gold aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#ffd700]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-2xl mx-auto w-full relative z-10">
        <div className="ww-card p-6 sm:p-8 text-center space-y-5 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
          {/* Status Icon */}
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-slate-800/80 border-2 border-slate-600 text-slate-300 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(148,163,184,0.2)]">
            <StopCircle className="w-6 h-6 sm:w-7 sm:h-7 text-slate-300" />
          </div>

          {/* Heading */}
          <div className="space-y-1.5">
            <div className="ww-category-badge">✦ TOURNAMENT OFFICIALLY CONCLUDED ✦</div>
            <h1 className="text-2xl sm:text-3xl font-cinzel font-extrabold text-[#ffd700] tracking-wider uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
              Event Ended
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto font-sans leading-relaxed">
              NATIONAL LEVEL CODATHAN 2k26 has concluded. All submissions are archived &amp; sealed, and security restrictions are released.
            </p>
          </div>

          {/* Important Status Metrics */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 flex flex-col sm:flex-row items-center justify-around gap-3 text-xs font-mono">
            <div className="space-y-0.5">
              <span className="text-slate-400 block text-[10px] font-sans">ARENA STATE</span>
              <span className="text-rose-400 font-bold uppercase">CONCLUDED</span>
            </div>
            <div className="hidden sm:block w-px h-7 bg-slate-800" />
            <div className="space-y-0.5">
              <span className="text-slate-400 block text-[10px] font-sans">SUBMISSIONS</span>
              <span className="text-emerald-400 font-bold">ARCHIVED &amp; SEALED</span>
            </div>
            <div className="hidden sm:block w-px h-7 bg-slate-800" />
            <div className="space-y-0.5">
              <span className="text-slate-400 block text-[10px] font-sans">SECURITY</span>
              <span className="text-[#ffd700] font-bold">RELEASED</span>
            </div>
          </div>

          {/* Return Action */}
          <div className="pt-1 flex items-center justify-center">
            <Link href="/">
              <button className="btn-ww-primary !py-2.5 !px-7 rounded-lg text-xs font-cinzel flex items-center gap-2 hover:border-[#ffd700]/70 transition-all shadow-md">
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
