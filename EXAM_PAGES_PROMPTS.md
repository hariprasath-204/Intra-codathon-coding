# National Level Codathan 2k26 - Exam Arena Post-Action & State Pages Prompt Specification

This document provides a single, ready-to-use prompt and comprehensive engineering specification for designing and generating the four synchronized status screens of the examination portal:
1. **Waiting Chamber Page** (`/exam/waiting`)
2. **Event Ended Page** (`/exam/ended`)
3. **Time Expired Page** (`/exam/timeout`)
4. **Task Completed Page** (`/exam/completed`)

---

## 📋 Comprehensive Generation Prompt (Copy & Paste)

```markdown
You are an expert Next.js 15 (App Router), React, and Tailwind CSS designer. 
Create four unified exam arena status screens for the "NATIONAL LEVEL CODATHAN 2k26" portal:
1. Waiting Page (`/exam/waiting`)
2. Event Ended Page (`/exam/ended`)
3. Time Expired Page (`/exam/timeout`)
4. Completed Page (`/exam/completed`)

### Global Design System & Theme:
- **Aesthetic**: Wizarding World / Hogwarts dark prestige theme.
- **Background**: Deep obsidian background (`#06070a`) with ambient gold aura blur (`#ffd700`/5).
- **Typography**: 
  - Headings & badges: `Cinzel`, bold/extrabold, uppercase, gold (`#ffd700`, `#c5a059`, `#e7ca7a`), with dark drop-shadows.
  - Numbers, IDs & timestamps: Monospace font (`font-mono`).
  - Paragraphs & explanations: Clean sans-serif (`font-sans`), muted slate (`text-slate-300`, `text-slate-400`).
- **Cards**: Glassmorphic dark card (`ww-card` or `bg-[#0b0e17]/85`), bordered with gold filigree accents (`border-2 border-[#c5a059]/40`), soft rounded corners (`rounded-2xl`), backdrop blur, and subtle gold box-shadow.

---

### Universal Top Header Card (Present on all 4 pages):
Positioned above the center card in a max-width container (`max-w-4xl mx-auto w-full`):
- **3-Column Grid (`grid-cols-1 md:grid-cols-3 items-center gap-4`)**:
  - **Left (Member 1)**: Card containing avatar circle with crown/1 icon, Member 1 Name (with "Leader" badge if leader), and collegiate Registration Number in font-mono.
  - **Center (Team Details)**: Team ID (e.g. `COD26-T01` in font-mono gold tracking-widest), Team Name (bold gold Cinzel), and College Name subtitle.
  - **Right (Member 2)**: Card containing Member 2 Name, Registration Number, and avatar circle with 2 icon (aligned right on desktop).

---

### Page-Specific Central Unified Cards:

#### 1. Waiting Page (`/exam/waiting`):
- **Visuals**: No top floating avatar or bottom squad roster card. Everything unified in one central card.
- **Top Badge**: `✦ THE GREAT AWAITING CHAMBER ✦` (or cleanly omitted).
- **H1 Heading**: `WAITING FOR EVENT TO START` in bold gold Cinzel.
- **Subtitle**: Explaining that the examination hall is locked and the coding terminal will auto-launch when the Administrator initiates the event.
- **Live Status Pulse**: Green/Amber pulsing radar dot with label `AWAITING ADMINISTRATOR SIGNAL`.
- **Metrics Bar (3 columns)**:
  - `CURRENT STATE`: `WAITING` (Amber uppercase)
  - `SYNCHRONIZED DURATION`: `60 MINUTES` (Gold)
  - `TERMINAL DISPATCH`: `AUTOMATIC AUTO-LAUNCH` (Emerald)
- **Action Button**: Centered `Check Status` button with refresh spinner.
- **Logic**: Poll `/api/exam/status?teamId=...` every 2.5s; when `isLive === true`, automatically redirect to `/exam`.

#### 2. Event Ended Page (`/exam/ended`):
- **Visuals**: Clean single central card with the universal Top Header Card.
- **Icon**: `StopCircle` icon inside circular dark badge.
- **Top Badge**: `✦ TOURNAMENT OFFICIALLY CONCLUDED ✦`.
- **H1 Heading**: `EVENT ENDED`.
- **Notice Box**: Confirms all solutions, candidate progress, and test case submissions are sealed and archived for official evaluation.
- **Metrics Bar (3 columns)**:
  - `ARENA STATE`: `CONCLUDED` (Rose)
  - `EVALUATION`: `IN PROGRESS` (Gold)
  - `SUBMISSIONS`: `ARCHIVED & SEALED` (Emerald)
- **Security Release Banner**: Full-width emerald alert: `TOURNAMENT CONCLUDED • ALL SECURITY RESTRICTIONS & SHORTCUTS RELEASED`.
- **Institutional Signature**: College name and department text.
- **Action Button**: `RETURN TO HOME` button linking to `/`.
- **Logic**: Automatically unlocks proctoring fullscreen (`document.exitFullscreen()`) and keyboard locks (`navigator.keyboard.unlock()`).

