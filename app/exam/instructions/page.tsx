"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import {
  Users,
  Layers,
  Trophy,
  Code2,
  Terminal,
  FileCheck2,
  ShieldAlert,
  ArrowRight,
  CheckSquare,
  Square,
  Sparkles,
} from "lucide-react";

interface RuleSection {
  id: number;
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  points: string[];
}

const OFFICIAL_CONTEST_RULES: RuleSection[] = [
  {
    id: 1,
    title: "Team Rules",
    icon: Users,
    points: [
      "Each team may have a maximum of 2 members.",
      "Only one PC or laptop is permitted per team.",
      "All registered team members must collaborate exclusively on the designated workstation.",
      "Use of extra devices, mobile phones, or outside help (other teams, online sources, or AI tools) is not permitted unless the organizers allow it.",
    ],
  },
  {
    id: 2,
    title: "Contest Structure",
    icon: Layers,
    points: [
      "The codeathon consists of 3 rounds, and each round contains 3 questions.",
      "The organizer will present the problem statement for each question. Teams must read it carefully, understand it, and solve it.",
    ],
  },
  {
    id: 3,
    title: "Question Selection Rules",
    icon: Trophy,
    points: [
      "Teams may select any one question from the current round.",
      "Once a question is selected, the team cannot switch to another question until the current one is completed.",
      "A question is complete only when the submitted code passes all test cases.",
    ],
  },
  {
    id: 4,
    title: "Coding Rules",
    icon: Code2,
    points: [
      "Only C++ or Java is permitted. Teams must choose one and write their code in it.",
      "Teams must save their code manually. The organizers are not responsible for any loss of unsaved code.",
    ],
  },
  {
    id: 5,
    title: "Sample Test Cases and Console Rules",
    icon: Terminal,
    points: [
      "Each problem page displays Sample Test Cases, divided into two parts: Sample Input and Sample Output.",
      'Each Sample Input has a "Use" button. Clicking it automatically fills that input into the Custom Input (stdin) console, so teams do not need to type it manually.',
      "Teams may also type their own custom input into the Custom Input console to test their code.",
      "After running the code, the result appears in the Output Console. Teams must compare it with the Sample Output shown on the page.",
    ],
  },
  {
    id: 6,
    title: "Submission Rules",
    icon: FileCheck2,
    points: [
      "Teams should submit the code only after the output matches the sample output.",
      "After submission, the system checks the code against hidden test cases in the background.",
      "If all test cases pass, the team may move on to the next question.",
      "If any test case fails, the team cannot move on and must continue working on the same question until it passes.",
    ],
  },
  {
    id: 7,
    title: "Discipline and Fair Play",
    icon: ShieldAlert,
    points: [
      "Any malpractice, including copying, sharing code, or tampering with the system, may lead to warning, penalty, or disqualification.",
      "Teams must follow the instructions of the coordinators and volunteers at all times.",
      "The decision of the organizing committee and judges is final and binding.",
    ],
  },
];

const RULE_ICONS: Record<number, React.ComponentType<{ className?: string }>> = {
  1: Users,
  2: Layers,
  3: Trophy,
  4: Code2,
  5: Terminal,
  6: FileCheck2,
  7: ShieldAlert,
};

