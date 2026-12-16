"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Trophy,
  Medal,
  CheckCircle2,
  Clock,
  Shield,
  Download,
  RefreshCw,
  Code2,
  AlertTriangle,
  ExternalLink,
  Flame,
  Award,
  Sparkles,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";
import { LeaderboardEntry } from "@/types";
import { downloadLeaderboardPdf, downloadDetailedLeaderboardPdf } from "@/lib/leaderboard-pdf";

export default function AdminLeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [expandedTimings, setExpandedTimings] = useState<Record<string, boolean>>({});

  const fetchLeaderboard = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/submissions");
      const json = await res.json();
      if (json.success) {
        setLeaderboard(json.leaderboard || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const toggleExpand = (teamId: string) => {
    setExpandedTimings((prev) => ({
      ...prev,
      [teamId]: !prev[teamId],
    }));
  };

  const exportCSV = () => {
    if (leaderboard.length === 0) return;

    const headers = [
      "Rank",
      "Team ID",
      "Team Name",
      "College Name",
      "100% Solved",
      "Final Points (/10)",
      "Tests Passed",
      "Total Tests",
      "Total Finish Time",
      "Question Solve Details",
      "Tab Switches",
      "Copy Pastes",
    ];

    const rows = leaderboard.map((entry) => {
      const qTimingsStr = (entry.questionTimings || [])
        .map((qt, idx) => {
          const extras = [
            qt.linesOfCode !== undefined ? `${qt.linesOfCode} LOC` : null,
            qt.language ? qt.language : null,
          ]
            .filter(Boolean)
            .join(", ");
          return `Q${qt.questionNumber || idx + 1}: ${qt.timeTakenFormatted}${extras ? ` (${extras})` : ""}`;
        })
        .join("; ");

      return [
        entry.rank,
        `"${entry.teamId}"`,
        `"${entry.teamName.replace(/"/g, '""')}"`,
        `"${entry.collegeName.replace(/"/g, '""')}"`,
        entry.solved ? "YES" : "NO",
        entry.score,
        entry.testCasesPassed,
        entry.totalTestCases,
        `"${entry.totalFinishTimeFormatted || entry.timeTakenFormatted}"`,
        `"${qTimingsStr}"`,
        entry.tabSwitchCount,
        entry.copyPasteCount,
      ].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `intracodathon_2k26_leaderboard_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="w-8 h-8 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-cinzel font-extrabold flex items-center justify-center text-xs shadow-lg shadow-amber-400/40 border border-amber-300">
          🥇 1
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="w-8 h-8 rounded-full bg-gradient-to-r from-slate-200 via-slate-300 to-slate-400 text-slate-950 font-cinzel font-extrabold flex items-center justify-center text-xs shadow-lg border border-slate-100">
          🥈 2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="w-8 h-8 rounded-full bg-gradient-to-r from-amber-700 via-amber-800 to-amber-900 text-amber-100 font-cinzel font-extrabold flex items-center justify-center text-xs shadow-lg border border-amber-600">
          🥉 3
        </span>
      );
    }
    return (
      <span className="w-7 h-7 rounded-full bg-[#131722] text-[#ffd700] font-mono font-bold flex items-center justify-center text-xs border border-[#c5a059]/40">
        {rank}
      </span>
    );
  };

  const top1 = leaderboard[0];
  const top2 = leaderboard[1];
  const top3 = leaderboard[2];

  return (
    <div className="space-y-8 max-w-7xl mx-auto text-slate-200 pb-12">
      {/* Top Banner & Actions */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="ww-category-badge flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[#ffd700]" />
            <span>STAFF-ONLY CONFIDENTIAL CHAMPIONSHIP STANDINGS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-cinzel font-bold text-[#ffd700]">
            Official Tournament Leaderboard &amp; Winner Determination
          </h1>
          <p className="text-xs text-slate-400 font-sans mt-1">
            Deterministic Ranking Hierarchy: 1. 100% Solved Priority &bull; 2. Final Points (/10) &amp; Tests Passed &bull; 3. Total Finish Time &bull; 4. Fair Play &bull; 5. LOC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => downloadLeaderboardPdf(leaderboard)}
            disabled={leaderboard.length === 0}
            className="btn-ww-secondary !py-2 !px-3.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
            title="Download leaderboard PDF (Team ID, Rounds Point, Final Score /10)"
          >
            <FileText className="w-3.5 h-3.5 text-[#ffd700]" />
            <span>EXPORT PDF</span>
          </button>

          <button
            onClick={() => downloadDetailedLeaderboardPdf(leaderboard)}
            disabled={leaderboard.length === 0}
            className="btn-ww-secondary !py-2 !px-3.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
            title="Download question-wise PDF (Team ID, Q1..Qn Time, Passed Testcases, Final Point)"
          >
            <FileText className="w-3.5 h-3.5 text-[#ffd700]" />
            <span>EXPORT Q1-QN PDF</span>
          </button>

          <button
            onClick={exportCSV}
            disabled={leaderboard.length === 0}
            className="btn-ww-secondary !py-2 !px-3.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
            title="Download verified official rankings as CSV"
          >
            <Download className="w-3.5 h-3.5 text-[#ffd700]" />
            <span>EXPORT CSV</span>
          </button>

          <Link
            href="/admin/testcase-results"
            className="btn-ww-secondary !py-2 !px-3.5 text-xs flex items-center gap-1.5"
          >
            <Code2 className="w-3.5 h-3.5 text-[#ffd700]" />
            <span>INSPECT TEST OUTPUTS</span>
          </Link>

          <button
            onClick={fetchLeaderboard}
            className="btn-ww-primary !py-2 !px-3.5 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>REFRESH RANKINGS</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TOP 3 WINNER PODIUM (CHAMPION, 1ST RUNNER-UP, 2ND RUNNER-UP) */}
      {/* ------------------------------------------------------------- */}
      {leaderboard.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Rank 1: Grand Champion */}
          <div className="order-1 md:order-2 p-6 rounded-2xl bg-gradient-to-b from-[#241c08] via-[#14120a] to-[#0c0e15] border-2 border-[#ffd700] shadow-[0_10px_35px_rgba(255,215,0,0.35)] relative overflow-hidden transform md:-translate-y-2">
            <div className="absolute -top-6 -right-6 w-24 h-24 bg-[#ffd700]/15 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between pb-3 border-b border-[#ffd700]/30">
              <span className="px-3 py-1 rounded-full bg-[#ffd700]/20 border border-[#ffd700]/50 text-[#ffd700] font-cinzel text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                <Trophy className="w-3.5 h-3.5 text-[#ffd700]" />
                GRAND CHAMPION (1ST)
              </span>
              <span className="text-xs font-mono font-bold text-[#ffd700] px-2 py-0.5 rounded bg-[#ffd700]/10 border border-[#ffd700]/30">
                {top1.teamId}
              </span>
            </div>

            <div className="mt-4 space-y-1">
              <h3 className="text-xl font-cinzel font-extrabold text-white truncate">
                {top1.teamName}
              </h3>
              <p className="text-xs text-slate-300 font-sans truncate">{top1.collegeName}</p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 pt-3 border-t border-[#ffd700]/20 text-xs font-mono">
              <div className="p-2 rounded bg-[#0c0e15] border border-[#c5a059]/30">
                <span className="text-[10px] text-slate-400 font-sans block">Final Points</span>
                <span className="text-[#ffd700] font-bold text-sm">
                  {top1.score} / 10
                </span>
                <span className="text-[10px] text-emerald-400 block font-bold">
                  {top1.testCasesPassed}/{top1.totalTestCases} Tests
                </span>
              </div>
              <div className="p-2 rounded bg-[#0c0e15] border border-[#c5a059]/30">
                <span className="text-[10px] text-slate-400 font-sans block">Total Finish Time</span>
                <span className="text-amber-300 font-bold text-sm block">
                  {top1.totalFinishTimeFormatted || top1.timeTakenFormatted}
                </span>
                <span className="text-[10px] text-slate-400 block font-sans">
                  Total Elapsed Time
                </span>
              </div>
            </div>

            {/* Individual Question Times Chip */}
            {top1.questionTimings && top1.questionTimings.length > 0 && (
              <div className="mt-3 pt-2 border-t border-[#ffd700]/15 flex flex-wrap gap-1.5 items-center">
                <span className="text-[10px] text-[#ffd700] font-cinzel font-bold">Missions:</span>
                {top1.questionTimings.map((qt, idx) => (
                  <span
                    key={qt.questionId || idx}
                    className="px-2 py-0.5 rounded bg-[#ffd700]/10 border border-[#ffd700]/30 text-[#ffd700] text-[10px] font-mono font-bold"
                  >
                    Q{qt.questionNumber || idx + 1}: {qt.timeTakenFormatted}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Rank 2: 1st Runner Up */}
          <div className="order-2 md:order-1 p-5 rounded-2xl bg-gradient-to-b from-[#181d26] via-[#10131a] to-[#0c0e15] border border-slate-400/50 shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-500/30">
              <span className="px-2.5 py-1 rounded-full bg-slate-300/15 border border-slate-400/40 text-slate-200 font-cinzel text-xs font-bold flex items-center gap-1.5">
                <Medal className="w-3.5 h-3.5 text-slate-300" />
                1ST RUNNER-UP (2ND)
              </span>
              <span className="text-xs font-mono font-bold text-slate-300 px-2 py-0.5 rounded bg-slate-400/10 border border-slate-400/30">
                {top2 ? top2.teamId : "PENDING"}
              </span>
            </div>

            {top2 ? (
              <>
                <div className="mt-4 space-y-1">
                  <h3 className="text-lg font-cinzel font-bold text-white truncate">
                    {top2.teamName}
                  </h3>
                  <p className="text-xs text-slate-400 font-sans truncate">{top2.collegeName}</p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 pt-3 border-t border-slate-700/50 text-xs font-mono">
                  <div className="p-2 rounded bg-[#0c0e15] border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-sans block">Final Points</span>
                    <span className="text-slate-200 font-bold text-sm">
                      {top2.score} / 10
                    </span>
                    <span className="text-[10px] text-emerald-400 block font-bold">
                      {top2.testCasesPassed}/{top2.totalTestCases} Tests
                    </span>
                  </div>
                  <div className="p-2 rounded bg-[#0c0e15] border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-sans block">Finish Time</span>
                    <span className="text-slate-300 font-bold text-sm block">
                      {top2.totalFinishTimeFormatted || top2.timeTakenFormatted}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-sans">
                      Total Elapsed Time
                    </span>
                  </div>
                </div>

                {top2.questionTimings && top2.questionTimings.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-slate-800 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[10px] text-slate-400 font-cinzel font-bold">Missions:</span>
                    {top2.questionTimings.map((qt, idx) => (
                      <span
                        key={qt.questionId || idx}
                        className="px-2 py-0.5 rounded bg-slate-400/10 border border-slate-400/20 text-slate-300 text-[10px] font-mono"
                      >
                        Q{qt.questionNumber || idx + 1}: {qt.timeTakenFormatted}
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="mt-8 text-center text-xs text-slate-500 font-cinzel">Awaiting runner-up</p>
            )}
          </div>

          {/* Rank 3: 2nd Runner Up */}
          <div className="order-3 p-5 rounded-2xl bg-gradient-to-b from-[#1e1510] via-[#120e0a] to-[#0c0e15] border border-amber-700/50 shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-amber-800/30">
              <span className="px-2.5 py-1 rounded-full bg-amber-700/20 border border-amber-600/40 text-amber-200 font-cinzel text-xs font-bold flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-500" />
                2ND RUNNER-UP (3RD)
              </span>
              <span className="text-xs font-mono font-bold text-amber-300 px-2 py-0.5 rounded bg-amber-700/10 border border-amber-700/30">
                {top3 ? top3.teamId : "PENDING"}
              </span>
            </div>

            {top3 ? (
              <>
                <div className="mt-4 space-y-1">
                  <h3 className="text-lg font-cinzel font-bold text-white truncate">
                    {top3.teamName}
                  </h3>
                  <p className="text-xs text-slate-400 font-sans truncate">{top3.collegeName}</p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 pt-3 border-t border-amber-900/40 text-xs font-mono">
                  <div className="p-2 rounded bg-[#0c0e15] border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-sans block">Final Points</span>
                    <span className="text-amber-200 font-bold text-sm">
                      {top3.score} / 10
                    </span>
                    <span className="text-[10px] text-emerald-400 block font-bold">
                      {top3.testCasesPassed}/{top3.totalTestCases} Tests
                    </span>
                  </div>
                  <div className="p-2 rounded bg-[#0c0e15] border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-sans block">Finish Time</span>
                    <span className="text-amber-300 font-bold text-sm block">
                      {top3.totalFinishTimeFormatted || top3.timeTakenFormatted}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-sans">
                      Total Elapsed Time
                    </span>
                  </div>
                </div>

                {top3.questionTimings && top3.questionTimings.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-amber-900/30 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[10px] text-amber-400 font-cinzel font-bold">Missions:</span>
                    {top3.questionTimings.map((qt, idx) => (
                      <span
                        key={qt.questionId || idx}
                        className="px-2 py-0.5 rounded bg-amber-700/10 border border-amber-700/30 text-amber-300 text-[10px] font-mono"
                      >
                        Q{qt.questionNumber || idx + 1}: {qt.timeTakenFormatted}
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="mt-8 text-center text-xs text-slate-500 font-cinzel">Awaiting bronze contender</p>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* COMPLETE DETAILED LEADERBOARD TABLE                           */}
      {/* ------------------------------------------------------------- */}
      <div className="rounded-2xl border border-[#c5a059]/30 bg-[#0c0e15] overflow-hidden shadow-2xl">
        <div className="p-4 bg-[#090b12] border-b border-[#c5a059]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#ffd700]" />
            <h2 className="font-cinzel text-sm font-bold text-[#ffd700] tracking-wider uppercase">
              Full Tournament Standings ({leaderboard.length} Squads)
            </h2>
          </div>
          <span className="text-[11px] font-sans text-slate-400">
            Click on any team row to inspect individual mission solve times
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-[#06070a] text-[#ffd700] uppercase tracking-wider font-cinzel text-[11px] border-b border-[#c5a059]/30">
              <tr>
                <th className="p-3.5 text-center w-14">Rank</th>
                <th className="p-3.5">Squad &amp; College</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5 text-center">Points (/10)</th>
                <th className="p-3.5 text-center">Tests Passed</th>
                <th className="p-3.5 text-center">All Question Finish Time</th>
                <th className="p-3.5 text-center">Individual Mission Times</th>
                <th className="p-3.5 text-center">Fair Play Audit</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c5a059]/20 font-sans text-slate-300">
              {leaderboard.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-500 font-cinzel">
                    No evaluated tournament submissions available for ranking yet.
                  </td>
                </tr>
              ) : (
                leaderboard.map((entry) => {
                  const isExpanded = !!expandedTimings[entry.teamId];
                  return (
                    <React.Fragment key={entry.teamId}>
                      <tr
                        onClick={() => toggleExpand(entry.teamId)}
                        className={`cursor-pointer transition-colors ${
                          entry.rank === 1
                            ? "bg-[#ffd700]/5 hover:bg-[#ffd700]/10 font-medium"
                            : entry.rank <= 3
                            ? "bg-slate-900/50 hover:bg-slate-800/60"
                            : "hover:bg-[#131722]/60"
                        }`}
                      >
                        {/* Rank */}
                        <td className="p-3.5 text-center flex items-center justify-center">
                          {getRankBadge(entry.rank)}
                        </td>

                        {/* Squad & College */}
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#ffd700] px-1.5 py-0.5 rounded bg-[#c5a059]/15 border border-[#c5a059]/40">
                              {entry.teamId}
                            </span>
                            <div>
                              <div className="font-bold text-white font-cinzel">{entry.teamName}</div>
                              <div className="text-[10.5px] text-slate-400 font-sans">
                                {entry.collegeName}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="p-3.5 text-center">
                          {entry.liveStatus === "ended" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-400 text-[10.5px] font-bold font-mono">
                              END
                            </span>
                          ) : entry.liveStatus === "active" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-[10.5px] font-bold font-mono">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                              ACTIVE
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-500/15 border border-slate-500/40 text-slate-300 text-[10.5px] font-bold font-mono">
                              INACTIVE
                            </span>
                          )}
                        </td>

                        {/* Points (/10) */}
                        <td className="p-3.5 text-center font-mono font-extrabold text-[#ffd700] text-sm">
                          {entry.score} <span className="text-[11px] text-slate-400 font-normal">/ 10</span>
                        </td>

                        {/* Tests Passed */}
                        <td className="p-3.5 text-center font-mono">
                          <span
                            className={`font-bold ${
                              entry.testCasesPassed === entry.totalTestCases
                                ? "text-emerald-400"
                                : "text-amber-300"
                            }`}
                          >
                            {entry.testCasesPassed} / {entry.totalTestCases}
                          </span>
                        </td>

                        {/* All Question Finish Time */}
                        <td className="p-3.5 text-center font-mono">
                          <span className="text-[#ffd700] font-bold text-sm block">
                            {entry.totalFinishTimeFormatted || entry.timeTakenFormatted}
                          </span>
                          <span className="text-[10px] text-slate-400 font-sans block">
                            Total Elapsed Time
                          </span>
                        </td>

                        {/* Individual Mission Times */}
                        <td className="p-3.5 text-center">
                          {entry.questionTimings && entry.questionTimings.length > 0 ? (
                            <div className="flex items-center justify-center gap-1.5 flex-wrap max-w-xs mx-auto">
                              {entry.questionTimings.map((qt, idx) => {
                                const isSolved = qt.timeTakenSeconds > 0;
                                return (
                                  <span
                                    key={qt.questionId || idx}
                                    className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${
                                      isSolved
                                        ? "bg-slate-800 border-[#c5a059]/30 text-slate-200"
                                        : "bg-slate-900/60 border-slate-700/60 text-slate-500"
                                    }`}
                                    title={
                                      isSolved
                                        ? `${qt.questionTitle}: solved in ${qt.timeTakenFormatted}`
                                        : `${qt.questionTitle}: not completed`
                                    }
                                  >
                                    Q{qt.questionNumber || idx + 1}: {qt.timeTakenFormatted}
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono font-medium">
                              {entry.timeTakenFormatted || "—"}
                            </span>
                          )}
                        </td>

                        {/* Fair Play Audit */}
                        <td className="p-3.5 text-center font-mono text-[11px]">
                          <div className="flex items-center justify-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold ${
                                entry.tabSwitchCount === 0
                                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                                  : entry.tabSwitchCount >= 3
                                  ? "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                                  : "bg-amber-500/10 text-amber-300 border border-amber-500/30"
                              }`}
                              title={`${entry.tabSwitchCount} tab switch events`}
                            >
                              {entry.tabSwitchCount} Tabs
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded ${
                                entry.copyPasteCount === 0
                                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                                  : "bg-amber-500/10 text-amber-300 border border-amber-500/30"
                              }`}
                              title={`${entry.copyPasteCount} external clipboard paste events`}
                            >
                              {entry.copyPasteCount} Paste
                            </span>
                          </div>
                        </td>

                        {/* Action */}
                        <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <Link
                            href={`/admin/testcase-results?teamId=${entry.teamId}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#131722] hover:bg-[#1f2638] border border-[#c5a059]/40 text-[#ffd700] hover:text-white text-[11px] font-cinzel font-bold transition-colors"
                          >
                            <span>INSPECT</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>

                      {/* Expandable Per-Question Breakdown Row */}
                      {isExpanded && entry.questionTimings && entry.questionTimings.length > 0 && (
                        <tr className="bg-[#090b14]/90 border-b border-[#c5a059]/30">
                          <td colSpan={9} className="p-4 pl-14">
                            <div className="space-y-2">
                              <span className="text-[11px] font-cinzel font-bold text-[#ffd700] uppercase tracking-wider block">
                                ✦ Detailed Question-by-Question Solve Metrics: {entry.teamName} ({entry.teamId})
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                                {entry.questionTimings.map((qt, idx) => (
                                  <div
                                    key={qt.questionId || idx}
                                    className="p-3 rounded-xl bg-[#0e1220] border border-[#c5a059]/30 space-y-1 font-mono text-xs"
                                  >
                                    <div className="flex items-center justify-between text-[#ffd700] font-bold">
                                      <span>Question {qt.questionNumber || idx + 1}</span>
                                      <span className="text-emerald-400 font-sans text-[10px]">
                                        {qt.passedCount !== undefined && qt.totalTests !== undefined
                                          ? `${qt.passedCount}/${qt.totalTests} Tests`
                                          : "Solved"}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-300 font-sans truncate">
                                      {qt.questionTitle}
                                    </p>
                                    <div className="pt-1 text-[11px] text-amber-300 flex items-center justify-between">
                                      <span>Solve Duration:</span>
                                      <strong className="text-white">{qt.timeTakenFormatted}</strong>
                                    </div>
                                    <div className="text-[11px] text-slate-400 flex items-center justify-between">
                                      <span>Lines / Lang:</span>
                                      <span className="text-cyan-300 font-semibold">
                                        {qt.linesOfCode !== undefined ? `${qt.linesOfCode} LOC` : "—"}
                                        {" • "}
                                        <span className="text-blue-300">{qt.language || entry.language}</span>
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
