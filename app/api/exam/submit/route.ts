import { NextResponse } from "next/server";
import {
  getTeamAsync,
  saveTeamAsync,
  getActiveQuestionAsync,
  getAllQuestionsAsync,
  evaluateSubmission,
  getCodeDraft,
  saveCodeDraft,
  getMasterConfigAsync,
  saveSubmissionAsync,
  saveTestCaseRunAsync,
} from "@/lib/db-store";
import { validateSessionAsync } from "@/lib/session-lock";
import { generateSubmissionId } from "@/lib/utils";
import { Submission, Question } from "@/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      teamId,
      token,
      memberId,
      language,
      sourceCode,
      copyPasteCount,
      tabSwitchCount,
      isTimeout,
      questionId,
    } = body;

    if (!teamId || !token) {
      return NextResponse.json(
        { success: false, error: "Team ID and Session Token are required." },
        { status: 401 }
      );
    }

    const sessionCheck = await validateSessionAsync(teamId, token);
    if (!sessionCheck.allowed) {
      return NextResponse.json(
        { success: false, code: "ALREADY_LOGGED_IN", error: sessionCheck.message },
        { status: 409 }
      );
    }

    const team = await getTeamAsync(teamId);
    if (!team) {
      return NextResponse.json(
        { success: false, error: "Team record not found." },
        { status: 404 }
      );
    }

    const config = await getMasterConfigAsync();

    // Check if examination arena is locked
    if (!isTimeout && config.features?.examination === false) {
      return NextResponse.json(
        {
          success: false,
          error: "The examination arena is currently locked by event administrators.",
        },
        { status: 403 }
      );
    }

    // Check if final submission is locked
    if (!isTimeout && config.features?.finalSubmission === false) {
      return NextResponse.json(
        {
          success: false,
          error: "Final solution submissions are currently disabled by event administrators.",
        },
        { status: 403 }
      );
    }

    // Leader-only permission check (skip only if automatic timeout flush)
    const leader = team.members.find((m) => m.isLeader);
    if (!isTimeout && memberId && leader && leader.id !== memberId) {
      return NextResponse.json(
        {
          success: false,
          error: "Permission denied: Only the registered Team Leader can submit the final solution.",
        },
        { status: 403 }
      );
    }

    // Deadline check (skip if isTimeout=true because timeout itself is triggering the auto-save)
    const now = Date.now();
    if (!isTimeout && team.deadlineAt && now > team.deadlineAt + 45000) {
      return NextResponse.json(
        {
          success: false,
          error: "Examination duration has expired. Submissions are no longer accepted.",
        },
        { status: 403 }
      );
    }

    // Prevent duplicate submission if entire examination is completed
    if (team.examStatus === "completed") {
      return NextResponse.json(
        {
          success: false,
          error: "All event rounds and missions have already been submitted and concluded.",
        },
        { status: 409 }
      );
    }

    // Prevent duplicate submission for this specific question
    const targetQId = body.questionId || team.activeQuestionId;
    if (targetQId && team.completedQuestionIds?.includes(targetQId)) {
      return NextResponse.json(
        {
          success: false,
          error: "This question mission has already been submitted and finalized.",
        },
        { status: 409 }
      );
    }

    // Source code resolution
    const draft = getCodeDraft(teamId);
    const codeToSubmit = sourceCode || draft?.sourceCode || "";
    const langToSubmit = language || draft?.language || "cpp";

    if (!codeToSubmit || codeToSubmit.trim().length === 0) {
      if (isTimeout) {
        // Even if empty on timeout, mark status as timed_out
        team.examStatus = "timed_out";
        await saveTeamAsync(team);
        return NextResponse.json({
          success: true,
          submissionId: "TIMEOUT-EMPTY",
          participantHeading: "EXAMINATION TIME CONCLUDED",
          participantMessage: "Your allocated time has expired. No code was saved.",
          statusBadge: "review",
          submittedAt: now,
          isTimeout: true,
        });
      }
      return NextResponse.json(
        { success: false, error: "Cannot submit empty source code." },
        { status: 400 }
      );
    }

    // Permanently persist final submitted code into code drafts for this question
    saveCodeDraft({
      teamId: team.id,
      examId: "codathan-2k26",
      questionId: targetQId,
      language: langToSubmit,
      sourceCode: codeToSubmit,
      version: (draft?.version || 0) + 1,
      updatedAt: now,
      savedBySessionId: token,
    });

    const submissionId = generateSubmissionId();
    const submission: Submission = {
      id: submissionId,
      teamId: team.id,
      teamName: team.teamName,
      collegeName: team.collegeName,
      language: langToSubmit,
      sourceCode: codeToSubmit,
      submittedAt: now,
      submittedBy: leader ? leader.name : "Team Leader",
      status: "evaluating",
      copyPasteCount: typeof copyPasteCount === "number" ? copyPasteCount : undefined,
      tabSwitchCount: typeof tabSwitchCount === "number" ? tabSwitchCount : undefined,
    };

    // Resolve the exact question being submitted from all questions
    const allQuestions = await getAllQuestionsAsync();
    const resolvedQuestion =
      (targetQId ? allQuestions.find((q) => q.id === targetQId) : null) ||
      (team.activeQuestionId ? allQuestions.find((q) => q.id === team.activeQuestionId) : null) ||
      allQuestions[0];

    if (!resolvedQuestion) {
      return NextResponse.json(
        { success: false, error: "No question available in database for evaluation." },
        { status: 400 }
      );
    }

    submission.questionId = resolvedQuestion.id;
    submission.questionTitle = resolvedQuestion.title;

    // Execute hidden test-case evaluation on server strictly against this question
    const evaluated = await evaluateSubmission(submission, resolvedQuestion);

    const qId = resolvedQuestion.id;
    const questionIndex = allQuestions.findIndex((q) => q.id === qId);
    const questionNumber = questionIndex >= 0 ? questionIndex + 1 : undefined;

    // Calculate this question's start time from the previous question's finishing time
    // (or exam start time if this is the first completed question).
    const otherSolveTimes = team.questionSolveTimes
      ? Object.values(team.questionSolveTimes).filter((qt) => qt.questionId !== qId && (qt.endedAt || qt.submittedAt))
      : [];
    const lastOtherFinishedAt =
      otherSolveTimes.length > 0
        ? Math.max(...otherSolveTimes.map((qt) => qt.endedAt || qt.submittedAt))
        : 0;
    const rawStartAt = lastOtherFinishedAt > 0 ? lastOtherFinishedAt : (team.startedAt || (now - 60000));
    const qStartedAt = rawStartAt <= now ? rawStartAt : now - 1000;
    const isAutoSubmit = isTimeout === true || body.isAutoSubmit === true;
    const perQMin = Number(config.timerSettings?.perQuestionMinutes || 0);
    const perQEnabled = perQMin > 0 && config.timerSettings?.enablePerQuestionTimer !== false;

    const rawQDurationSec = Math.max(1, Math.floor((now - qStartedAt) / 1000));
    const qDurationSec =
      isAutoSubmit && perQEnabled ? Math.min(rawQDurationSec, perQMin * 60) : rawQDurationSec;
    const qMins = Math.floor(qDurationSec / 60);
    const qSecs = qDurationSec % 60;
    const qDurationFormatted = `${qMins}m ${qSecs.toString().padStart(2, "0")}s`;

    const allPassed = evaluated.allPassed === true;

    // Attach to evaluated submission record and persist with question info
    evaluated.questionId = qId;
    evaluated.questionTitle = resolvedQuestion.title;
    evaluated.startTime = qStartedAt;
    evaluated.endTime = now;
    evaluated.timeTakenMinutes = Math.max(1, Math.floor(qDurationSec / 60));
    evaluated.timeTakenFormatted = qDurationFormatted;
    evaluated.questionSolveTimeSeconds = qDurationSec;
    evaluated.questionSolveTimeFormatted = qDurationFormatted;

    // Record individual question solve timing on team record whenever the question is finished
    // (either all test cases passed, or auto-submitted on timer expiry)
    if (allPassed || isAutoSubmit) {
      if (!team.questionSolveTimes) {
        team.questionSolveTimes = {};
      }
      team.questionSolveTimes[qId] = {
        questionId: qId,
        questionTitle: resolvedQuestion.title,
        questionNumber,
        startedAt: qStartedAt,
        submittedAt: now,
        endedAt: now,
        timeTakenSeconds: qDurationSec,
        timeTakenFormatted: qDurationFormatted,
        passedCount: evaluated.passedCount || 0,
        totalTests: evaluated.totalHiddenTests || 0,
        score: evaluated.score || 0,
        linesOfCode: evaluated.linesOfCode || 0,
        language: langToSubmit.toUpperCase(),
      };
    }

    // 1. If manual submit: ONLY save to official submissions if all test cases passed
    // 2. If auto-submit (time expired): if ANY test case passed, record marks and official submission!
    const qualifiesForSubmission = allPassed || (isAutoSubmit && (evaluated.passedCount || 0) > 0);

    if (qualifiesForSubmission) {
      // Save to official submissions store (Menu 12 & Menu 14 Leaderboard)
      await saveSubmissionAsync(evaluated);
    } else {
      // Save exclusively to testcase runs (Menu 15: Test Case & Code Results)
      await saveTestCaseRunAsync(evaluated);
    }

    // Calculate overall finish time
    const totalDurationSec = Math.max(1, Math.floor((now - (team.startedAt || now)) / 1000));
    const totalMins = Math.floor(totalDurationSec / 60);
    const totalSecs = totalDurationSec % 60;
    team.totalFinishTimeSeconds = totalDurationSec;
    team.totalFinishTimeFormatted = `${totalMins}m ${totalSecs.toString().padStart(2, "0")}s`;

    if (allPassed || isAutoSubmit) {
      if (!team.completedQuestionIds) {
        team.completedQuestionIds = [];
      }
      if (qId && !team.completedQuestionIds.includes(qId)) {
        team.completedQuestionIds.push(qId);
      }
      // Clear active question lock so team moves to next question
      team.activeQuestionId = "";
      team.activeQuestionStartedAt = 0;
      team.activeQuestionDeadlineAt = 0;
    } else {
      // If manual submit and test cases did not all pass, KEEP team locked on this question so they can fix it
      team.activeQuestionId = qId;
    }

    // Check if all missions across all rounds are solved
    const allCompleted = allQuestions.length > 0 && allQuestions.every((q: Question) => team.completedQuestionIds?.includes(q.id));

    // Update team status
    if (isTimeout && allCompleted) {
      team.examStatus = "completed";
      team.finishedAt = now;
    } else {
      team.examStatus = allCompleted ? "completed" : "in_progress";
      if (allCompleted) {
        team.finishedAt = now;
      }
    }
    await saveTeamAsync(team);

    // Participant-facing message logic (hide all marks and testcase counts)
    let participantHeading = isAutoSubmit
      ? "QUESTION TIME EXPIRED - AUTO-SUBMITTED"
      : allPassed
      ? "ALL TEST CASES PASSED!"
      : "TESTCASES NOT MATCH";
    let participantMessage = isAutoSubmit
      ? "Question time expired. Solution auto-saved. Moving to next question."
      : allPassed
      ? "Congratulations! Your solution has successfully passed all test cases. You may now move to the next question."
      : "Testcases not match! Check your logic and code. All testcases must pass for manual submission, or wait for question time to expire.";
    let statusBadge: "success" | "pending" | "review" | "failed" = isAutoSubmit
      ? (evaluated.passedCount && evaluated.passedCount > 0 ? "success" : "failed")
      : allPassed
      ? "success"
      : "failed";

    return NextResponse.json({
      success: true,
      allPassed,
      canMoveToNext: allPassed || isAutoSubmit,
      passedCount: evaluated.passedCount || 0,
      totalHiddenTests: evaluated.totalHiddenTests || 0,
      score: evaluated.score || 0,
      submissionId,
      participantHeading,
      participantMessage,
      statusBadge,
      submittedAt: now,
      isTimeout: isAutoSubmit,
      isAutoSubmit,
      questionId: qId,
      questionSolveTimeSeconds: qDurationSec,
      questionSolveTimeFormatted: qDurationFormatted,
      totalFinishTimeSeconds: totalDurationSec,
      totalFinishTimeFormatted: team.totalFinishTimeFormatted,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to process final submission." },
      { status: 500 }
    );
  }
}
