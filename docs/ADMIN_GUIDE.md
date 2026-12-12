# ONE DAY INTRACODATHON 2k26 — Complete Admin Control Center Manual

## 1. Overview
The **ONE DAY INTRACODATHON 2k26 Admin Control Center** gives event staff total oversight and real-time control over all competition parameters, scheduling, team sizes, face recognition modes, compiler runtimes, API keys, and security settings.

No critical settings are hardcoded. All settings are persisted on the backend and enforced dynamically across both participant and administrative interfaces.

---

## 2. 25 Working Administrative Modules

### Event & Schedule
1. **Overview (`/admin/dashboard`)**: Real-time telemetry, active team counts, online compiler queue latency, and live metrics.
2. **Event Management (`/admin/event`)**: Live event lifecycle control (Draft, Scheduled, Registration Open/Closed, Ready to Start, Live, Paused, Ended, Cancelled) with safety confirmations.
3. **Event Schedule (`/admin/schedule`)**: Official milestones for registration opening/closing, event start/end, and examination start/end in `Asia/Kolkata` (IST) timezone.
4. **General Settings (`/admin/general-settings`)**: Host institution branding, department convenors, official contact desk numbers, and footer credits.

### Teams & Identity
5. **Registration Settings (`/admin/registration-settings`)**: Instant open/close switches for public registration, deadline enforcements, and capacity management.
6. **Team Configuration (`/admin/team-config`)**: Configure required team member counts (e.g. 2, 3, 4 members). The public registration form dynamically generates the exact number of member inputs.
7. **Participant Management (`/admin/registrations`)**: Review registrations, inspect student photos, approve/reject teams, and export official CSV ledgers.
8. **Face Recognition Settings (`/admin/face-recognition`)**: Global biometric switches (ON/OFF). Modes: Disabled (automatically bypasses camera), Optional, Required for all, or Required with Manual Review.

### Examination & Evaluation
9. **Examination Management (`/admin/examination-settings`)**: Dynamic duration configuration (60, 90, 120, 180 minutes), autosave intervals, and Focus Editor Mode settings.
10. **Question Management (`/admin/questions`)**: Problem statement authoring, memory/time limits, sample cases, and confidential hidden test case configuration.
11. **Watermark Management (`/admin/watermark-settings`)**: Customize diagonal anti-leak watermark opacity, rotation, pattern spacing, and student tracking tokens.
12. **Submission Management (`/admin/submissions`)**: Inspect submitted source code, hidden test results, compiler stdout/stderr, and internal marks.
13. **Evaluation Management (`/admin/evaluation-management`)**: Solution scoring rules and one-click bulk re-evaluation of submissions against updated hidden test suites.

### Engine & Hardware
14. **Compiler Management (`/admin/compiler-management`)**: OnlineCompiler.io concurrency limiter, execution timeouts, C++ and Java toggles, and live diagnostic execution testing.
15. **API Key Management (`/admin/api-keys`)**: Masked key viewer and updater for OnlineCompiler.io, Cloudinary, and admin keys.
16. **Execution Queue (`/admin/execution-queue`)**: Monitor active parallel workers, queue wait times, and pause/resume custom RUN executions.
17. **Session & Device Locks (`/admin/sessions`)**: View active 1-PC hardware bindings and clear device locks with one click to resolve "ALREADY LOGGED IN" blocks for authorized hardware replacements.
18. **Leaderboard Management (`/admin/leaderboard`)**: Confidential organizer-only standings ranked by: 1. 100% Solved, 2. Internal Score, 3. Earliest Submission Timestamp.

### Platform Control & Governance
19. **Notification Broadcast (`/admin/notifications`)**: Dispatch real-time announcements to all teams, approved teams, or currently coding teams.
20. **Website Menu Control (`/admin/menu-management`)**: Toggle top navigation links, reorder menu items, and rename labels.
21. **Feature Switches (`/admin/feature-management`)**: Global feature toggles (Registration, Login, Face Recognition, Examination, C++, Java, Custom Run, Autosave, Final Submit) and emergency Maintenance Mode with customizable public messages.
22. **Security Settings (`/admin/security-settings`)**: Participant session timeouts, admin timeouts, brute-force login attempts, and strict 1-PC enforcement.
23. **System Health (`/admin/system-health`)**: Live telemetry of Cloud Firestore latency, OnlineCompiler API status, and server memory.
24. **Activity Audit Logs (`/admin/activity-logs`)**: Immutable audit logs recording administrator ID, action, module, timestamp, and reason. Exportable to CSV.
25. **Admin User Management (`/admin/admin-users`)**: Manage staff accounts and assign role-based permissions (Super Admin, Event Admin, Registration Admin, Examination Admin, Compiler Admin, Evaluation Admin, Technical Support).

---

## 3. Dynamic Backend Enforcement Highlights

- **Dynamic Team Size**: Setting required members to 2, 3, or 4 instantly updates `/register` to render exactly that number of member cards.
- **Biometric Bypass**: Disabling face recognition in `/admin/face-recognition` immediately updates `/verify` and `/api/face-verify` to waive camera checks and allow direct workspace entry.
- **Language Throttling**: Disabling C++ or Java in `/admin/compiler-management` immediately blocks executions on that language in `/api/compile`.
- **Maintenance Gateway**: Activating Maintenance Mode in `/admin/feature-management` locks public student routes and displays the custom maintenance notice.
