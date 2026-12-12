import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateTeamId(sequenceNumber: number): string {
  const padded = String(sequenceNumber).padStart(2, "0");
  return `COD26-T${padded}`;
}

export function generateSubmissionId(): string {
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `SUB-${Date.now()}-${rand}`;
}

export function formatTimeRemaining(ms: number): {
  hours: string;
  minutes: string;
  seconds: string;
  isExpired: boolean;
} {
  if (ms <= 0) {
    return { hours: "00", minutes: "00", seconds: "00", isExpired: true };
  }
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    isExpired: false,
  };
}

export function generateTrackingId(teamId: string, participantId: string, sessionId: string): string {
  const shortSession = sessionId.slice(0, 6);
  return `ONE DAY INTRACODATHON 2k26 | ${teamId} | ${participantId} | #${shortSession}`;
}

export function normalizeCodeNewlines(code: string | undefined | null): string {
  if (!code) return "";
  let clean = code;
  if (clean.includes("\\n")) {
    clean = clean.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").replace(/\\t/g, "    ");
  }
  return clean;
}
