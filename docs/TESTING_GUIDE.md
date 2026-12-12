# ONE DAY INTRACODATHON 2k26 - Quality Assurance & Testing Guide

This guide details the end-to-end verification workflows for all 32 core platform modules.

---

## 1. Automated Verification Scripts
Run the automated test scripts:
```bash
# Test OnlineCompiler C++ execution (GCC 15)
node scripts/test-compiler.mjs

# Test OnlineCompiler Java execution (OpenJDK 25)
node scripts/test-java.mjs
```

---

## 2. Core Manual Test Matrix

### Test 1: Team Registration
- Navigate to `/register`.
- Verify form validates exactly 2 members.
- Try submitting duplicate emails or register numbers: Verify duplicate alert is shown.
- Upload photos: Verify image preview appears.
- Submit form: Verify redirect to `/register/confirmation` with generated Team ID.

### Test 2: One-PC-Per-Team Session Locking
- Login as `COD27-T01` (Leader Reg: `24MCA001`) in Browser 1.
- Open Browser 2 (or Incognito window) and attempt login with the same credentials:
- **Expected Result:**
  ```
  ALREADY LOGGED IN!
  This team is already active on another computer. Only ONE PC or laptop is permitted per team. Please contact the event administrator if you need assistance.
  ```
- In Admin Portal (`/admin/sessions`), click **Clear Device Lock** for `COD27-T01`.
- Verify Browser 2 can now login successfully.

### Test 3: Three-Member Face Verification
- Navigate to `/verify`.
- Verify Member 1 captures camera snapshot and displays match confidence score.
- Advances to Member 2 and Member 3.
- Verify examination entry is unlocked only after all 3 members complete verification.

### Test 4: Server-Authoritative 120-Minute Timer
- Navigate to `/exam`.
- Verify timer countdown starts.
- Refresh the browser: Verify timer resumes from exact same server deadline without resetting to 120:00.
- Change system clock locally: Verify countdown is unaffected.

### Test 5: Focus Editor Mode & Question Toggle
- Click **Focus Editor** button:
  - Question panel collapses smoothly.
  - Editor expands to full width.
  - Source code, timer, and console remain completely preserved.
- Click **Split Screen**:
  - Restores split screen.
  - Question Views counter increments with zero penalty.

### Test 6: Dynamic Watermark
- Inspect problem panel:
  - Verify translucent diagonal watermark displays: `ONE DAY INTRACODATHON 2k26 | ${teamId} | ${participantId} | #${sessionId}`.
  - Watermark overlay has `pointer-events: none` allowing text selection.
  - Watermark does NOT obscure Monaco Editor or console.

### Test 7: C++ & Java Online Execution
- Write C++ code, enter custom input in console, click **Run Code**:
  - Console shows Compiling & Executing status.
  - Output displays program stdout and execution time in ms.
- Switch to Java: Template updates to `public class Main`, executes on OpenJDK 25.

### Test 8: Leader-Only Final Submission & Hidden Evaluation
- Click **Final Submit**.
- Leader confirms submission:
  - Solution executes against private hidden test cases.
  - Submits to `/exam/completed`.
  - Celebratory confetti triggers.
  - Shows: `"TASK COMPLETED SUCCESSFULLY!"`
  - Zero internal marks or test counts exposed to participants.
- In Admin Portal (`/admin/submissions`), inspect the exact score, test pass/fail breakdown, and execution logs.
- In Admin Leaderboard (`/admin/leaderboard`), verify team ranked accurately.
