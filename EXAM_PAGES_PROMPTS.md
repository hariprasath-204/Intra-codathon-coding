# National Level Codathan 2k26 - Exam Arena Post-Action & State Pages Prompt Specification

This document provides a single, ready-to-use prompt and comprehensive engineering specification for designing and generating the four synchronized status screens and the `00:00` conclusion lifecycle of the examination portal:
1. **Waiting Chamber Page** (`/exam/waiting`)
2. **Event Ended Page** (`/exam/ended`)
3. **Time Expired Page** (`/exam/timeout`)
4. **Task Completed Page** (`/exam/completed`)
5. **Time Reach `00:00` Admin Confirmation & 1-Minute Grace Period Lifecycle** (`/admin/event`, `/admin/layout`, `/exam`)

---

## 📋 Comprehensive Generation Prompt (Copy & Paste)

```markdown
You are an expert Next.js 15 (App Router), React, and Tailwind CSS designer. 
Create four unified exam arena status screens and the 00:00 conclusion lifecycle for the "NATIONAL LEVEL CODATHAN 2k26" portal:
1. Waiting Page (`/exam/waiting`)
2. Event Ended Page (`/exam/ended`)
3. Time Expired Page (`/exam/timeout`)
4. Completed Page (`/exam/completed`)
5. Event Countdown 00:00 -> Admin Confirmation -> 1-Minute Grace Period -> Event Concluded

### Global Design System & Theme:
- **Aesthetic**: Wizarding World / Hogwarts dark prestige theme.
- **Background**: Deep obsidian background (`#06070a`) with ambient gold aura blur (`#ffd700`/5).
- **Typography**: 
  - Headings & badges: `Cinzel`, bold/extrabold, uppercase, gold (`#ffd700`, `#c5a059`, `#e7ca7a`), with dark drop-shadows.
  - Numbers, IDs & timestamps: Monospace font (`font-mono`).
  - Paragraphs & explanations: Clean sans-serif (`font-sans`), muted slate (`text-slate-300`, `text-slate-400`).
- **Cards**: Glassmorphic dark card (`ww-card` or `bg-[#0b0e17]/85`), bordered with gold filigree accents (`border-2 border-[#c5a059]/40`), soft rounded corners (`rounded-2xl`), backdrop blur, and subtle gold box-shadow.

---

### Top Header Card (Team & Members — Waiting & Completed Pages ONLY):
Used on **Waiting Page** (`/exam/waiting`) and **Completed Page** (`/exam/completed`).
**Omitted** on **Event Ended** (`/exam/ended`) and **Time Expired** (`/exam/timeout`).
Positioned above the center card in a max-width container (`max-w-4xl mx-auto w-full`):
- **3-Column Grid (`grid-cols-1 md:grid-cols-3 items-center gap-4`)**:
  - **Left (Member 1)**: Card containing avatar circle with crown/1 icon, Member 1 Name (with "Leader" badge if leader), and collegiate Registration Number in `font-mono`.
  - **Center (Team Details)**: Team ID (e.g. `COD26-T01` in `font-mono` gold tracking-widest), Team Name (bold gold Cinzel), and College Name subtitle.
  - **Right (Member 2)**: Card containing Member 2 Name, Registration Number, and avatar circle with 2 icon (aligned right on desktop).

---

### Page-Specific Central Unified Cards:

#### 1. Waiting Page (`/exam/waiting`):
- **Visuals**: Includes the Top Header Card (Team & Members) and one central status card. No top floating avatar or bottom squad roster card.
- **H1 Heading**: `WAITING FOR EVENT TO START` in bold gold Cinzel.
- **Subtitle**: Explaining that the examination hall is locked and the coding terminal will auto-launch when the Administrator initiates the event.
- **Live Status Pulse**: Amber pulsing radar dot with label `AWAITING ADMINISTRATOR SIGNAL`.
- **Metrics Bar (3 columns)**:
  - `CURRENT STATE`: `WAITING` (Amber uppercase)
  - `SYNCHRONIZED DURATION`: `60 MINUTES` (Gold)
  - `TERMINAL DISPATCH`: `AUTOMATIC AUTO-LAUNCH` (Emerald)
