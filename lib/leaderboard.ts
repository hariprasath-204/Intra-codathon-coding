import {
  LeaderboardEntry,
  Question,
  QuestionTiming,
  Submission,
  Team,
} from "@/types";

export interface CalculateLeaderboardInput {
  submissions: Submission[];
  testCaseRuns?: Submission[];
  activeQuestions: Question[];
  getTeam: (teamId: string) => Team | undefined;
  getCopyPasteCount: (teamId: string) => number;
  getTabSwitchCount: (teamId: string) => number;
  activeSessionTeamIds?: Set<string>;
  isEventEnded?: boolean;
  examStartAtMs?: number;
  maxQuestionSeconds?: number;
}

export interface CalculateLeaderboardResult {
  leaderboard: LeaderboardEntry[];
  totalEventTestCases: number;
}

/**
 * Computes the official tournament leaderboard from evaluated submissions.
 * Final points are scaled out of 10 based on hidden test cases passed:
 *   finalPoints = Number(((totalPassed / totalTests) * 10).toFixed(2))
 *
 * Deterministic ranking order (no disqualification):
 *   1. 100% Solved Priority
 *   2. Final Points (/ 10) & Total Tests Passed
 *   3. Faster Effective Finish Time (elapsed + 180s per tab switch beyond 2)
 *   4. Fewer Fair-Play Violations (copyPasteCount + tabSwitchCount)
 *   5. Fewer Lines of Code (LOC)
 */
