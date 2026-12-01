# National Level Codathan 2k26 - User / Team Add & Update Specification

This document provides the complete prompt and engineering specification for the **Team / Participant Management** module (`app/admin/registrations/page.tsx` and `app/api/admin/registrations/route.ts`), configured to manage teams strictly by **Team ID** without requiring a **Team Name**.

---

## 📋 Prompt Specification (Copy & Paste)

```markdown
You are an expert Next.js 15 (App Router), React, TypeScript, and Firebase Firestore engineer.
Update the Admin User / Team Registration & Management module (`app/admin/registrations/page.tsx` and `app/api/admin/registrations/route.ts`) to manage teams strictly by **Team ID** (removing the Team Name input requirement).

### 1. Single Team Add Modal (`app/admin/registrations/page.tsx`):
- **Removed Field**: Remove the `Team Name *` input field and state (`newTeamName`).
- **Team ID Field (`autoTeamId`)**:
  - Pre-fill with the next sequential Team ID (e.g., `COD26-T01`, `COD26-T02`, ...).
  - Keep the input **editable** (`onChange={(e) => setAutoTeamId(e.target.value.toUpperCase())}`) so administrators can accept the auto-suggested ID or enter a custom Team ID.
- **Required Fields**:
  - `Team ID *`
  - `College / Institution Name *`
  - `Department Name *`
  - Dynamic Member Inputs (based on `requiredMembersCount`, where Member 1 is designated Team Leader and their Roll/Register Number acts as the login password).
- **Submit Behavior (`handleCreateTeamSubmit`)**:
  - Validate `autoTeamId.trim()`, `newCollegeName.trim()`, `newDepartment.trim()`, and each member's `name` and `registerNumber`.
  - Send `POST /api/admin/registrations` with:
    `{ action: "create", collegeName, department, customTeamId: autoTeamId.trim().toUpperCase(), members }`.
  - Display confirmation alert showing the registered `Team ID` and Leader Roll Number password.

### 2. Bulk CSV / Excel Import (`app/admin/registrations/page.tsx`):
- **Template Download (`codathan_teams_template.csv`)**:
  - Columns: `Team ID,College / Institution Name,Department,Member 1 Name,Member 1 Roll No,Member 1 Email,Member 1 Mobile,Member 2 Name,Member 2 Roll No,Member 2 Email,Member 2 Mobile`.
- **Spreadsheet Parser (`XLSX.utils.sheet_to_json`)**:
  - Read `Team ID` from columns matching `team id`, `team_id`, `teamid`, or `id`.
  - Accept rows that have either a `Team ID` or at least one parsed member.
  - Preview table columns: `#`, `Team ID` (shows provided ID or `AUTO`), `College`, `Members`.

### 3. Backend API (`app/api/admin/registrations/route.ts`):
- **`action === "create"`**:
  - Require only `collegeName` and `department` (do NOT require `teamName`).
  - Use `customTeamId.trim().toUpperCase()` if provided (and reject with HTTP `409` if that Team ID already exists), or auto-generate the next sequential `COD26-TXX` ID.
  - Store `teamName: (teamName || "").trim() || assignedTeamId` so all downstream UI components remain consistent.
  - Mark team as `status: "approved"` and `examStatus: "not_started"`, then persist to Firebase Firestore via `saveTeamAsync(newTeam)`.
- **`action === "bulk_create"`**:
  - Skip rows only if both `collegeName` is empty and `members` array is empty.
  - If `item.teamId` / `item.customTeamId` is provided and unique, assign it; otherwise auto-generate `COD26-TXX`.
  - Store `teamName: (item.teamName || "").trim() || autoId` and persist each team to Firebase Firestore.
```

---

## 🔧 Files Modified
- [app/admin/registrations/page.tsx](file:///d:/Hari/second/app/admin/registrations/page.tsx) — Add Team modal, CSV template, bulk Excel/CSV parser, and preview table updated to use **Team ID** only.
- [app/api/admin/registrations/route.ts](file:///d:/Hari/second/app/api/admin/registrations/route.ts) — `create` and `bulk_create` actions updated to require no `teamName` and default `teamName` to the assigned `Team ID`.
