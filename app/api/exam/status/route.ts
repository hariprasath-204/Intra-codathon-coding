import { NextResponse } from "next/server";
import {
  getMasterConfigAsync,
  getTeamAsync,
  getTabSwitchLogsAsync,
  getCopyPasteLogsAsync,
  getAllAnnouncementsAsync,
} from "@/lib/db-store";
import { Announcement } from "@/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const config = await getMasterConfigAsync();
    const { searchParams } = new URL(req.url);
    const teamId = searchParams.get("teamId");

    const now = Date.now();
    const durationMinutes = Number(
      config.timerSettings?.totalEventMinutes ||
      config.event?.durationMinutes ||
      config.examination?.durationMinutes ||
      0
    );

    let examEndTimestamp = 0;
    if (config.event.examEndAt) {
      examEndTimestamp = new Date(config.event.examEndAt).getTime();
    } else if (config.event.eventStartAt) {
      examEndTimestamp = new Date(config.event.eventStartAt).getTime() + durationMinutes * 60 * 1000;
    }

    const remainingMs = examEndTimestamp > 0 ? Math.max(0, examEndTimestamp - now) : durationMinutes * 60 * 1000;
    const isExpired = examEndTimestamp > 0 && examEndTimestamp <= now;

    let teamExamStatus = null;
    let teamAnnouncements: Announcement[] = [];
    const allAnnouncements: Announcement[] = await getAllAnnouncementsAsync();

    if (teamId) {
      const normalizedTeamId = teamId.trim().toLowerCase();
      const team = await getTeamAsync(teamId.trim());
      if (team) {
        teamExamStatus = team.examStatus;
        const [tabLogs, pasteLogs] = await Promise.all([
          getTabSwitchLogsAsync(team.id),
          getCopyPasteLogsAsync(team.id),
        ]);
        const tabSwitchCount = tabLogs.length;
        const copyPasteCount = pasteLogs.length;

        teamAnnouncements = allAnnouncements.filter((ann) => {
          if (ann.published === false) return false;
          if (ann.target === "all") return true;
          if (ann.target === "approved" && team.status === "approved") return true;
          if (ann.target === "active" && team.examStatus === "in_progress") return true;
          if (ann.target === "tab_switched" && tabSwitchCount > 0) return true;
          if (ann.target === "copy_paste" && copyPasteCount > 0) return true;
          if (
            ann.target === "specific" &&
            (ann.targetTeamId || "").trim().toLowerCase() === normalizedTeamId
          )
            return true;
          return false;
        });
      } else {
        teamAnnouncements = allAnnouncements.filter(
          (ann) =>
            ann.published !== false &&
            (ann.target === "all" ||
              (ann.target === "specific" &&
                (ann.targetTeamId || "").trim().toLowerCase() === normalizedTeamId))
        );
      }
    } else {
      teamAnnouncements = allAnnouncements.filter(
        (ann) => ann.published !== false && ann.target === "all"
      );
    }

    const notificationsAllowed = config.features?.participantNotifications !== false;
    const finalAnnouncements = notificationsAllowed ? teamAnnouncements : [];

    return NextResponse.json({
      success: true,
      eventStatus: config.event.status,
      isLive: config.event.status === "live",
      isPaused: config.event.status === "paused",
      isEnded: config.event.status === "ended",
      isExamGateOpen: config.features?.examination !== false,
      features: config.features,
      durationMinutes,
      timerSettings: config.timerSettings || null,
      perQuestionMinutes: Number(config.timerSettings?.perQuestionMinutes || 0),
      examStartAt: config.event.examStartAt,
      examEndAt: config.event.examEndAt,
      deadlineAt: examEndTimestamp,
      serverNow: now,
      remainingMs,
      isExpired,
      teamExamStatus,
      announcements: finalAnnouncements,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch event status." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return GET(req);
}
