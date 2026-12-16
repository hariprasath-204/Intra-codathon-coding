import { LeaderboardEntry } from "@/types";

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function formatRoundsPoint(entry: LeaderboardEntry): string {
  if (entry.questionTimings && entry.questionTimings.length > 0) {
    const parts = entry.questionTimings.map((qt, idx) => {
      const passed = qt.passedCount ?? 0;
      const total = qt.totalTests ?? 0;
      return `Q${qt.questionNumber || idx + 1}:${passed}/${total}`;
    });
    const summary = parts.join(", ");
    const full = `${summary} (${entry.testCasesPassed}/${entry.totalTestCases})`;
    return full.length > 48 ? `${entry.testCasesPassed} / ${entry.totalTestCases} Tests` : full;
  }
  return `${entry.testCasesPassed} / ${entry.totalTestCases}`;
}

/**
 * Generates and downloads a clean A4 PDF containing only:
 * Team ID, Rounds Point, and Final Score (/10).
 */
export function downloadLeaderboardPdf(leaderboard: LeaderboardEntry[]): void {
  if (!leaderboard || leaderboard.length === 0) return;

  const pageWidth = 595.28; // A4 portrait
  const pageHeight = 841.89;
  const marginX = 40;
  const contentWidth = pageWidth - marginX * 2;
  const rowsPerPage = 28;

  const pagesContent: string[] = [];
  const totalPages = Math.ceil(leaderboard.length / rowsPerPage);

  for (let p = 0; p < totalPages; p++) {
    const slice = leaderboard.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    const cmds: string[] = [];

    // Title
    cmds.push("0.06 0.09 0.16 rg");
    cmds.push(`0 ${(pageHeight - 62).toFixed(2)} ${pageWidth.toFixed(2)} 62 re f`);
    cmds.push("0.98 0.80 0.08 rg");
    cmds.push(`BT /F2 15 Tf ${marginX} ${(pageHeight - 32).toFixed(2)} Td (ONE DAY INTRACODATHON 2k26 - LEADERBOARD) Tj ET`);
    cmds.push("0.88 0.91 0.95 rg");
    cmds.push(`BT /F1 9 Tf ${marginX} ${(pageHeight - 48).toFixed(2)} Td (Official Summary: Team ID, Rounds Point, Final Score (/10)   |   Page ${p + 1} of ${totalPages}) Tj ET`);

    // Table Header
    const headerTop = pageHeight - 86;
    const rowH = 22;
    cmds.push("0.12 0.16 0.23 rg");
    cmds.push(`${marginX} ${(headerTop - rowH).toFixed(2)} ${contentWidth.toFixed(2)} ${rowH} re f`);
    cmds.push("0.98 0.80 0.08 rg");
    cmds.push(`BT /F2 10 Tf ${marginX + 10} ${(headerTop - 15).toFixed(2)} Td (TEAM ID) Tj ET`);
    cmds.push(`BT /F2 10 Tf ${marginX + 150} ${(headerTop - 15).toFixed(2)} Td (ROUNDS POINT) Tj ET`);
    cmds.push(`BT /F2 10 Tf ${marginX + 415} ${(headerTop - 15).toFixed(2)} Td (FINAL SCORE (/10)) Tj ET`);

    // Table Rows
    slice.forEach((entry, idx) => {
      const yTop = headerTop - rowH - idx * rowH;
      const yBottom = yTop - rowH;

      if (idx % 2 === 1) {
        cmds.push("0.96 0.97 0.98 rg");
        cmds.push(`${marginX} ${yBottom.toFixed(2)} ${contentWidth.toFixed(2)} ${rowH} re f`);
      }

      // Row border
      cmds.push("0.82 0.85 0.90 RG 0.5 w");
      cmds.push(`${marginX} ${yBottom.toFixed(2)} ${(marginX + contentWidth).toFixed(2)} ${yBottom.toFixed(2)} m S`);

      const textY = (yTop - 15).toFixed(2);
      const teamIdText = escapePdfText(entry.teamId);
      const roundsText = escapePdfText(formatRoundsPoint(entry));
      const scoreText = escapePdfText(`${entry.score} / 10`);

      cmds.push("0.06 0.09 0.16 rg");
      cmds.push(`BT /F2 9.5 Tf ${marginX + 10} ${textY} Td (${teamIdText}) Tj ET`);
      cmds.push(`BT /F1 9.5 Tf ${marginX + 150} ${textY} Td (${roundsText}) Tj ET`);
      cmds.push(`BT /F2 9.5 Tf ${marginX + 430} ${textY} Td (${scoreText}) Tj ET`);
    });

    pagesContent.push(cmds.join("\n"));
  }

  buildAndDownloadPdf(
    pagesContent,
    pageWidth,
    pageHeight,
    `intracodathon_2k26_leaderboard_${Date.now()}.pdf`
  );
}

