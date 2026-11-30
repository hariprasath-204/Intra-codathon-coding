import { NextResponse } from "next/server";
import {
  getAllAnnouncementsAsync,
  saveAnnouncementAsync,
  deleteAnnouncementAsync,
  recordAuditLog,
} from "@/lib/db-store";
import { Announcement } from "@/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const announcements = await getAllAnnouncementsAsync();
    return NextResponse.json({
      success: true,
      announcements,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to load announcements from Firebase." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
      title,
      message,
      priority,
      target,
      targetTeamId,
      targetTeamName,
      published,
      adminId,
      adminName,
    } = body;

    if (!title?.trim() || !message?.trim()) {
      return NextResponse.json(
        { success: false, error: "Headline and announcement message are required." },
        { status: 400 }
      );
    }

    const annId = id?.trim() || `ann-${Date.now()}`;
    const announcement: Announcement = {
      id: annId,
      title: title.trim(),
      message: message.trim(),
      priority: priority || "high",
      target: target || "all",
      targetTeamId: target === "specific" ? targetTeamId : undefined,
      targetTeamName: target === "specific" ? targetTeamName : undefined,
      published: published !== undefined ? Boolean(published) : true,
      createdAt: body.createdAt || Date.now(),
      expiresAt: body.expiresAt,
    };

    await saveAnnouncementAsync(announcement);

    recordAuditLog({
      adminId: adminId || "super-admin",
      adminName: adminName || "Administrator",
      action: `Broadcast Announcement '${announcement.title}'`,
      module: "notification_management",
      newValue: JSON.stringify(announcement),
      reason: `Broadcasted announcement to target '${announcement.target}' via Firebase`,
    });

    const refreshed = await getAllAnnouncementsAsync();

    return NextResponse.json({
      success: true,
      message: `Announcement '${announcement.title}' saved to Firebase Firestore.`,
      announcement,
      announcements: refreshed,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to save announcement in Firebase." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    let id = searchParams.get("id");

    if (!id) {
      try {
        const body = await req.json();
        id = body?.id;
      } catch (e) {}
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Announcement ID is required for deletion." },
        { status: 400 }
      );
    }

    await deleteAnnouncementAsync(id);

    recordAuditLog({
      adminId: "super-admin",
      adminName: "Administrator",
      action: `Delete Announcement '${id}'`,
      module: "notification_management",
      reason: "Administrator revoked notification from Firebase Firestore",
    });

    const refreshed = await getAllAnnouncementsAsync();

    return NextResponse.json({
      success: true,
      message: "Announcement revoked and deleted from Firebase Firestore.",
      announcements: refreshed,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to delete announcement from Firebase." },
      { status: 500 }
    );
  }
}
