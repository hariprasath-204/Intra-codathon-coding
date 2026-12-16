import { NextResponse } from "next/server";
import {
  appStore,
  getAllSubmissionsAsync,
  getAllTestCaseRunsAsync,
  getTeamCopyPasteCount,
  getTeamTabSwitchCount,
  getAllQuestionsAsync,
  getAllTeamsAsync,
  getMasterConfigAsync,
} from "@/lib/db-store";
import { calculateLeaderboard } from "@/lib/leaderboard";
import { getAllActiveSessionsAsync } from "@/lib/session-lock";
import { Submission } from "@/types";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const teamId = searchParams.get("teamId");
    const type = searchParams.get("type"); // "testcases" or undefined

    // Dynamically retrieve all questions from Firebase Firestore
    const allQuestions = await getAllQuestionsAsync();
    const publishedQuestions = allQuestions.filter((q) => q.published !== false);
    const activeQuestions = publishedQuestions.length > 0 ? publishedQuestions : allQuestions;

    // Build question map and calculate total test cases dynamically across active event questions in Firebase
    const questionTestsMap = new Map<string, { title: string; hiddenCount: number }>();
    let totalEventTestCases = 0;

    for (const q of activeQuestions) {
      const hiddenCount = Array.isArray(q.hiddenTestCases) ? q.hiddenTestCases.length : 0;
      questionTestsMap.set(q.id, {
        title: q.title,
        hiddenCount,
      });
      totalEventTestCases += hiddenCount;
    }

    // Dynamic total test cases across questions (fallback to questions count * 3 only if zero test cases defined)
    if (totalEventTestCases === 0) {
      totalEventTestCases = Math.max(1, activeQuestions.length * 3);
    }

    // 1. If fetching for Test Case & Code Results menu (Menu 15), return all testcase runs
    if (type === "testcases") {
      const allRuns = await getAllTestCaseRunsAsync();
      for (const run of allRuns) {
        if (!run.totalHiddenTests || run.totalHiddenTests === 0) {
          const qInfo = questionTestsMap.get(run.questionId || "");
          if (qInfo && qInfo.hiddenCount > 0) {
            run.totalHiddenTests = qInfo.hiddenCount;
          }
        }
      }
      if (teamId) {
        const teamRuns = allRuns.filter((s) => s.teamId === teamId);
        return NextResponse.json({
          success: true,
          submission: teamRuns[0] || null,
          submissions: teamRuns,
          totalEventTestCases,
        });
      }
      return NextResponse.json({
        success: true,
        submission: allRuns[0] || null,
        submissions: allRuns,
        totalEventTestCases,
      });
    }

    // 2. Default: ONLY return official submissions where all test cases passed (Menu 12 & Menu 13)
    const [submissions, testCaseRuns, , config, activeSessions] = await Promise.all([
      getAllSubmissionsAsync(false),
      getAllTestCaseRunsAsync(),
      getAllTeamsAsync(),
      getMasterConfigAsync(),
      getAllActiveSessionsAsync(),
    ]);

    const now = Date.now();
    const examStartAtMs = config.event?.examStartAt ? new Date(config.event.examStartAt).getTime() : 0;
    const durationMinutes = Number(
      config.timerSettings?.totalEventMinutes ||
      config.event?.durationMinutes ||
      config.examination?.durationMinutes ||
      0
    );
    let examEndTimestamp = 0;
    if (config.event?.examEndAt) {
      examEndTimestamp = new Date(config.event.examEndAt).getTime();
    } else if (config.event?.eventStartAt && durationMinutes > 0) {
      examEndTimestamp = new Date(config.event.eventStartAt).getTime() + durationMinutes * 60 * 1000;
    }
    const isEventEnded =
      config.event?.status === "ended" || (examEndTimestamp > 0 && now >= examEndTimestamp);
    const activeSessionTeamIds = new Set(activeSessions.map((s) => s.teamId));
    const perQMin = Number(config.timerSettings?.perQuestionMinutes || 0);
    const maxQuestionSeconds =
      perQMin > 0 && config.timerSettings?.enablePerQuestionTimer !== false ? perQMin * 60 : 0;

    // Populate totalHiddenTests dynamically from Firebase for any submissions
    for (const sub of submissions) {
      if (!sub.totalHiddenTests || sub.totalHiddenTests === 0) {
        const qInfo = questionTestsMap.get(sub.questionId || "");
        if (qInfo && qInfo.hiddenCount > 0) {
          sub.totalHiddenTests = qInfo.hiddenCount;
        }
      }
    }

    // Recalculate accurate per-question taken time from chronological finishing times (submittedAt) per team
    // Include latest testcase_run for any question not in official submissions (e.g., 0/3 timer expiry)
    const subsByTeam = new Map<string, Submission[]>();
    for (const sub of submissions) {
      const list = subsByTeam.get(sub.teamId) || [];
      list.push(sub);
      subsByTeam.set(sub.teamId, list);
    }
    const runsByTeam = new Map<string, Submission[]>();
    for (const run of testCaseRuns) {
      const list = runsByTeam.get(run.teamId) || [];
      list.push(run);
      runsByTeam.set(run.teamId, list);
    }

    for (const [tId, tSubs] of subsByTeam.entries()) {
      const officialQIds = new Set(tSubs.map((s) => s.questionId || s.id));
      const extraRunsMap = new Map<string, Submission>();
      for (const run of runsByTeam.get(tId) || []) {
        const qKey = run.questionId || run.id;
        if (officialQIds.has(qKey)) continue;
        const prev = extraRunsMap.get(qKey);
        if (!prev || run.submittedAt > prev.submittedAt) {
          extraRunsMap.set(qKey, run);
        }
      }

      const combinedTimeline = [...tSubs, ...Array.from(extraRunsMap.values())].sort(
        (a, b) => a.submittedAt - b.submittedAt
      );
      const team = appStore.teams.get(tId);
      const firstSubTime = combinedTimeline[0]?.submittedAt || now;
      const rawStart = team?.startedAt || examStartAtMs || firstSubTime - 1000 * 60 * 45;
      let prevFinishedAt = rawStart <= firstSubTime ? rawStart : firstSubTime - 1000;

      for (const s of combinedTimeline) {
        const qStart = prevFinishedAt <= s.submittedAt ? prevFinishedAt : s.submittedAt - 1000;
        const rawQSec = Math.max(1, Math.floor((s.submittedAt - qStart) / 1000));
        const qSec = maxQuestionSeconds > 0 ? Math.min(rawQSec, maxQuestionSeconds) : rawQSec;
        const qMins = Math.floor(qSec / 60);
        const qSecs = qSec % 60;
        const qFormatted = `${qMins}m ${qSecs.toString().padStart(2, "0")}s`;

        if (officialQIds.has(s.questionId || s.id)) {
          s.startTime = qStart;
          s.endTime = s.submittedAt;
          s.questionSolveTimeSeconds = qSec;
          s.questionSolveTimeFormatted = qFormatted;
          s.timeTakenMinutes = Math.max(1, Math.floor(qSec / 60));
          s.timeTakenFormatted = qFormatted;
        }

        prevFinishedAt = s.submittedAt;
      }
    }

    if (teamId) {
      const teamSubmissions = submissions.filter((s) => s.teamId === teamId);
      return NextResponse.json({
        success: true,
        submission: teamSubmissions[0] || null,
        submissions: teamSubmissions,
        totalEventTestCases,
      });
    }

    const { leaderboard, totalEventTestCases: computedTotalTests } = calculateLeaderboard({
      submissions,
      testCaseRuns,
      activeQuestions,
      getTeam: (id) => appStore.teams.get(id),
      getCopyPasteCount: getTeamCopyPasteCount,
      getTabSwitchCount: getTeamTabSwitchCount,
      activeSessionTeamIds,
      isEventEnded,
      examStartAtMs,
      maxQuestionSeconds,
    });

    return NextResponse.json({
      success: true,
      submissions,
      leaderboard,
      totalEventTestCases: computedTotalTests,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to load submissions." },
      { status: 500 }
    );
  }
}
