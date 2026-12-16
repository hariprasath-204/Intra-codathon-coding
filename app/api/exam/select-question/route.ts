import { NextResponse } from "next/server";
import {
  getTeamAsync,
  saveTeamAsync,
  getAllQuestionsAsync,
  getMasterConfigAsync,
} from "@/lib/db-store";
import { validateSessionAsync } from "@/lib/session-lock";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { teamId, token, questionId } = body;

    if (!teamId || !token || !questionId) {
      return NextResponse.json(
        { success: false, error: "Team ID, Token, and Question ID are required." },
        { status: 400 }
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
    const timerSettings = config.timerSettings || {
      perQuestionMinutes: 30,
      strictQuestionLocking: true,
    };

    const now = Date.now();
    const allQuestions = await getAllQuestionsAsync();
    const currentActiveQ = allQuestions.find((q) => q.id === team.activeQuestionId);
    const targetQ = allQuestions.find((q) => q.id === questionId);

    // 1. If previously active question is completed, from an earlier round, or invalid: CLEAR LOCK
    const isCompleted = team.completedQuestionIds?.includes(team.activeQuestionId || "");
    const isCrossRound = currentActiveQ && targetQ && currentActiveQ.roundId !== targetQ.roundId;
    const isInvalid = team.activeQuestionId && !currentActiveQ;

    if (team.activeQuestionId && (isCompleted || isCrossRound || isInvalid)) {
      team.activeQuestionId = "";
      team.activeQuestionDeadlineAt = 0;
      team.activeQuestionStartedAt = 0;
    }

    // 2. Strict Question Lock: Only block if participant is actively working on another uncompleted question in the same round
    if (
      timerSettings.strictQuestionLocking &&
      team.activeQuestionId &&
      team.activeQuestionId !== "" &&
      team.activeQuestionId !== questionId &&
      !team.completedQuestionIds?.includes(team.activeQuestionId)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Strict Question Lock Active: You cannot change questions until the currently selected question is finished and submitted.",
          activeQuestionId: team.activeQuestionId,
        },
        { status: 403 }
      );
    }

    // Set or preserve active question and enforce server-authoritative per-question deadline
    const isNewQuestion = team.activeQuestionId !== questionId;
    team.activeQuestionId = questionId;

    const perQMin = Number((timerSettings as any).perQuestionMinutes || 0);
    const perQEnabled = perQMin > 0 && (timerSettings as any).enablePerQuestionTimer !== false;

    if (isNewQuestion || !team.activeQuestionStartedAt || (perQEnabled && !team.activeQuestionDeadlineAt)) {
      if (isNewQuestion || !team.activeQuestionStartedAt) {
        team.activeQuestionStartedAt = now;
      }
      if (perQEnabled) {
        const qDeadline = team.activeQuestionStartedAt + perQMin * 60 * 1000;
        team.activeQuestionDeadlineAt = team.deadlineAt ? Math.min(team.deadlineAt, qDeadline) : qDeadline;
      } else {
        team.activeQuestionDeadlineAt = team.deadlineAt || 0;
      }
    }

    await saveTeamAsync(team);

    return NextResponse.json({
      success: true,
      message: "Question locked into active terminal.",
      activeQuestionId: team.activeQuestionId,
      activeQuestionStartedAt: team.activeQuestionStartedAt,
      activeQuestionDeadlineAt: team.activeQuestionDeadlineAt,
      serverNow: now,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to select question." },
      { status: 500 }
    );
  }
}
