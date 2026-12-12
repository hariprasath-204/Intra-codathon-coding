"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { siteConfig } from "@/config/site";
import {
  Shield,
  Laptop,
  AlertTriangle,
  ArrowRight,
  Lock,
  Loader2,
  Sparkles,
  KeyRound,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [teamId, setTeamId] = useState("");
  const [leaderIdentifier, setLeaderIdentifier] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAlreadyLoggedInError, setIsAlreadyLoggedInError] = useState(false);
  const [isTeamLoginDisabled, setIsTeamLoginDisabled] = useState(false);

  // Generate or read stable browser device fingerprint
  const [deviceId, setDeviceId] = useState<string>("");

  useEffect(() => {
    // Lock html and body overflow so no scrollbar ever appears on the login screen
    if (typeof document !== "undefined") {
      document.documentElement.style.overflow = "hidden";
      document.documentElement.style.overscrollBehavior = "none";
      document.body.style.overflow = "hidden";
      document.body.style.overscrollBehavior = "none";
    }

    let id = localStorage.getItem("codathan_device_id");
    if (!id) {
      id = `dev-${Math.random().toString(36).substring(2, 10)}-${Date.now()}`;
      localStorage.setItem("codathan_device_id", id);
    }
    setDeviceId(id);

    // Clean any legacy persistent candidate tokens so the login form is always presented
    localStorage.removeItem("codathan_team_id");
    localStorage.removeItem("codathan_session_token");
    localStorage.removeItem("codathan_team_data");

    // Check if team login is globally enabled via config and fetch duration
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.config) {
          if (data.config.features?.teamLogin === false) {
            setIsTeamLoginDisabled(true);
          }
        }
      })
      .catch((e) => console.error("Config check error:", e));

    return () => {
      if (typeof document !== "undefined") {
        document.documentElement.style.overflow = "";
        document.documentElement.style.overscrollBehavior = "";
        document.body.style.overflow = "";
        document.body.style.overscrollBehavior = "";
      }
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsAlreadyLoggedInError(false);

    if (!teamId.trim() || !leaderIdentifier.trim()) {
      setErrorMessage("Please enter both your Team ID and Leader Email/Register Number.");
      return;
    }

    setIsLoading(true);

    const activeDeviceId =
      deviceId ||
      (typeof window !== "undefined" ? localStorage.getItem("codathan_device_id") : "") ||
      `dev-${Date.now()}`;
    const activeToken =
      typeof window !== "undefined"
        ? sessionStorage.getItem("codathan_session_token") || localStorage.getItem("codathan_session_token")
        : undefined;

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: teamId.trim(),
          leaderIdentifier: leaderIdentifier.trim(),
          deviceId: activeDeviceId,
          sessionToken: activeToken,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.code === "DEVICE_LOCKED" || data.code === "ALREADY_LOGGED_IN") {
          setIsAlreadyLoggedInError(true);
        } else {
          setErrorMessage(data.error || "Login failed.");
        }
        setIsLoading(false);
        return;
      }

      // Store authenticated team session in sessionStorage for active browser lifecycle
      sessionStorage.setItem("codathan_team_id", data.team.id);
      sessionStorage.setItem("codathan_session_token", data.team.sessionToken);
      localStorage.removeItem("codathan_team_id");
      localStorage.removeItem("codathan_session_token");
      localStorage.removeItem("codathan_team_data");

      // Navigate directly to Examination Instructions
      router.push("/exam/instructions");
    } catch (err: any) {
      setErrorMessage(err.message || "Network error. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 w-screen h-[100dvh] overflow-hidden flex flex-col justify-center items-center py-2 px-4 bg-transparent select-none z-20">
      {/* 1. Prestige Header & College Branding */}
      <div className="text-center space-y-1.5 mb-2.5 z-10 w-full max-w-4xl mx-auto shrink-0">
        <div className="inline-flex flex-col items-center justify-center px-6 sm:px-10 py-2 sm:py-2.5 rounded-2xl border-2 border-[#ffd700]/60 bg-gradient-to-b from-[#161c2e]/98 via-[#0e1220]/98 to-[#080a14]/98 backdrop-blur-xl shadow-[0_0_25px_rgba(255,215,0,0.22)] text-center space-y-1">
          <span className="font-cinzel text-xs sm:text-sm md:text-base font-black uppercase tracking-wider text-[#ffd700] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            AYYA NADAR JANAKI AMMAL COLLEGE (AUTONOMOUS)
          </span>
          <span className="font-cinzel text-[10px] sm:text-xs md:text-xs text-amber-200/95 font-bold tracking-wide uppercase">
            DEPARTMENT OF COMPUTER APPLICATIONS (UG AND PG)
          </span>
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-cinzel font-extrabold text-[#ffd700] tracking-wider drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] uppercase">
            CODATHON AUTHENTICATION
          </h1>
        </div>
      </div>

      {/* Alert Notices (if any) */}
      {(isTeamLoginDisabled || isAlreadyLoggedInError || (errorMessage && !isAlreadyLoggedInError)) && (
        <div className="w-full max-w-xl mx-auto space-y-2 mb-3 z-20 shrink-0">
          {isTeamLoginDisabled && (
            <div className="p-3 rounded-xl bg-amber-950/80 border border-amber-500/60 text-amber-200 text-xs flex items-center gap-3 shadow-xl">
              <Lock className="w-4 h-4 shrink-0 text-amber-400" />
              <div>
                <div className="font-cinzel font-bold text-amber-300 tracking-wide text-xs">
                  CANDIDATE SIGN-IN RESTRICTED
                </div>
                <span className="font-sans text-[11px]">
                  Candidate login is temporarily locked by the Event Administrator. Access will open shortly.
                </span>
              </div>
            </div>
          )}

          {isAlreadyLoggedInError && (
            <div className="p-4 rounded-xl bg-[#2a0808]/95 border-2 border-rose-500 shadow-2xl text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-rose-600/20 text-rose-300 flex items-center justify-center mx-auto border border-rose-500/40">
                <Laptop className="w-5 h-5" />
              </div>
              <h2 className="font-cinzel text-xs sm:text-sm font-extrabold text-white tracking-widest uppercase">
                ALREADY LOGGED IN ON ANOTHER DEVICE!
              </h2>
              <p className="text-[11px] text-rose-200 leading-relaxed font-sans">
                This squad is active on another machine. Exactly ONE PC or laptop is permitted per team.
              </p>
              <div className="text-[10.5px] text-rose-300 font-sans">
                Need session recovery? Ask the Lab Invigilator or Admin to reset your device token.
              </div>
            </div>
          )}

          {errorMessage && !isAlreadyLoggedInError && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-3 shadow-xl">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span className="font-sans text-[11px]">{errorMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* 2. Main Arena Section: Guide on Left, Grand Arena Gateway Card in Center */}
      <div className="w-full max-w-5xl xl:max-w-6xl relative flex items-center justify-center z-10">
        <div className="relative w-full flex flex-col lg:block items-center justify-center">
          {/* Left Column: Harry Guide Avatar + Speech Bubble */}
          <div className="hidden lg:flex lg:absolute lg:left-2 xl:left-8 lg:top-1/2 lg:-translate-y-1/2 flex-col items-center justify-center select-none space-y-2 z-20">
            {/* Speech bubble */}
            <div className="relative w-full max-w-[230px] bg-gradient-to-br from-[#181d30]/95 via-[#0e111d]/98 to-[#090b14]/98 border border-[#ffd700]/60 rounded-2xl p-3 shadow-[0_10px_30px_rgba(0,0,0,0.8),0_0_20px_rgba(255,215,0,0.2)] text-left backdrop-blur-md">
              <div className="flex items-center justify-between text-[11px] font-cinzel font-bold text-[#ffd700] tracking-wider pb-1 border-b border-[#c5a059]/30">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#ffd700]" />
                  ARENA GUIDE
                </span>
                <span className="text-[10px] text-emerald-400 font-sans font-semibold">Guide</span>
              </div>
              <p className="font-sans text-xs text-slate-100 leading-relaxed pt-2 font-medium">
                Enter Team ID and Leader Registration No to enter the event.
              </p>
              {/* Pointer pointing down */}
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#0e111d] border-r border-b border-[#ffd700]/60 transform rotate-45" />
            </div>

            {/* Boy Avatar */}
            <div className="relative w-32 h-44 sm:w-36 sm:h-48 transition-transform duration-500 hover:scale-105">
              <Image
                src="/hp-assets/harry-chibi.png"
                alt="Guide Avatar"
                fill
                sizes="160px"
                className="object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.9)] drop-shadow-[0_0_25px_rgba(255,215,0,0.35)]"
                priority
              />
            </div>
          </div>

          {/* Centered Arena Gateway Form Card */}
          <div className="w-full max-w-md mx-auto relative rounded-2xl bg-[#0b0e1cee]/92 border-2 border-[#c5a059]/45 backdrop-blur-2xl p-4 sm:p-5 space-y-3 shadow-[0_20px_50px_rgba(0,0,0,0.95),0_0_35px_rgba(197,160,89,0.18)] z-10">
            {/* Ornate Gold Filigree Corners */}
            <span className="absolute top-2.5 left-3 text-[#ffd700]/70 font-cinzel text-xs select-none pointer-events-none">
              ✦
            </span>
            <span className="absolute top-2.5 right-3 text-[#ffd700]/70 font-cinzel text-xs select-none pointer-events-none">
              ✦
            </span>
            <span className="absolute bottom-2.5 left-3 text-[#ffd700]/70 font-cinzel text-xs select-none pointer-events-none">
              ✦
            </span>
            <span className="absolute bottom-2.5 right-3 text-[#ffd700]/70 font-cinzel text-xs select-none pointer-events-none">
              ✦
            </span>

            {/* Card Top Title Ornament */}
            <div className="flex items-center justify-center gap-3 border-b border-[#c5a059]/25 pb-3">
              <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#ffd700]" />
              <span className="text-[11px] sm:text-xs font-cinzel font-bold text-[#ffd700] tracking-widest uppercase flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#ffd700]" />
                ENTER THE ARENA GATEWAY
                <Sparkles className="w-3.5 h-3.5 text-[#ffd700]" />
              </span>
              <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#ffd700]" />
            </div>

            <form onSubmit={handleLogin} className="space-y-3">
              {/* Input 1: Assigned Team ID */}
              <div className="space-y-1">
                <label className="flex items-center justify-between font-cinzel text-xs font-bold text-[#e7ca7a] tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#ffd700]" />
                    TEAM ID *
                  </span>
                </label>

                <div className="relative">
                  <input
                    type="text"
                    required
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value.toUpperCase())}
                    placeholder="e.g. COD26-T01"
                    className="w-full px-3.5 py-2.5 rounded-lg text-white font-mono text-sm uppercase placeholder:normal-case placeholder:font-sans bg-[#0c0e15] border border-[#c5a059]/40 hover:border-[#ffd700]/60 focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]/50 transition-all duration-300"
                  />
                </div>
              </div>

              {/* Input 2: Leader Registration No as Password */}
              <div className="space-y-1">
                <label className="flex items-center justify-between font-cinzel text-xs font-bold text-[#e7ca7a] tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#ffd700]" />
                    LEADER REGISTRATION NO (PASSWORD) *
                  </span>
                </label>

                <div className="relative">
                  <input
                    type="text"
                    required
                    value={leaderIdentifier}
                    onChange={(e) => setLeaderIdentifier(e.target.value)}
                    placeholder="e.g. 24MCA001"
                    className="w-full px-3.5 py-2.5 rounded-lg text-white text-sm bg-[#0c0e15] border border-[#c5a059]/40 hover:border-[#ffd700]/60 focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]/50 transition-all duration-300"
                  />
                </div>
              </div>

              {/* Strict Notice */}
              <div className="p-2.5 rounded-xl bg-[#121624] border border-[#c5a059]/30 text-xs text-slate-300 flex items-start gap-2.5 shadow-inner">
                <Lock className="w-3.5 h-3.5 text-[#ffd700] shrink-0 mt-0.5" />
                <span className="font-sans leading-relaxed text-[11px]">
                  <strong className="text-[#ffd700] font-cinzel">STRICT WARD:</strong> Logging in binds this computer to your team&apos;s active exam session.
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || isTeamLoginDisabled}
                className={`btn-ww-primary w-full py-3 rounded-lg text-xs sm:text-sm tracking-widest uppercase flex items-center justify-center gap-2 font-cinzel font-bold shadow-[0_6px_25px_rgba(197,160,89,0.35)] hover:shadow-[0_10px_35px_rgba(255,215,0,0.55)] transition-all ${
                  isTeamLoginDisabled ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Squad Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>AUTHENTICATE &amp; ENTER ARENA</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