function buildAndDownloadPdf(
  pagesContent: string[],
  pageWidth: number,
  pageHeight: number,
  filename: string
): void {
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(""); // placeholder for 2 0 obj (Pages)
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  let nextId = 5;
  for (const stream of pagesContent) {
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjIds.push(pageId);

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  }

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>\nendobj\n`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads an A4 landscape PDF with:
 * Team ID | Q1 .. Qn (question taken time) | Testcase (passed count only) | Final Point (score only).
 */
export function downloadDetailedLeaderboardPdf(leaderboard: LeaderboardEntry[]): void {
  if (!leaderboard || leaderboard.length === 0) return;

  let questionCount = 0;
  for (const entry of leaderboard) {
    if (entry.questionTimings) {
      for (const qt of entry.questionTimings) {
        const qNum = qt.questionNumber || 0;
        if (qNum > questionCount) questionCount = qNum;
      }
      if (entry.questionTimings.length > questionCount) {
        questionCount = entry.questionTimings.length;
      }
    }
  }
  questionCount = Math.max(1, questionCount);

  const pageWidth = 841.89; // A4 landscape
  const pageHeight = 595.28;
  const marginX = 32;
  const contentWidth = pageWidth - marginX * 2;
  const rowsPerPage = 19;

  const teamIdWidth = 90;
  const tabSwitchWidth = 70;
  const testcaseWidth = 70;
  const finalPointWidth = 75;
  const qColWidth = (contentWidth - teamIdWidth - tabSwitchWidth - testcaseWidth - finalPointWidth) / questionCount;

  const pagesContent: string[] = [];
  const totalPages = Math.ceil(leaderboard.length / rowsPerPage);

  for (let p = 0; p < totalPages; p++) {
    const slice = leaderboard.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    const cmds: string[] = [];

    // Header Banner
    cmds.push("0.06 0.09 0.16 rg");
    cmds.push(`0 ${(pageHeight - 58).toFixed(2)} ${pageWidth.toFixed(2)} 58 re f`);
    cmds.push("0.98 0.80 0.08 rg");
    cmds.push(`BT /F2 14 Tf ${marginX} ${(pageHeight - 28).toFixed(2)} Td (ONE DAY INTRACODATHON 2k26 - QUESTION-WISE LEADERBOARD) Tj ET`);
    cmds.push("0.88 0.91 0.95 rg");
    cmds.push(`BT /F1 9 Tf ${marginX} ${(pageHeight - 44).toFixed(2)} Td (Team ID, Q1-Q${questionCount} Taken Time, Tab Switch, Passed Testcases, Final Point   |   Page ${p + 1} of ${totalPages}) Tj ET`);

    // Table Header
    const headerTop = pageHeight - 76;
    const rowH = 22;
    cmds.push("0.12 0.16 0.23 rg");
    cmds.push(`${marginX} ${(headerTop - rowH).toFixed(2)} ${contentWidth.toFixed(2)} ${rowH} re f`);
    cmds.push("0.98 0.80 0.08 rg");

    let curX = marginX;
    cmds.push(`BT /F2 9 Tf ${(curX + 6).toFixed(2)} ${(headerTop - 15).toFixed(2)} Td (TEAM ID) Tj ET`);
    curX += teamIdWidth;

    for (let q = 1; q <= questionCount; q++) {
      cmds.push(`BT /F2 9 Tf ${(curX + 6).toFixed(2)} ${(headerTop - 15).toFixed(2)} Td (Q${q} TIME) Tj ET`);
      curX += qColWidth;
    }

    cmds.push(`BT /F2 9 Tf ${(curX + 6).toFixed(2)} ${(headerTop - 15).toFixed(2)} Td (TAB SWITCH) Tj ET`);
    curX += tabSwitchWidth;
    cmds.push(`BT /F2 9 Tf ${(curX + 6).toFixed(2)} ${(headerTop - 15).toFixed(2)} Td (TESTCASE) Tj ET`);
    curX += testcaseWidth;
    cmds.push(`BT /F2 9 Tf ${(curX + 6).toFixed(2)} ${(headerTop - 15).toFixed(2)} Td (FINAL POINT) Tj ET`);

    // Rows
    slice.forEach((entry, idx) => {
      const yTop = headerTop - rowH - idx * rowH;
      const yBottom = yTop - rowH;

      if (idx % 2 === 1) {
        cmds.push("0.96 0.97 0.98 rg");
        cmds.push(`${marginX} ${yBottom.toFixed(2)} ${contentWidth.toFixed(2)} ${rowH} re f`);
      }

      cmds.push("0.82 0.85 0.90 RG 0.5 w");
      cmds.push(`${marginX} ${yBottom.toFixed(2)} ${(marginX + contentWidth).toFixed(2)} ${yBottom.toFixed(2)} m S`);

      const textY = (yTop - 15).toFixed(2);
      const qFontSize = questionCount > 6 ? 8 : 9;
      let cellX = marginX;

      cmds.push("0.06 0.09 0.16 rg");
      cmds.push(`BT /F2 9 Tf ${(cellX + 6).toFixed(2)} ${textY} Td (${escapePdfText(entry.teamId)}) Tj ET`);
      cellX += teamIdWidth;

      const qtByNum = new Map<number, string>();
      (entry.questionTimings || []).forEach((qt, qIdx) => {
        const num = qt.questionNumber || qIdx + 1;
        qtByNum.set(num, qt.timeTakenFormatted || "-");
      });

      for (let q = 1; q <= questionCount; q++) {
        const val = qtByNum.get(q) || "-";
        const safeVal = val === "—" ? "-" : val;
        cmds.push(`BT /F1 ${qFontSize} Tf ${(cellX + 6).toFixed(2)} ${textY} Td (${escapePdfText(safeVal)}) Tj ET`);
        cellX += qColWidth;
      }

      cmds.push(`BT /F2 9 Tf ${(cellX + 6).toFixed(2)} ${textY} Td (${escapePdfText(String(entry.tabSwitchCount ?? 0))}) Tj ET`);
      cellX += tabSwitchWidth;
      cmds.push(`BT /F2 9 Tf ${(cellX + 6).toFixed(2)} ${textY} Td (${escapePdfText(String(entry.testCasesPassed))}) Tj ET`);
      cellX += testcaseWidth;
      cmds.push(`BT /F2 9 Tf ${(cellX + 6).toFixed(2)} ${textY} Td (${escapePdfText(String(entry.score))}) Tj ET`);
    });

    pagesContent.push(cmds.join("\n"));
  }

  buildAndDownloadPdf(
    pagesContent,
    pageWidth,
    pageHeight,
    `intracodathon_2k26_leaderboard_qwise_${Date.now()}.pdf`
  );
}
