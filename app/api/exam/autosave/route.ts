import { NextResponse } from "next/server";
import { saveCodeDraft, getCodeDraft, getCodeDraftAsync } from "@/lib/db-store";
import { validateSessionAsync } from "@/lib/session-lock";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { teamId, token, language, sourceCode, clientVersion, questionId } = body;

    if (!teamId || !token || !sourceCode || !language) {
      return NextResponse.json(
        { success: false, error: "Missing required draft parameters." },
        { status: 400 }
      );
    }

    const sessionCheck = await validateSessionAsync(teamId, token);
    if (!sessionCheck.allowed && sessionCheck.reason === "ALREADY_LOGGED_IN") {
      return NextResponse.json(
        { success: false, code: "ALREADY_LOGGED_IN", error: sessionCheck.message },
        { status: 409 }
      );
    }

    const existing = getCodeDraft(teamId, questionId, language);
    const newVersion = existing ? existing.version + 1 : (clientVersion || 1);

    saveCodeDraft({
      teamId,
      examId: "codathan-2k26",
      questionId,
      language,
      sourceCode,
      version: newVersion,
      updatedAt: Date.now(),
      savedBySessionId: token,
    });

    return NextResponse.json({
      success: true,
      message: "Code automatically saved to server.",
      version: newVersion,
      timestamp: Date.now(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Autosave failed." },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const teamId = searchParams.get("teamId");
    const questionId = searchParams.get("questionId") || undefined;
    const language = searchParams.get("language") || undefined;

    if (!teamId) {
      return NextResponse.json({ success: false, error: "teamId required" }, { status: 400 });
    }

    const draft = await getCodeDraftAsync(teamId, questionId, language);
    const cppDraft = await getCodeDraftAsync(teamId, questionId, "cpp");
    const javaDraft = await getCodeDraftAsync(teamId, questionId, "java");

    return NextResponse.json({
      success: true,
      draft: draft || null,
      drafts: {
        cpp: cppDraft?.sourceCode || null,
        java: javaDraft?.sourceCode || null,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