#### 3. Time Expired Page (`/exam/timeout`):
- **Visuals**: Clean single central card with the universal Top Header Card.
- **Icon**: Animated pulsing `Clock` icon inside amber circular badge.
- **Top Badge**: `✦ EXAMINATION PERIOD CONCLUDED ✦`.
- **H1 Heading**: `TIME EXPIRED`.
- **Timer Subtitle**: `00:00:00 • Server Countdown Reached Zero` in font-mono amber.
- **Notice Box**: Reassures candidates that their terminal has been sealed and their latest debounced autosaved solution was successfully submitted.
- **Metrics Bar (3 columns)**:
  - `COUNTDOWN`: `00:00:00` (Amber)
  - `SEALED TIMESTAMP`: Live timestamp formatted `HH:MM:SS AM/PM` (White font-mono)
  - `FINAL STATUS`: `SUBMITTED & LOCKED` (Emerald)
- **Security Release Banner**: `TOURNAMENT CONCLUDED • ALL SECURITY RESTRICTIONS & SHORTCUTS RELEASED`.
- **Institutional Signature**: College and department details.
- **Action Button**: `RETURN TO HOME` button linking to `/`.
- **Logic**: Release all proctoring locks and exit fullscreen.

#### 4. Task Completed Page (`/exam/completed`):
- **Visuals**: Clean single central card with the universal Top Header Card.
- **Confetti**: Automatic golden confetti burst (`canvas-confetti`) upon arrival.
- **Icon**: `CheckCircle2` icon inside emerald circular badge.
- **Top Badge**: `✦ TOURNAMENT SUBMISSION SEALED ✦`.
- **H1 Heading**: `TASK COMPLETED SUCCESSFULLY!`.
- **Notice Box**: Congratulatory message acknowledging that all test cases have passed and submission is recorded in tournament archives.
- **Metrics Bar (3 columns)**:
  - `FINAL STATUS`: `SEALED & SUBMITTED` (Emerald)
  - `SUBMISSION REF`: Unique submission ID (e.g. `SUB-94821` in gold font-mono)
  - `RECORDED TIMESTAMP`: Exact submission timestamp
- **Security Release Banner**: `TOURNAMENT CONCLUDED • ALL SECURITY RESTRICTIONS & SHORTCUTS RELEASED`.
- **Institutional Signature**: College and department details.
- **Action Button**: `RETURN TO HOME` button linking to `/`.
- **Logic**: Parse `codathan_completion` from `sessionStorage` and release proctoring locks.
```

---

## 📐 Unified Component Structure

Each page follows this identical JSX layout template:

```tsx
<div className="min-h-screen bg-[#06070a] text-slate-200 flex flex-col justify-center items-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
  {/* Ambient background gold aura */}
  <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#ffd700]/5 rounded-full blur-3xl pointer-events-none" />

  <div className="max-w-4xl mx-auto w-full space-y-6 relative z-10">
    {/* 1. Universal Top Header Card (Member 1 - Team - Member 2) */}
    {team && (
      <div className="ww-card p-4 sm:p-5 rounded-2xl border border-[#c5a059]/35 bg-[#0b0e17]/90 shadow-xl backdrop-blur-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 text-center md:text-left">
          {/* Member 1 (Left) */}
          <div className="flex items-center justify-center md:justify-start">
            {member1 && (
              <div className="p-2.5 px-3.5 rounded-xl bg-[#070912]/90 border border-[#c5a059]/30 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#ffd700]/10 border border-[#ffd700]/40 flex items-center justify-center text-[#ffd700] font-cinzel font-bold text-xs">
                  {member1.isLeader ? <Crown className="w-4 h-4 text-[#ffd700]" /> : "1"}
                </div>
                <div>
                  <div className="font-cinzel font-bold text-xs sm:text-sm text-slate-100 flex items-center gap-1.5">
                    <span>{member1.name}</span>
                    {member1.isLeader && (
                      <span className="text-[10px] text-[#ffd700] px-1.5 py-0.2 bg-[#ffd700]/15 rounded border border-[#ffd700]/40">
                        Leader
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">{member1.registerNumber}</div>
                </div>
              </div>
            )}
          </div>

          {/* Team Center */}
          <div className="text-center px-2">
            <div className="text-[11px] font-mono tracking-widest text-[#c5a059] uppercase font-bold">
              {team.id}
            </div>
            <h2 className="text-xl sm:text-2xl font-cinzel font-extrabold text-[#ffd700] tracking-wider truncate">
              {team.teamName}
            </h2>
            {team.collegeName && (
              <p className="text-[11px] text-slate-400 font-sans truncate max-w-xs mx-auto">
                {team.collegeName}
              </p>
            )}
          </div>

          {/* Member 2 (Right) */}
          <div className="flex items-center justify-center md:justify-end">
            {member2 && (
              <div className="p-2.5 px-3.5 rounded-xl bg-[#070912]/90 border border-[#c5a059]/30 flex items-center gap-3 md:flex-row-reverse md:text-right">
                <div className="w-9 h-9 rounded-full bg-[#ffd700]/10 border border-[#ffd700]/40 flex items-center justify-center text-[#ffd700] font-cinzel font-bold text-xs">
                  2
                </div>
                <div>
                  <div className="font-cinzel font-bold text-xs sm:text-sm text-slate-100">
                    {member2.name}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">{member2.registerNumber}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )}

    {/* 2. Central Unified Card */}
    <div className="ww-card p-6 sm:p-10 text-center space-y-6 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
      {/* Icon, Heading, Notice, Metrics, and Action */}
    </div>
  </div>
</div>
```
