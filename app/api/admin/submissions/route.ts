import { NextResponse } from "next/server";
import {
  appStore,
  getAllSubmissionsAsync,
  getAllTestCaseRunsAsync,
  getTeamCopyPasteCount,
  getTeamTabSwitchCount,
  getAllQuestionsAsync,
} from "@/lib/db-store";
import { calculateLeaderboard } from "@/lib/leaderboard";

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
    const submissions = await getAllSubmissionsAsync(false);

    // Populate totalHiddenTests dynamically from Firebase for any submissions
    for (const sub of submissions) {
      if (!sub.totalHiddenTests || sub.totalHiddenTests === 0) {
        const qInfo = questionTestsMap.get(sub.questionId || "");
        if (qInfo && qInfo.hiddenCount > 0) {
          sub.totalHiddenTests = qInfo.hiddenCount;
        }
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
      activeQuestions,
      getTeam: (id) => appStore.teams.get(id),
      getCopyPasteCount: getTeamCopyPasteCount,
      getTabSwitchCount: getTeamTabSwitchCount,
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
