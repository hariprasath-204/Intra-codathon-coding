import { NextResponse } from "next/server";
import {
  getTeamAsync,
  saveTeamAsync,
  getPublishedQuestionsAsync,
  getAllRoundsAsync,
  getQuestionForParticipant,
  getCodeDraft,
  getCodeDraftAsync,
  getMasterConfigAsync,
  appStore,
} from "@/lib/db-store";
import { validateSessionAsync } from "@/lib/session-lock";
import { generateTrackingId } from "@/lib/utils";
import { siteConfig } from "@/config/site";

export async function POST(req: Request) {
  try {
    const config = await getMasterConfigAsync();

    // 1. Check feature toggle
    if (!config.features.examination) {
      return NextResponse.json(
        { success: false, error: "The examination hall is currently closed by event administration." },
        { status: 403 }
      );
    }

    // 2. Check Event Lifecycle Status Gating
    const eventStatus = config.event.status;
    if (eventStatus === "ended") {
      return NextResponse.json(
        {
          success: false,
          code: "EVENT_ENDED",
          error: "The competition has officially concluded by event administration.",
        },
        { status: 403 }
      );
    }

    if (eventStatus !== "live" && eventStatus !== "paused") {
      return NextResponse.json(
        {
          success: false,
          code: "EVENT_NOT_STARTED",
          error: "The competition has not started yet. Please wait for the event administrator to start.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { teamId, token } = body;

    if (!teamId || !token) {
      return NextResponse.json(
        { success: false, error: "Authentication credentials required." },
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
        { success: false, error: "Team not found." },
        { status: 404 }
      );
    }

    const now = Date.now();
    const durationMinutes = Number(
      config.timerSettings?.totalEventMinutes ||
      config.event?.durationMinutes ||
      config.examination?.durationMinutes ||
      0
    );
    const DURATION_MS = durationMinutes * 60 * 1000;

    // Synchronized Global Event Timer Calculation
    let deadlineAt = 0;
    if (config.event.examEndAt) {
      deadlineAt = new Date(config.event.examEndAt).getTime();
    } else if (config.event.eventStartAt) {
      deadlineAt = new Date(config.event.eventStartAt).getTime() + DURATION_MS;
    } else {
      deadlineAt = now + DURATION_MS;
    }

    const remainingMs = Math.max(0, deadlineAt - now);
    const isExpired = remainingMs <= 0;

    if (isExpired) {
      if (team.examStatus !== "completed" && team.examStatus !== "submitted") {
        team.examStatus = "timed_out";
        team.deadlineAt = deadlineAt;
        await saveTeamAsync(team);
      }

      return NextResponse.json(
        {
          success: false,
          code: "EVENT_TIMEOUT",
          error: "The examination time has concluded.",
          remainingMs: 0,
        },
        { status: 403 }
      );
    }

    // Update team examination record with synchronized timer
    if (team.examStatus !== "completed" && team.examStatus !== "submitted") {
      team.startedAt = config.event.examStartAt ? new Date(config.event.examStartAt).getTime() : (team.startedAt || now);
      team.deadlineAt = deadlineAt;
      team.examStatus = "in_progress";
      await saveTeamAsync(team);
    }

    const publishedQuestions = await getPublishedQuestionsAsync();
    const safeQuestions = publishedQuestions.map(getQuestionForParticipant);
    const allRounds = await getAllRoundsAsync();
    const completedIds = team.completedQuestionIds || [];
    const activeQuestion = team.activeQuestionId
      ? safeQuestions.find((q) => q.id === team.activeQuestionId) ||
        safeQuestions.find((q) => !completedIds.includes(q.id)) ||
        safeQuestions[0]
      : safeQuestions.find((q) => !completedIds.includes(q.id)) || safeQuestions[0];

    const timerSettings = config.timerSettings || {
      totalEventMinutes: durationMinutes,
      perQuestionMinutes: 0,
      enablePerQuestionTimer: true,
      strictRoundLocking: true,
      strictQuestionLocking: true,
      autoSubmitOnQuestionExpiry: true,
    };
    const perQMin = Number(timerSettings.perQuestionMinutes || 0);
    const perQEnabled = perQMin > 0 && timerSettings.enablePerQuestionTimer !== false;

    if (
      activeQuestion &&
      team.examStatus !== "completed" &&
      team.examStatus !== "submitted" &&
      (!team.activeQuestionId || !team.activeQuestionStartedAt || (perQEnabled && !team.activeQuestionDeadlineAt))
    ) {
      team.activeQuestionId = activeQuestion.id;
      if (!team.activeQuestionStartedAt) {
        team.activeQuestionStartedAt = now;
      }
      if (perQEnabled && !team.activeQuestionDeadlineAt) {
        const qDeadline = team.activeQuestionStartedAt + perQMin * 60 * 1000;
        team.activeQuestionDeadlineAt = deadlineAt > 0 ? Math.min(deadlineAt, qDeadline) : qDeadline;
      }
      await saveTeamAsync(team);
    }
    const cppDraft = await getCodeDraftAsync(teamId, team.activeQuestionId || undefined, "cpp");
    const javaDraft = await getCodeDraftAsync(teamId, team.activeQuestionId || undefined, "java");
    const genericDraft = await getCodeDraftAsync(teamId, team.activeQuestionId || undefined);

    let activeDraft = genericDraft;
    if (cppDraft && javaDraft) {
      activeDraft = (javaDraft.updatedAt || 0) > (cppDraft.updatedAt || 0) ? javaDraft : cppDraft;
    } else if (cppDraft) {
      activeDraft = cppDraft;
    } else if (javaDraft) {
      activeDraft = javaDraft;
    }

    // Dynamic tracking ID based on admin watermark settings
    const leader = team.members.find((m) => m.isLeader) || team.members[0];
    const trackingId = generateTrackingId(team.id, leader?.registerNumber || "CANDIDATE", token);

    return NextResponse.json({
      success: true,
      team,
      exam: {
        teamId: team.id,
        teamName: team.teamName,
        collegeName: team.collegeName,
        status: team.examStatus,
        startedAt: team.startedAt,
        deadlineAt,
        remainingMs,
        serverNow: now,
        isExpired,
        trackingId,
        question: activeQuestion,
        questions: safeQuestions,
        rounds: allRounds,
        activeQuestionId: team.activeQuestionId || null,
        activeQuestionDeadlineAt: team.activeQuestionDeadlineAt || 0,
        completedQuestionIds: team.completedQuestionIds || [],
        timerSettings,
        perQuestionMinutes: Number(timerSettings.perQuestionMinutes || 0),
        latestDraft: activeDraft || {
          questionId: activeQuestion?.id,
          language: "cpp",
          sourceCode: activeQuestion?.starterCode?.cpp || siteConfig.starterCode.cpp,
          version: 1,
        },
        draftsByLanguage: {
          cpp: cppDraft?.sourceCode || null,
          java: javaDraft?.sourceCode || null,
        },
        durationMinutes,
        features: config.features,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to retrieve examination session." },
      { status: 500 }
    );
  }
}