- **Action Button**: Centered `Check Status` button with refresh spinner.
- **Live Notifications**: Poll `/api/exam/status?teamId=...` with `{ cache: "no-store" }` every 2.5s; render any active Firebase toast announcements in top-right; when `isLive === true`, automatically redirect to `/exam`.

#### 2. Event Ended Page (`/exam/ended`):
- **Visuals**: Fixed single-screen layout (`fixed inset-0 w-screen h-screen overflow-hidden`, `document.body.style.overflow = "hidden"`) with **zero scrollbar**. No team/member header card. Essential content only in one compact central card (`max-w-2xl`).
- **Icon**: `StopCircle` icon inside circular dark badge.
- **Top Badge**: `✦ TOURNAMENT OFFICIALLY CONCLUDED ✦`.
- **H1 Heading**: `EVENT ENDED`.
- **Summary Text**: Concise single paragraph: `NATIONAL LEVEL CODATHAN 2k26 has concluded. All submissions are archived & sealed, and security restrictions are released.`
- **Metrics Bar (3 columns)**:
  - `ARENA STATE`: `CONCLUDED` (Rose)
  - `SUBMISSIONS`: `ARCHIVED & SEALED` (Emerald)
  - `SECURITY`: `RELEASED` (Gold)
- **Action Button**: Centered `RETURN TO HOME` button linking to `/`.
- **Logic**: Automatically unlocks proctoring fullscreen (`document.exitFullscreen()`), unlocks keyboard (`navigator.keyboard.unlock()`), and locks body overflow (`overflow = "hidden"`) with cleanup on unmount.

#### 3. Time Expired Page (`/exam/timeout`):
- **Visuals**: Clean single central card (`max-w-3xl`). No team/member header card.
- **Icon**: Animated pulsing `Clock` icon inside amber circular badge.
- **Top Badge**: `✦ EXAMINATION PERIOD CONCLUDED ✦`.
- **H1 Heading**: `TIME EXPIRED`.
- **Timer Subtitle**: `00:00:00 • Server Countdown Reached Zero` in `font-mono` amber.
- **Notice Box**: Reassures candidates that their terminal has been closed and their latest autosaved solution was sealed and submitted to the evaluation server.
- **Metrics Bar (3 columns)**:
  - `COUNTDOWN`: `00:00:00` (Amber)
  - `SEALED TIMESTAMP`: Live timestamp formatted `HH:MM:SS AM/PM` (White `font-mono`)
  - `FINAL STATUS`: `SUBMITTED & LOCKED` (Emerald)
- **Security Release Banner**: `TOURNAMENT CONCLUDED • ALL SECURITY RESTRICTIONS & SHORTCUTS RELEASED`.
- **Institutional Signature**: College and department details.
- **Action Button**: `RETURN TO HOME` button linking to `/`.
- **Logic**: Release all proctoring locks and exit fullscreen.

#### 4. Task Completed Page (`/exam/completed`):
- **Visuals**: Clean single central card with the Top Header Card (Team & Members).
- **Confetti**: Automatic golden confetti burst (`canvas-confetti`) upon arrival.
- **Icon**: `CheckCircle2` icon inside emerald circular badge.
- **Top Badge**: `✦ TOURNAMENT SUBMISSION SEALED ✦`.
- **H1 Heading**: `TASK COMPLETED SUCCESSFULLY!`.
- **Notice Box**: Congratulatory message acknowledging that all test cases have passed and submission is recorded in tournament archives.
- **Metrics Bar (3 columns)**:
  - `FINAL STATUS`: `SEALED & SUBMITTED` (Emerald)
  - `SUBMISSION REF`: Unique submission ID (e.g. `SUB-94821` in gold `font-mono`)
  - `RECORDED TIMESTAMP`: Exact submission timestamp