export function calculateLeaderboard({
  submissions,
  testCaseRuns = [],
  activeQuestions,
  getTeam,
  getCopyPasteCount,
  getTabSwitchCount,
  activeSessionTeamIds,
  isEventEnded = false,
  examStartAtMs = 0,
  maxQuestionSeconds = 0,
}: CalculateLeaderboardInput): CalculateLeaderboardResult {
  const questionTestsMap = new Map<string, { title: string; hiddenCount: number; questionNumber: number }>();
  let totalEventTestCases = 0;

  activeQuestions.forEach((q, idx) => {
    const hiddenCount = Array.isArray(q.hiddenTestCases) ? q.hiddenTestCases.length : 0;
    questionTestsMap.set(q.id, {
      title: q.title,
      hiddenCount,
      questionNumber: idx + 1,
    });
    totalEventTestCases += hiddenCount;
  });

  if (totalEventTestCases === 0) {
    totalEventTestCases = Math.max(1, activeQuestions.length * 3);
  }

  // Group submissions and testcase runs by team
  const teamSubmissionsMap = new Map<string, Submission[]>();
  for (const sub of submissions) {
    const list = teamSubmissionsMap.get(sub.teamId) || [];
    list.push(sub);
    teamSubmissionsMap.set(sub.teamId, list);
  }

  const teamTestCaseRunsMap = new Map<string, Submission[]>();
  for (const run of testCaseRuns) {
    const list = teamTestCaseRunsMap.get(run.teamId) || [];
    list.push(run);
    teamTestCaseRunsMap.set(run.teamId, list);
  }

  // Only include teams with at least one evaluated submission
  const allTeamIds = new Set<string>(Array.from(teamSubmissionsMap.keys()));
  const leaderboardRaw: (LeaderboardEntry & { effectiveTimeSeconds: number })[] = [];

  for (const tId of allTeamIds) {
    const team = getTeam(tId);
    const subs = teamSubmissionsMap.get(tId) || [];
    if (subs.length === 0) continue;

    const teamName = team?.teamName || subs[0]?.teamName || `Team ${tId}`;
    const collegeName = team?.collegeName || subs[0]?.collegeName || "Collegiate Arena";
    const language = subs[0]?.language?.toUpperCase() || "CPP";

    // Count each unique questionId once (keep best/latest submission)
    const uniqueSolvedQuestions = new Map<string, Submission>();
    for (const s of subs) {
      if (!s.allPassed && (s.passedCount || 0) === 0) continue;
      const qKey = s.questionId || s.id;
      const existing = uniqueSolvedQuestions.get(qKey);
      if (
        !existing ||
        (s.passedCount || 0) > (existing.passedCount || 0) ||
        s.submittedAt > existing.submittedAt
      ) {
        uniqueSolvedQuestions.set(qKey, s);
      }
    }

    const solvedList = Array.from(uniqueSolvedQuestions.values()).sort(
      (a, b) => a.submittedAt - b.submittedAt
    );
    const totalQuestionsCount = activeQuestions.length;

    let totalPassed = 0;
    let totalLOC = 0;

    // Timing calculations
    const firstSubTime = subs.length > 0 ? Math.min(...subs.map((s) => s.submittedAt)) : Date.now();
    const lastSubTime = subs.length > 0 ? Math.max(...subs.map((s) => s.submittedAt)) : Date.now();
    const rawStartTime = team?.startedAt || examStartAtMs || firstSubTime - 1000 * 60 * 45;
    const startTime = rawStartTime <= firstSubTime ? rawStartTime : firstSubTime - 1000;
    const endTime = team?.finishedAt || lastSubTime;

    // Build complete chronological finishing timeline across BOTH solved submissions and failed/expired testcase runs
    const teamRuns = teamTestCaseRunsMap.get(tId) || [];
    const timelineByQuestion = new Map<string, { sub: Submission; isSolved: boolean }>();

    for (const [qKey, s] of uniqueSolvedQuestions.entries()) {
      timelineByQuestion.set(qKey, { sub: s, isSolved: true });
    }
    for (const run of teamRuns) {
      const qKey = run.questionId || run.id;
      if (timelineByQuestion.has(qKey)) continue;
      const existing = timelineByQuestion.get(qKey);
      if (!existing || run.submittedAt > existing.sub.submittedAt) {
        timelineByQuestion.set(qKey, { sub: run, isSolved: false });
      }
    }

    const timelineList = Array.from(timelineByQuestion.values()).sort(
      (a, b) => a.sub.submittedAt - b.sub.submittedAt
    );

    // Calculate each question's time taken using the difference between consecutive finishing times
    const solvedTimingMap = new Map<string, QuestionTiming>();
    let prevFinishedAt = startTime;

    timelineList.forEach(({ sub: s, isSolved }) => {
      const qKey = s.questionId || s.id;
      const qInfo = questionTestsMap.get(qKey);
      const qTotal = qInfo?.hiddenCount || s.totalHiddenTests || 3;
      const pCount = isSolved ? (typeof s.passedCount === "number" ? s.passedCount : qTotal) : 0;
      if (isSolved) {
        totalPassed += pCount;
      }

      const qFinishedAt = s.submittedAt;
      const qStartedAt = prevFinishedAt <= qFinishedAt ? prevFinishedAt : qFinishedAt - 1000;
      const rawQDurationSec = Math.max(1, Math.floor((qFinishedAt - qStartedAt) / 1000));
      const qDurationSec =
        maxQuestionSeconds > 0 ? Math.min(rawQDurationSec, maxQuestionSeconds) : rawQDurationSec;
      const qMins = Math.floor(qDurationSec / 60);
      const qSecs = qDurationSec % 60;
      const qFormatted = `${qMins}m ${qSecs.toString().padStart(2, "0")}s`;
      prevFinishedAt = qFinishedAt;

      const storedQt = team?.questionSolveTimes?.[qKey];
      solvedTimingMap.set(qKey, {
        questionId: qKey,
        questionTitle: s.questionTitle || qInfo?.title || storedQt?.questionTitle || "Mission Challenge",
        questionNumber: qInfo?.questionNumber,
        startedAt: qStartedAt,
        submittedAt: qFinishedAt,
        endedAt: qFinishedAt,
        timeTakenSeconds: qDurationSec,
        timeTakenFormatted: qFormatted,
        passedCount: pCount,
        totalTests: s.totalHiddenTests || qTotal,
        score: isSolved ? (s.score || 100) : 0,
        linesOfCode: s.linesOfCode || (s.sourceCode ? s.sourceCode.split("\n").length : 0),
        language: (s.language || language).toUpperCase(),
      });
    });

    // Include ALL admin-added activeQuestions in order (Q1..Qn), showing "—" for uncompleted questions
    const questionTimings: QuestionTiming[] = activeQuestions.map((q, idx) => {
      const solved = solvedTimingMap.get(q.id);
      if (solved) {
        return {
          ...solved,
          questionNumber: idx + 1,
        };
      }
      const qTotal = Array.isArray(q.hiddenTestCases) ? q.hiddenTestCases.length : 0;
      return {
        questionId: q.id,
        questionTitle: q.title,
        questionNumber: idx + 1,
        startedAt: 0,
        submittedAt: 0,
        endedAt: 0,
        timeTakenSeconds: 0,
        timeTakenFormatted: "—",
        passedCount: 0,
        totalTests: qTotal,
        score: 0,
      };
    });

    // Include any legacy solved questions not in activeQuestions at the end
    for (const [qKey, qt] of solvedTimingMap.entries()) {
      if (!questionTestsMap.has(qKey)) {
        questionTimings.push(qt);
      }
    }

    for (const sq of solvedList) {
      totalLOC += sq.linesOfCode || (sq.sourceCode ? sq.sourceCode.split("\n").length : 0);
    }

    if (totalPassed > totalEventTestCases) {
      totalPassed = totalEventTestCases;
    }

    const totalTests = totalEventTestCases;
    const isAllSolved =
      solvedList.length >= totalQuestionsCount && totalPassed >= totalEventTestCases;

    // Final Points out of 10
    const finalPointsOutOf10 = Number(((totalPassed / (totalTests || 1)) * 10).toFixed(2));

    const sumQuestionSeconds = questionTimings.reduce(
      (acc, qt) => acc + (qt.timeTakenSeconds || 0),
      0
    );
    const totalFinishTimeSeconds =
      sumQuestionSeconds > 0
        ? sumQuestionSeconds
        : Math.max(1, Math.floor((endTime - startTime) / 1000));
    const fMins = Math.floor(totalFinishTimeSeconds / 60);
    const fSecs = totalFinishTimeSeconds % 60;
    const totalFinishTimeFormatted = `${fMins}m ${fSecs.toString().padStart(2, "0")}s`;

    // Live editor status:
    // - "ended" if the event has ended
    // - "active" if user is currently in the editor (in_progress + active session)
    // - "inactive" if user cannot enter / is not in the editor
    let liveStatus: "active" | "inactive" | "ended" = "inactive";
    if (isEventEnded) {
      liveStatus = "ended";
    } else if (
      activeSessionTeamIds
        ? activeSessionTeamIds.has(tId) && team?.examStatus === "in_progress"
        : team?.examStatus === "in_progress"
    ) {
      liveStatus = "active";
    }

    // Proctoring metrics
    const cpCount =
      subs[0]?.copyPasteCount !== undefined
        ? subs[0].copyPasteCount
        : getCopyPasteCount(tId);
    const tsCount =
      subs[0]?.tabSwitchCount !== undefined
        ? subs[0].tabSwitchCount
        : getTabSwitchCount(tId);

    // First 2 tab switches free; +3 mins (180s) per excess switch; no disqualification
    const excessTabSwitches = Math.max(0, tsCount - 2);
    const tabPenaltySeconds = excessTabSwitches * 180;
    const effectiveTimeSeconds = totalFinishTimeSeconds + tabPenaltySeconds;

    leaderboardRaw.push({
      rank: 0,
      teamId: tId,
      teamName,
      collegeName,
      solved: isAllSolved,
      score: finalPointsOutOf10,
      testCasesPassed: totalPassed,
      totalTestCases: totalTests,
      linesOfCode: totalLOC,
      startTime,
      endTime,
      timeTakenMinutes: Math.max(1, Math.floor(effectiveTimeSeconds / 60)),
      timeTakenFormatted: totalFinishTimeFormatted,
      totalFinishTimeSeconds,
      totalFinishTimeFormatted,
      questionTimings,
      copyPasteCount: cpCount,
      tabSwitchCount: tsCount,
      submittedAt: lastSubTime,
      language,
      isDisqualified: false,
      liveStatus,
      effectiveTimeSeconds,
    });
  }

  // Multi-Tier Deterministic Sorting Hierarchy
  leaderboardRaw.sort((a, b) => {
    // Tier 1: 100% Solved priority
    if (a.solved !== b.solved) {
      return a.solved ? -1 : 1;
    }
    // Tier 2: Higher Final Points (/ 10)
    if (a.score !== b.score) {
      return b.score - a.score;
    }
    // Tier 3: More hidden test cases passed
    if (a.testCasesPassed !== b.testCasesPassed) {
      return b.testCasesPassed - a.testCasesPassed;
    }
    // Tier 4: Faster effective finish time
    if (a.effectiveTimeSeconds !== b.effectiveTimeSeconds) {
      return a.effectiveTimeSeconds - b.effectiveTimeSeconds;
    }
    // Tier 5: Fewer fair-play violations
    const violationsA = a.copyPasteCount + a.tabSwitchCount;
    const violationsB = b.copyPasteCount + b.tabSwitchCount;
    if (violationsA !== violationsB) {
      return violationsA - violationsB;
    }
    // Tier 6: Fewer lines of code
    return a.linesOfCode - b.linesOfCode;
  });

  const leaderboard: LeaderboardEntry[] = leaderboardRaw.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  return { leaderboard, totalEventTestCases };
}
