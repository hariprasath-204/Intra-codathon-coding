import { NextResponse } from "next/server";
import {
  getAllRoundsAsync,
  getAllQuestionsAsync,
  getAllTeamsAsync,
  saveTeamAsync,
  appStore,
} from "@/lib/db-store";
import { db } from "@/lib/firebase";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";

export async function GET() {
  try {
    const rounds = await getAllRoundsAsync();
    const questions = await getAllQuestionsAsync();

    // Check if any team has an activeQuestionId that is not in the official 9 questions
    const validQuestionIds = new Set(questions.map((q) => q.id));
    const teams = await getAllTeamsAsync();
    let teamsResetCount = 0;

    for (const team of teams) {
      if (team.activeQuestionId && !validQuestionIds.has(team.activeQuestionId)) {
        team.activeQuestionId = "";
        team.activeQuestionStartedAt = 0;
        team.activeQuestionDeadlineAt = 0;
        await saveTeamAsync(team);
        teamsResetCount++;
      }
    }

    // Clean up any stale drafts
    if (db) {
      try {
        const draftSnap = await getDocs(collection(db, "drafts"));
        for (const docSnap of draftSnap.docs) {
          const draftData = docSnap.data();
          if (draftData.sourceCode && draftData.sourceCode.includes("OPTIMIZED POWER GRID")) {
            await deleteDoc(doc(db, "drafts", docSnap.id)).catch(() => {});
          }
        }
      } catch (e) {}
    }

    return NextResponse.json({
      success: true,
      message: `Database successfully synced: ${rounds.length} tournament rounds and ${questions.length} questions loaded from Firebase Firestore.`,
      roundsCount: rounds.length,
      questionsCount: questions.length,
      rounds: rounds.map((r) => ({ id: r.id, name: r.name, target: r.questionsTarget })),
      questions: questions.map((q) => ({ id: q.id, title: q.title, roundId: q.roundId, difficulty: q.difficulty })),
      teamsResetCount,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to seed database." },
      { status: 500 }
    );
  }
}
