import {
  LeaderboardEntry,
  Question,
  QuestionTiming,
  Submission,
  Team,
} from "@/types";

export interface CalculateLeaderboardInput {
  submissions: Submission[];
  activeQuestions: Question[];
  getTeam: (teamId: string) => Team | undefined;
  getCopyPasteCount: (teamId: string) => number;
  getTabSwitchCount: (teamId: string) => number;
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
  activeQuestions,
  getTeam,
  getCopyPasteCount,
  getTabSwitchCount,
}: CalculateLeaderboardInput): CalculateLeaderboardResult {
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

  if (totalEventTestCases === 0) {
    totalEventTestCases = Math.max(1, activeQuestions.length * 3);
  }

  // Group submissions by team
  const teamSubmissionsMap = new Map<string, Submission[]>();
  for (const sub of submissions) {
    const list = teamSubmissionsMap.get(sub.teamId) || [];
    list.push(sub);
    teamSubmissionsMap.set(sub.teamId, list);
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

    const solvedList = Array.from(uniqueSolvedQuestions.values());
    const totalQuestionsCount = activeQuestions.length;

    let totalPassed = 0;
    let totalLOC = 0;

    const questionTimings: QuestionTiming[] = [];
    if (team?.questionSolveTimes && Object.keys(team.questionSolveTimes).length > 0) {
      Object.values(team.questionSolveTimes).forEach((qt) => {
        const matchedSub = uniqueSolvedQuestions.get(qt.questionId);
        const loc =
          qt.linesOfCode !== undefined
            ? qt.linesOfCode
            : matchedSub?.linesOfCode ||
              (matchedSub?.sourceCode ? matchedSub.sourceCode.split("\n").length : 0);
        const lang =
          qt.language || (matchedSub?.language ? matchedSub.language.toUpperCase() : language);
        questionTimings.push({
          ...qt,
          linesOfCode: loc,
          language: lang,
        });
        totalPassed += typeof qt.passedCount === "number" ? qt.passedCount : qt.totalTests || 3;
      });
    } else {
      solvedList.forEach((s) => {
        const qInfo = questionTestsMap.get(s.questionId || s.id);
        const qTotal = qInfo?.hiddenCount || s.totalHiddenTests || 3;
        const pCount = typeof s.passedCount === "number" ? s.passedCount : qTotal;
        totalPassed += pCount;
        questionTimings.push({
          questionId: s.questionId || s.id,
          questionTitle: s.questionTitle || qInfo?.title || "Mission Challenge",
          startedAt: s.startTime || s.submittedAt - 60000,
          submittedAt: s.submittedAt,
          timeTakenSeconds: s.questionSolveTimeSeconds || (s.timeTakenMinutes || 1) * 60,
          timeTakenFormatted: s.questionSolveTimeFormatted || s.timeTakenFormatted || "1m",
          passedCount: pCount,
          totalTests: s.totalHiddenTests || qTotal,
          score: s.score || 100,
          linesOfCode: s.linesOfCode || (s.sourceCode ? s.sourceCode.split("\n").length : 0),
          language: (s.language || language).toUpperCase(),
        });
      });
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

    // Timing calculations
    const firstSubTime = subs.length > 0 ? Math.min(...subs.map((s) => s.submittedAt)) : Date.now();
    const lastSubTime = subs.length > 0 ? Math.max(...subs.map((s) => s.submittedAt)) : Date.now();
    const startTime = team?.startedAt || firstSubTime - 1000 * 60 * 45;
    const endTime = team?.finishedAt || lastSubTime;

    const rawElapsedSec = Math.max(1, Math.floor((endTime - startTime) / 1000));
    const totalFinishTimeSeconds = team?.totalFinishTimeSeconds || rawElapsedSec;

    const fMins = Math.floor(totalFinishTimeSeconds / 60);
    const fSecs = totalFinishTimeSeconds % 60;
    const totalFinishTimeFormatted =
      team?.totalFinishTimeFormatted || `${fMins}m ${fSecs.toString().padStart(2, "0")}s`;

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