- **Security Release Banner**: `TOURNAMENT CONCLUDED • ALL SECURITY RESTRICTIONS & SHORTCUTS RELEASED`.
- **Institutional Signature**: College and department details.
- **Action Button**: `RETURN TO HOME` button linking to `/`.
- **Logic**: Parse `codathan_completion` from `sessionStorage` and release proctoring locks.

---

### Time Reach `00:00` -> Admin Confirmation -> 1-Minute Grace Period -> Conclude Event:
Implement the synchronized end-of-timer workflow across Admin Panel and Participant Terminals:
1. **Timer Reaches `00:00` (`isLive === true && isExpired === true`)**:
   - **Participant Terminal (`/exam`)**: Does NOT immediately exit when `remainingMs <= 0` while `isEnded` is still `false`. Participants remain on `/exam` awaiting admin confirmation.
   - **Admin Panel (`/admin/event` & global `AdminLayout`)**:
     - Detects `timeRemainingSec === 0` while `status === "live"`.
     - Displays a prominent pulsing alert banner (`Event Countdown Reached 00:00 — Confirmation Required`) and a confirmation modal with **"Yes — Give 1 Min Grace & Conclude"** (accessible both in Event Lifecycle Management and globally across any admin page).
2. **Admin Clicks "Yes"**:
   - Calls `POST /api/config` to transition `event.status` to `"ended"` in Firebase Firestore.
   - Starts a visible **1-Minute Grace Period** (`00:60` -> `00:00`) countdown in the Admin Panel.
3. **Participant 1-Minute Grace Period (`/exam`)**:
   - Polling `/api/exam/status` detects `data.isEnded === true` and triggers `handleEventEnded()`.
   - Starts a `60`-second grace timer (`adminGraceSecondsRemaining = 60`), pauses per-question timers, plays a critical audio chime, and shows the urgent red grace banner:
     `ADMIN STOPPED EVENT — 1-MINUTE GRACE PERIOD REMAINING: 00:XX. FINISH TYPING YOUR CODE. IT WILL BE AUTO-SUBMITTED AT 00:00.`
   - When the 1-minute grace timer hits `00:00`, `handleGraceExpireTimeout()` automatically autosaves the latest code to `/api/exam/autosave`, submits to `/api/exam/submit`, releases fullscreen and keyboard locks, and redirects to `/exam/ended`.
```

---

## 📐 Component Layout Templates

### A. Fixed No-Scrollbar Template (`/exam/ended`)

```tsx
<div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#06070a] text-slate-200 flex flex-col justify-center items-center px-4 sm:px-6 select-none">
  <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#ffd700]/5 rounded-full blur-3xl pointer-events-none" />

  <div className="max-w-2xl mx-auto w-full relative z-10">
    <div className="ww-card p-6 sm:p-8 text-center space-y-5 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
      {/* StopCircle Icon, Badge, EVENT ENDED, Concise Summary, 3-Column Metrics, RETURN TO HOME */}
    </div>
  </div>
</div>
```

### B. Standard Unified Template (`/exam/waiting`, `/exam/timeout`, `/exam/completed`)

```tsx
<div className="min-h-screen bg-[#06070a] text-slate-200 flex flex-col justify-center items-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
  {/* Ambient background gold aura */}
  <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#ffd700]/5 rounded-full blur-3xl pointer-events-none" />

  <div className="max-w-4xl mx-auto w-full space-y-6 relative z-10">
    {/* 1. Top Header Card (Waiting & Completed only) */}
    {team && (
      <div className="ww-card p-4 sm:p-5 rounded-2xl border border-[#c5a059]/35 bg-[#0b0e17]/90 shadow-xl backdrop-blur-sm">
        {/* Member 1 (Left) | Team ID & Name (Center) | Member 2 (Right) */}
      </div>
    )}

    {/* 2. Central Unified Card */}
    <div className="ww-card p-6 sm:p-10 text-center space-y-6 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
      {/* Icon, Heading, Notice, Metrics, Security Banner, and Action */}
    </div>
  </div>
</div>
```