export default function InstructionsPage() {
  const router = useRouter();
  const [acknowledged, setAcknowledged] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState<number>(120);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isExamGateOpen, setIsExamGateOpen] = useState(true);
  const [rulesBadge, setRulesBadge] = useState("RULES & PROTOCOLS");
  const [rulesTitle, setRulesTitle] = useState("Rules & Protocols");
  const [eventName, setEventName] = useState("NATIONAL LEVEL CODATHAN 2k26");
  const [ruleSections, setRuleSections] = useState<RuleSection[]>([]);

  useEffect(() => {
    const teamId = sessionStorage.getItem("codathan_team_id") || localStorage.getItem("codathan_team_id");
    const token = sessionStorage.getItem("codathan_session_token") || localStorage.getItem("codathan_session_token");

    if (!teamId || !token) {
      router.push("/login");
      return;
    }

    // 1. Fetch live exam status
    fetch("/api/exam/status")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          if (data.durationMinutes) {
            setDurationMinutes(data.durationMinutes);
          }
          if (data.isExamGateOpen === false) {
            setIsExamGateOpen(false);
          }
        }
      })
      .catch(() => {});

    // 2. Fetch decree configuration from Firebase Firestore
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.config?.general) {
          const g = data.config.general;
          if (g.rulesBadge) setRulesBadge(g.rulesBadge);
          if (g.rulesTitle) setRulesTitle(g.rulesTitle);
          if (g.eventName) {
            setEventName(
              g.eventName.replace(/\bNL\s*-\s*/gi, "NATIONAL LEVEL ").replace(/\bNL\s+/gi, "NATIONAL LEVEL ")
            );
          }
          if (Array.isArray(g.rulesSections) && g.rulesSections.length > 0) {
            setRuleSections(g.rulesSections);
          }
        }
      })
      .catch(() => {});

    // 3. Fetch contest rules directly from Firebase Firestore rules collection
    fetch("/api/exam/rules")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.rules) && data.rules.length > 0) {
          setRuleSections(data.rules);
        }
      })
      .catch(() => {});
  }, [router]);

  const handleProceed = async () => {
    setIsNavigating(true);
    try {
      const res = await fetch("/api/exam/status");
      const data = await res.json();
      if (data.success) {
        if (data.isExamGateOpen === false) {
          setIsExamGateOpen(false);
          setIsNavigating(false);
          return;
        }
        if (data.isEnded) {
          router.push("/exam/ended");
          return;
        }
        if (!data.isLive && !data.isPaused) {
          router.push("/exam/waiting");
          return;
        }
      }
    } catch (e) {}
    router.push("/exam");
  };

  const allRules = ruleSections.length > 0 ? ruleSections : OFFICIAL_CONTEST_RULES;
  const leftRules = allRules.filter((_, idx) => idx % 2 === 0);
  const rightRules = allRules.filter((_, idx) => idx % 2 !== 0);

  const renderRuleCard = (section: RuleSection) => {
    const Icon = section.icon || RULE_ICONS[section.id] || Sparkles;
    return (
      <div
        key={section.id}
        className="p-6 ww-card space-y-4 border border-[#c5a059]/30 hover:border-[#ffd700]/70 transition-all shadow-lg rounded-xl"
      >
        {/* Section Header */}
        <div className="flex items-center gap-3 pb-3 border-b border-[#c5a059]/25">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#c5a059]/30 to-[#ffd700]/10 border border-[#ffd700]/60 text-[#ffd700] flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(255,215,0,0.25)]">
            <Icon className="w-4 h-4 text-[#ffd700]" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-cinzel font-bold text-[#ffd700] text-sm tracking-wider">
              {section.id}.
            </span>
            <h3 className="font-cinzel text-base sm:text-lg font-bold text-white tracking-wide">
              {section.title}
            </h3>
          </div>
        </div>

        {/* Points */}
        <ul className="space-y-2.5 pl-1 sm:pl-2">
          {section.points.map((point, pIdx) => (
            <li
              key={pIdx}
              className="flex items-start gap-3 text-xs sm:text-sm text-slate-200 leading-relaxed font-sans"
            >
              <span className="text-[#ffd700] mt-1 shrink-0 text-xs">✦</span>
              <span className="flex-1 font-medium">{point}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full space-y-8 bg-transparent text-slate-200">
      {/* Header */}
      <div className="text-center space-y-2 pt-2">
        <div className="ww-category-badge">
          <span>RULES &amp; PROTOCOLS</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-cinzel font-extrabold text-[#ffd700] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] tracking-wide">
          Rules &amp; Protocols
        </h1>
      </div>

      {/* Contest Rules Sections (Split in Left and Right Side Design) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">{leftRules.map(renderRuleCard)}</div>
        <div className="space-y-6">{rightRules.map(renderRuleCard)}</div>
      </div>

      {/* Acknowledgment Agreement */}
      <div className="ww-card p-6 sm:p-8 space-y-5 rounded-xl border border-[#c5a059]/30">
        <label
          onClick={() => setAcknowledged(!acknowledged)}
          className="flex items-start gap-3 cursor-pointer select-none"
        >
          <div className="mt-0.5 text-[#ffd700]">
            {acknowledged ? (
              <CheckSquare className="w-5 h-5 fill-[#ffd700]/20 text-[#ffd700]" />
            ) : (
              <Square className="w-5 h-5 text-slate-500" />
            )}
          </div>
          <span className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans font-medium">
            Both team members agree to follow all rules of <strong className="text-[#ffd700]">NATIONAL LEVEL CODATHAN 2k26</strong>.
          </span>
        </label>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#c5a059]/20">
          <Link href="/dashboard">
            <button className="btn-ww-secondary !py-2.5 !px-5 rounded text-xs font-cinzel">
              Back to Dashboard
            </button>
          </Link>

          <button
            type="button"
            disabled={!acknowledged || isNavigating || !isExamGateOpen}
            onClick={handleProceed}
            className={`btn-ww-primary w-full sm:w-auto !py-3.5 !px-8 rounded-lg !text-xs font-cinzel tracking-wider disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
              !isExamGateOpen ? "!bg-rose-950/60 !border-rose-500/50 !text-rose-300" : ""
            }`}
          >
            <span>
              {!isExamGateOpen
                ? "EXAMINATION ARENA LOCKED"
                : isNavigating
                ? "VERIFYING HALL STATE..."
                : "ENTER EXAMINATION HALL"}
            </span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>
    </div>
  );
}
