import {
  Team,
  Participant,
  Question,
  Round,
  Submission,
  CodeDraft,
  FaceVerificationRecord,
  MasterEventConfig,
  AuditLog,
  AdminUser,
  Announcement,
  TestCaseResult,
  CopyPasteLog,
  TabSwitchLog,
  RuleSectionItem,
} from "@/types";
import { siteConfig } from "@/config/site";
import { executeCodeOnProvider, setOnlineCompilerKeys } from "./onlinecompiler";
import { executionQueue } from "./execution-queue";
import { db } from "./firebase";
import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  addDoc,
  deleteDoc,
} from "firebase/firestore";
import { DEFAULT_ROUNDS, DEFAULT_QUESTIONS } from "./default-questions";
import { clearSession } from "./session-lock";

export const DEFAULT_RULE_SECTIONS: RuleSectionItem[] = [
  {
    id: 1,
    title: "Team Rules",
    points: [
      "Each team may have a maximum of 2 members.",
      "Only one PC or laptop is permitted per team.",
      "All registered team members must collaborate exclusively on the designated workstation.",
      "Use of extra devices, mobile phones, or outside help (other teams, online sources, or AI tools) is not permitted unless the organizers allow it.",
    ],
  },
  {
    id: 2,
    title: "Contest Structure",
    points: [
      "The codeathon consists of 3 rounds, and each round contains 3 questions.",
      "The organizer will present the problem statement for each question. Teams must read it carefully, understand it, and solve it.",
    ],
  },
  {
    id: 3,
    title: "Question Selection Rules",
    points: [
      "Teams may select any one question from the current round.",
      "Once a question is selected, the team cannot switch to another question until the current one is completed.",
      "A question is complete only when the submitted code passes all test cases.",
    ],
  },
  {
    id: 4,
    title: "Coding Rules",
    points: [
      "Only C++ or Java is permitted. Teams must choose one and write their code in it.",
      "Teams must save their code manually. The organizers are not responsible for any loss of unsaved code.",
    ],
  },
  {
    id: 5,
    title: "Sample Test Cases and Console Rules",
    points: [
      "Each problem page displays Sample Test Cases, divided into two parts: Sample Input and Sample Output.",
      'Each Sample Input has a "Use" button. Clicking it automatically fills that input into the Custom Input (stdin) console, so teams do not need to type it manually.',
      "Teams may also type their own custom input into the Custom Input console to test their code.",
      "After running the code, the result appears in the Output Console. Teams must compare it with the Sample Output shown on the page.",
    ],
  },
  {
    id: 6,
    title: "Submission Rules",
    points: [
      "Teams should submit the code only after the output matches the sample output.",
      "After submission, the system checks the code against hidden test cases in the background.",
      "If all test cases pass, the team may move on to the next question.",
      "If any test case fails, the team cannot move on and must continue working on the same question until it passes.",
    ],
  },
  {
    id: 7,
    title: "Discipline and Fair Play",
    points: [
      "Any malpractice, including copying, sharing code, or tampering with the system, may lead to warning, penalty, or disqualification.",
      "Teams must follow the instructions of the coordinators and volunteers at all times.",
      "The decision of the organizing committee and judges is final and binding.",
    ],
  },
];

// Helper to remove undefined fields which Firestore rejects
function cleanForFirestore<T>(data: T): any {
  return JSON.parse(JSON.stringify(data));
}

// Default Master Configuration
const defaultMasterConfig: MasterEventConfig = {
  event: {
    name: "ONE DAY INTRACODATHON 2k26",
    description: "One Day IntraCodathon Coding Championship",
    date: "2026-12-10",
    registrationOpenAt: "2026-11-01T09:00:00",
    registrationCloseAt: "2026-12-09T18:00:00",
    eventStartAt: "2026-12-10T10:00:00",
    eventEndAt: "2026-12-10T14:00:00",
    examStartAt: "2026-12-10T10:30:00",
    examEndAt: "2026-12-10T12:30:00",
    durationMinutes: 120,
    timezone: "Asia/Kolkata (IST)",
    status: "ready_to_start",
  },
  team: {
    minMembers: 2,
    maxMembers: 2,
    requiredMembers: 2,
    leaderRequired: true,
    allowRegistrationWithFewer: false,
    allowEditsAfterSubmission: false,
    allowMemberReplacement: false,
    allowTeamDeletion: true,
  },
  faceRecognition: {
    enabled: true,
    mode: "required",
    requireAllMembers: true,
    requireLiveness: true,
    enableManualReview: true,
    enableAdminOverride: true,
    minConfidenceThreshold: 52.0,
    provider: "Official Biometric Neural Embedding Service",
  },
  examination: {
    title: "ONE DAY INTRACODATHON 2k26 Grand Finals",
    description: "Algorithmic Problem Solving & Optimization Network",
    durationMinutes: 120,
    allowCodeEditingAfterSubmit: false,
    allowMultipleCustomRun: true,
    allowQuestionViewing: true,
    enableFocusEditorMode: true,
    enableAutosave: true,
    autosaveIntervalSeconds: 1.5,
    enableCustomInput: true,
    supportedLanguages: ["cpp", "java"],
    instructions:
      "1. Exactly 2 members collaborate on 1 PC.\n2. Server-authoritative timer.\n3. Leader-only final submit.",
  },
  compiler: {
    provider: "OnlineCompiler.io (Official Piston Execution Engine)",
    enabled: true,
    cppEnabled: true,
    javaEnabled: true,
    executionTimeoutMs: 8000,
    maxConcurrency: 6,
    rateLimitSeconds: 1.5,
    sourceCodeSizeLimitKb: 64,
    customInputSizeLimitKb: 16,
  },
  apiKeys: {
    onlineCompilerKeys: [
      process.env.ONLINECOMPILER_API_KEY || "a6ed2c1539a350079a242c2c2deecc36",
    ],
    onlineCompilerKeysMasked: [
      "a6ed2c15••••••••••••••••••••••••deecc36",
    ],
    onlineCompilerKeyMasked: "a6ed2c15••••••••••••••••••••••••deecc36",
    onlineCompilerUrl: "https://api.onlinecompiler.io/api/v2/piston/execute",
    activeKeyIndex: 0,
    adminSecretKeyMasked: "admin••••",
    lastTested: Date.now(),
    lastTestStatus: "success",
  },
  watermark: {
    enabled: false,
    opacity: 0,
    fontSize: 14,
    rotationDeg: -25,
    patternSpacing: 220,
    showParticipantId: false,
    showTeamId: false,
    showSessionId: false,
    showTimestamp: false,
    antiAiMode: "benchmark_refusal",
    promptTemplate: "",
    tamperProtection: false,
    logTampering: false,
  },
  menus: [
    { id: "m-home", label: "Home", href: "/", enabled: true, order: 1 },
    { id: "m-reg", label: "Register Team", href: "/register", enabled: true, order: 2 },
    { id: "m-login", label: "Team Login", href: "/login", enabled: true, order: 3 },
    { id: "m-admin", label: "Admin Portal", href: "/admin/dashboard", enabled: false, order: 4 },
  ],
  features: {
    registration: true,
    teamLogin: true,
    faceRecognition: true,
    cameraAccess: true,
    examination: true,
    questionViewing: true,
    focusEditorMode: true,
    cppCompiler: true,
    javaCompiler: true,
    customRun: true,
    autosave: true,
    finalSubmission: true,
    watermark: false,
    leaderboard: true,
    participantNotifications: true,
    maintenanceMode: false,
    maintenanceMessage: "The ONE DAY INTRACODATHON 2k26 Portal is undergoing scheduled server updates. Please stand by.",
  },
  announcements: [],
  security: {
    sessionTimeoutMinutes: 240,
    onePcLockStrict: true,
    maxLoginAttempts: 5,
    enableAuditLogs: true,
    adminSessionTimeoutMinutes: 120,
  },
  general: {
    eventName: "ONE DAY INTRACODATHON 2k26",
    institutionName: "Ayya Nadar Janaki Ammal College (Autonomous)",
    departmentName: "Department of Computer Applications (MCA)",
    location: "Sivakasi - 626124, Tamil Nadu, India",
    contactEmail: "mca.codathan@anjac.ac.in",
    contactPhone: "+91 98421 55678",
    convenorName: "Dr. P. Murugesan, Head & Associate Professor",
    footerText: "© 2026 Department of Computer Applications, ANJAC. All rights reserved.",
    timezone: "Asia/Kolkata (IST)",

    // Hero Section Defaults
    heroBadge: "✦ ONE DAY INTRACODATHON ✦",
    eventDateString: "DECEMBER 10, 2026 • 120 MINUTES",
    countdownTargetIso: "2026-12-10T09:30:00+05:30",
    heroDescription:
      "Welcome to the official ONE DAY INTRACODATHON 2k26 examination and competitive programming arena. Two-member teams battle on a single computer under strict live biometric scrutiny.",
    countdownTitle: "✦ THE GREAT TOURNAMENT COMMENCES IN ✦",

    // Quick Stats Defaults
    statDuration: "120",
    statDurationUnit: "MINUTES",
    statDurationLabel: "Competition Duration",
    statTeamSize: "2",
    statTeamSizeUnit: "MEMBERS",
    statTeamSizeLabel: "Exact Team Size",
    statDevice: "1",
    statDeviceUnit: "PC / LAPTOP",
    statDeviceLabel: "Strict Shared Device",
    statTeamsCount: "34+",
    statTeamsLabel: "Collegiate Contenders",

    // Master Features Defaults
    featuresBadge: "COMPETITION BLUEPRINT",
    featuresTitle: "Master Tournament Features",
    featuresSubtitle:
      "Engineered exclusively for fair, synchronized, and tamper-proof intra-collegiate competitive programming.",
    features: [
      {
        title: "Team of Exactly 2",
        desc: "Strict 2-member collegiate collaboration. One designated team leader submits the solution.",
        enforced: true,
      },
      {
        title: "One Computer Rule",
        desc: "All two members share one single PC or laptop. Single-device integrity strictly enforced.",
        enforced: true,
      },
      {
        title: "120-Minute Arena",
        desc: "Synchronized server-authoritative timer with continuous live autosave protection.",
        enforced: true,
      },
      {
        title: "Secure Team Authentication",
        desc: "Single-device session lock with collegiate credential validation.",
        enforced: true,
      },
      {
        title: "C++ & Java Execution",
        desc: "High-performance code execution powered by verified OnlineCompiler integration.",
        enforced: false,
      },
      {
        title: "Hidden Test Evaluation",
        desc: "Final algorithmic ranking evaluated against hidden test suites on the secure backend.",
        enforced: false,
      },
    ],

    // Rules & Decree Defaults
    rulesBadge: "✦ CODING EXAMINATION DECREES ✦",
    rulesTitle: "Rules & Protocols",
    decreeTitle: "Decree of Examination Integrity",
    decreeSubtitle: "AYYA NADAR JANAKI AMMAL COLLEGE • SIVAKASI",
    rulesList: [
      "1. Team Rules: Each team may have a maximum of 2 members. Only one PC or laptop is permitted per team. All registered team members must collaborate exclusively on the designated workstation. Use of extra devices, mobile phones, or outside help (other teams, online sources, or AI tools) is not permitted unless the organizers allow it.",
      "2. Contest Structure: The codeathon consists of 3 rounds, and each round contains 3 questions. The organizer will present the problem statement for each question. Teams must read it carefully, understand it, and solve it.",
      "3. Question Selection Rules: Teams may select any one question from the current round. Once a question is selected, the team cannot switch to another question until the current one is completed. A question is complete only when the submitted code passes all test cases.",
      "4. Coding Rules: Only C++ or Java is permitted. Teams must choose one and write their code in it. Teams must save their code manually. The organizers are not responsible for any loss of unsaved code.",
      "5. Sample Test Cases and Console Rules: Each problem page displays Sample Test Cases (Sample Input and Sample Output). Each Sample Input has a 'Use' button that automatically fills that input into Custom Input (stdin). Teams may also type custom input. After running code, compare Output Console with Sample Output.",
      "6. Submission Rules: Teams should submit the code only after output matches sample output. After submission, system evaluates code against hidden test cases. If all test cases pass, team moves to next question. If any test case fails, team must continue on the same question.",
      "7. Discipline and Fair Play: Any malpractice, copying, sharing code, or system tampering leads to warning, penalty, or disqualification. Teams must follow instructions of coordinators and volunteers. Decisions of organizing committee and judges are final and binding.",
    ],
    rulesSections: DEFAULT_RULE_SECTIONS,
    decreeSealText: "SEALED BY ORDER OF THE COMPETITION JURY",
    mascotLeft: {
      name: "Tournament Guide",
      quote: "Courage, logic, and clean syntax conquer all.",
    },
    mascotRight: {
      name: "Arena Guide",
      quote: "Study the test constraints; optimize every loop!",
    },

    // Arena Ready CTA
    ctaBadge: "ARENA READY",
    ctaTitle: "Are You Ready for ONE DAY INTRACODATHON 2k26?",
    ctaSubtitle:
      "Ensure your 2-member squad is registered and ready to enter the live arena.",

    // Footer Decrees
    footerDecrees: [
      "Exactly 2 members per team",
      "Strict 1 PC / Laptop per team",
      "120-minute server countdown",
      "Team credential authentication",
      "Leader-only final submission",
    ],
  },
  adminUsers: [
    {
      id: "usr-main-admin",
      name: "Main Administrator",
      email: "softtech.admin.st@gmail.com",
      password: "Password123!",
      role: "Super Admin",
      allowedNavs: ["*"],
      isActive: true,
      createdAt: Date.now() - 86400000 * 30,
      lastLogin: Date.now(),
    },
    {
      id: "usr-question-lead",
      name: "Question & Algorithm Lead",
      email: "questions.lead@anjac.ac.in",
      password: "Password123!",
      role: "Question Manager",
      allowedNavs: ["/admin/dashboard", "/admin/questions", "/admin/rounds", "/admin/testcase-results"],
      isActive: true,
      createdAt: Date.now() - 86400000 * 20,
    },
    {
      id: "usr-event-coordinator",
      name: "Event & Timer Coordinator",
      email: "event.coordinator@anjac.ac.in",
      password: "Password123!",
      role: "Event Admin",
      allowedNavs: ["/admin/dashboard", "/admin/event", "/admin/timer-settings", "/admin/notifications"],
      isActive: true,
      createdAt: Date.now() - 86400000 * 15,
    },
    {
      id: "usr-proctor-invigilator",
      name: "Lab Proctor / Invigilator",
      email: "proctor.lab@anjac.ac.in",
      password: "Password123!",
      role: "Proctor / Lab Invigilator",
      allowedNavs: ["/admin/dashboard", "/admin/copy-paste", "/admin/tab-switching", "/admin/sessions"],
      isActive: true,
      createdAt: Date.now() - 86400000 * 10,
    },
  ],
  timerSettings: {
    totalEventMinutes: 0,
    perQuestionMinutes: 0,
    enablePerQuestionTimer: true,
    strictRoundLocking: true,
    strictQuestionLocking: true,
    autoSubmitOnQuestionExpiry: true,
  },
};

// Official competition rounds & questions (loaded dynamically from Firebase Firestore)
export const defaultRounds: Round[] = [];
export const defaultQuestions: Question[] = [];

interface DataStore {
  config: MasterEventConfig;
  teams: Map<string, Team>;
  rounds: Map<string, Round>;
  questions: Map<string, Question>;
  drafts: Map<string, CodeDraft>;
  submissions: Map<string, Submission>;
  testCaseRuns: Map<string, Submission>;
  verifications: Map<string, FaceVerificationRecord[]>;
  copyPasteLogs: CopyPasteLog[];
  tabSwitchLogs: TabSwitchLog[];
  auditLogs: AuditLog[];
}

const globalForStore = globalThis as unknown as { appStore: DataStore; hasInitializedFirestore?: boolean };
export const appStore: DataStore = {
  config: defaultMasterConfig,
  teams: new Map<string, Team>(),
  rounds: new Map<string, Round>(),
  questions: new Map<string, Question>(),
  drafts: new Map<string, CodeDraft>(),
  submissions: new Map<string, Submission>(),
  testCaseRuns: new Map<string, Submission>(),
  verifications: new Map<string, FaceVerificationRecord[]>(),
  copyPasteLogs: [],
  tabSwitchLogs: [],
  auditLogs: [],
};
globalForStore.appStore = appStore;

function mergeMasterConfig(base: MasterEventConfig, remote: Partial<MasterEventConfig>): MasterEventConfig {
  const mergedFeatures = {
    ...base.features,
    ...(remote.features || {}),
    maintenanceMessage: (
      remote.features?.maintenanceMessage ||
      base.features?.maintenanceMessage ||
      ""
    )
      .replace(/2K27/g, "2k26")
      .replace(/2027/g, "2026"),
  };

  const mergedFaceRecognition = {
    ...base.faceRecognition,
    ...(remote.faceRecognition || {}),
  };
  // Harmonize face recognition with feature toggle
  if (mergedFeatures.faceRecognition === false) {
    mergedFaceRecognition.enabled = false;
    mergedFaceRecognition.mode = "disabled";
  } else if (remote.faceRecognition && (remote.faceRecognition.enabled === false || remote.faceRecognition.mode === "disabled")) {
    mergedFeatures.faceRecognition = false;
  }

  const mergedCompiler = {
    ...base.compiler,
    ...(remote.compiler || {}),
  };
  if (typeof mergedFeatures.cppCompiler === "boolean") {
    mergedCompiler.cppEnabled = mergedFeatures.cppCompiler;
  }
  if (typeof mergedFeatures.javaCompiler === "boolean") {
    mergedCompiler.javaEnabled = mergedFeatures.javaCompiler;
  }

  const mergedWatermark = {
    ...base.watermark,
    ...(remote.watermark || {}),
  };
  if (typeof mergedFeatures.watermark === "boolean") {
    mergedWatermark.enabled = mergedFeatures.watermark;
  }

  return {
    ...base,
    ...remote,
    event: { ...base.event, ...(remote.event || {}) },
    team: { ...base.team, ...(remote.team || {}) },
    faceRecognition: mergedFaceRecognition,
    examination: { ...base.examination, ...(remote.examination || {}) },
    compiler: mergedCompiler,
    apiKeys: { ...base.apiKeys, ...(remote.apiKeys || {}) },
    watermark: mergedWatermark,
    features: mergedFeatures,
    security: { ...base.security, ...(remote.security || {}) },
    general: {
      ...base.general,
      ...(remote.general || {}),
      eventName: (remote.general?.eventName || base.general?.eventName || "")
        .replace(/2K27/g, "2k26")
        .replace(/2027/g, "2026"),
      footerText: (remote.general?.footerText || base.general?.footerText || "")
        .replace(/2K27/g, "2k26")
        .replace(/2027/g, "2026"),
      heroDescription: (
        remote.general?.heroDescription ||
        base.general?.heroDescription ||
        ""
      )
        .replace(/2K27/g, "2k26")
        .replace(/2027/g, "2026"),
      rulesSections: (
        Array.isArray(remote.general?.rulesSections) && remote.general.rulesSections.length > 0
          ? remote.general.rulesSections
          : base.general?.rulesSections
      ),
    },
    timerSettings: {
      enablePerQuestionTimer: true,
      strictRoundLocking: true,
      strictQuestionLocking: true,
      autoSubmitOnQuestionExpiry: true,
      ...(base.timerSettings || {}),
      ...(remote.timerSettings || {}),
      totalEventMinutes: Number(remote.timerSettings?.totalEventMinutes || remote.event?.durationMinutes || base.timerSettings?.totalEventMinutes || 0),
      perQuestionMinutes: Number(remote.timerSettings?.perQuestionMinutes || base.timerSettings?.perQuestionMinutes || 0),
    },
    menus: Array.isArray(remote.menus)
      ? remote.menus
      : remote.menus && typeof remote.menus === "object"
      ? (Object.values(remote.menus) as any)
      : base.menus,
    announcements: Array.isArray(remote.announcements)
      ? remote.announcements
      : remote.announcements && typeof remote.announcements === "object"
      ? (Object.values(remote.announcements) as any)
      : base.announcements,
    adminUsers: Array.isArray(remote.adminUsers)
      ? remote.adminUsers
      : remote.adminUsers && typeof remote.adminUsers === "object"
      ? (Object.values(remote.adminUsers) as any)
      : base.adminUsers,
  };
}

// Config helpers
export function getMasterConfig(): MasterEventConfig {
  if (db && !globalForStore.hasInitializedFirestore) {
    globalForStore.hasInitializedFirestore = true;
    // Async background sync from Firestore
    getDoc(doc(db, "config", "master"))
      .then((snap) => {
        if (snap.exists()) {
          const remoteData = snap.data() as Partial<MasterEventConfig>;
          appStore.config = mergeMasterConfig(defaultMasterConfig, remoteData);
        } else {
          // Seed master config into Firestore
          setDoc(doc(db, "config", "master"), cleanForFirestore(appStore.config), { merge: true }).catch(() => {});
        }
      })
      .catch(() => {});

    // Sync teams from Firestore
    getDocs(collection(db, "teams"))
      .then((snapshot) => {
        snapshot.forEach((docSnap) => {
          const t = docSnap.data() as Team;
          if (t && t.id) {
            appStore.teams.set(t.id, t);
          }
        });
      })
      .catch(() => {});
  }
  if (!Array.isArray(appStore.config.announcements)) {
    if (appStore.config.announcements && typeof appStore.config.announcements === "object") {
      appStore.config.announcements = Object.values(appStore.config.announcements);
    } else {
      appStore.config.announcements = [];
    }
  }

  // Synchronize in-memory compiler API keys with the failover array
  if (appStore.config.apiKeys?.onlineCompilerKeys) {
    setOnlineCompilerKeys(appStore.config.apiKeys.onlineCompilerKeys);
  }
  return appStore.config;
}

// High-concurrency in-memory cache timestamps (prevents Firestore connection exhaustion when 200+ clients poll)
let configCacheTimestamp = 0;
const CONFIG_CACHE_TTL_MS = 2500;
const teamCacheTimestamps = new Map<string, number>();
const TEAM_CACHE_TTL_MS = 3000;
let announcementsCacheTimestamp = 0;
const LOGS_CACHE_TTL_MS = 3000;
let copyPasteCacheTimestamp = 0;
let tabSwitchCacheTimestamp = 0;
let questionsCacheTimestamp = 0;
let roundsCacheTimestamp = 0;
const STATIC_DATA_CACHE_TTL_MS = 5000;

export async function getMasterConfigAsync(): Promise<MasterEventConfig> {
  const now = Date.now();
  if (db && (!configCacheTimestamp || now - configCacheTimestamp > CONFIG_CACHE_TTL_MS)) {
    try {
      const snap = await getDoc(doc(db, "config", "master"));
      if (snap.exists()) {
        const remoteData = snap.data() as Partial<MasterEventConfig>;
        appStore.config = mergeMasterConfig(defaultMasterConfig, remoteData);
      }
      configCacheTimestamp = now;
    } catch (e) {
      console.error("Firestore getMasterConfigAsync error:", e);
    }
  }

  // Normalize all legacy NL- / NATIONAL LEVEL prefixes to ONE DAY INTRACODATHON
  const normalizeNl = (s?: string): string =>
    s
      ? s
          .replace(/\bNL\s*[-\s]\s*(?:DEBUGGING|CODATHON|CODATHAN)\b/gi, "ONE DAY INTRACODATHON")
          .replace(/\bNL\s*-\s*/gi, "ONE DAY INTRACODATHON ")
          .replace(/\bNL\s+/gi, "ONE DAY INTRACODATHON ")
          .replace(/\bNATIONAL\s+LEVEL\s+(?:DEBUGGING|CODATHON|CODATHAN)\b/gi, "ONE DAY INTRACODATHON")
          .replace(/\bNATIONAL\s+LEVEL\b/gi, "ONE DAY INTRACODATHON")
      : "";

  if (appStore.config.general) {
    if (appStore.config.general.eventName) {
      appStore.config.general.eventName = normalizeNl(appStore.config.general.eventName) || "ONE DAY INTRACODATHON 2k26";
    }
    if (appStore.config.general.heroDescription) {
      appStore.config.general.heroDescription = normalizeNl(appStore.config.general.heroDescription);
    }
    if (appStore.config.general.ctaTitle) {
      appStore.config.general.ctaTitle = normalizeNl(appStore.config.general.ctaTitle);
    }
    if (
      !appStore.config.general.rulesBadge ||
      appStore.config.general.rulesBadge.includes("CODE OF CONDUCT") ||
      appStore.config.general.rulesBadge === "RULES & PROTOCOLS"
    ) {
      appStore.config.general.rulesBadge = "✦ CODING EXAMINATION DECREES ✦";
      appStore.config.general.rulesTitle = "Rules & Protocols";
      if (db) {
        setDoc(
          doc(db, "config", "master"),
          { general: { rulesBadge: "✦ CODING EXAMINATION DECREES ✦", rulesTitle: "Rules & Protocols" } },
          { merge: true }
        ).catch(() => {});
      }
    }
  }
  if (appStore.config.event?.name) {
    appStore.config.event.name = normalizeNl(appStore.config.event.name) || "ONE DAY INTRACODATHON 2k26";
  }
  if (appStore.config.examination?.title) {
    appStore.config.examination.title = normalizeNl(appStore.config.examination.title) || "ONE DAY INTRACODATHON 2k26 Grand Finals";
  }

  if (!Array.isArray(appStore.config.announcements)) {
    if (appStore.config.announcements && typeof appStore.config.announcements === "object") {
      appStore.config.announcements = Object.values(appStore.config.announcements);
    } else {
      appStore.config.announcements = [];
    }
  }

  // Synchronize in-memory compiler API keys with the failover array
  if (appStore.config.apiKeys?.onlineCompilerKeys) {
    setOnlineCompilerKeys(appStore.config.apiKeys.onlineCompilerKeys);
  }
  return appStore.config;
}

export function updateMasterConfig(
  partial: Partial<MasterEventConfig>,
  adminId: string = "super-admin",
  adminName: string = "Administrator",
  reason?: string
): MasterEventConfig {
  configCacheTimestamp = Date.now();
  for (const key of Object.keys(partial) as (keyof MasterEventConfig)[]) {
    if (partial[key] !== undefined) {
      const prev = JSON.stringify(appStore.config[key]);
      if (Array.isArray(partial[key])) {
        appStore.config[key] = [...(partial[key] as any)] as any;
      } else if (typeof partial[key] === "object" && partial[key] !== null) {
        appStore.config[key] = { ...appStore.config[key], ...(partial[key] as any) };
      } else {
        appStore.config[key] = partial[key] as any;
      }
      const next = JSON.stringify(appStore.config[key]);

      // Record audit log
      recordAuditLog({
        adminId,
        adminName,
        action: `Update ${String(key)}`,
        module: String(key),
        previousValue: prev,
        newValue: next,
        reason: reason || "Administrative update via Control Center",
      });
    }
  }

  // Ensure announcements is strictly an array
  if (!Array.isArray(appStore.config.announcements)) {
    if (appStore.config.announcements && typeof appStore.config.announcements === "object") {
      appStore.config.announcements = Object.values(appStore.config.announcements);
    } else {
      appStore.config.announcements = [];
    }
  }

  // Synchronize in-memory compiler API keys with the failover array
  if (appStore.config.apiKeys?.onlineCompilerKeys) {
    setOnlineCompilerKeys(appStore.config.apiKeys.onlineCompilerKeys);
  }

  // Persist directly to Firebase Firestore
  if (db) {
    setDoc(doc(db, "config", "master"), cleanForFirestore(appStore.config), { merge: true }).catch((err) =>
      console.error("Failed to persist config to Firestore:", err)
    );
    if (appStore.config.general?.rulesSections) {
      setDoc(
        doc(db, "rules", "contest_rules"),
        {
          sections: appStore.config.general.rulesSections,
          updatedAt: new Date().toISOString(),
          updatedBy: adminName,
        },
        { merge: true }
      ).catch((err) => console.error("Failed to persist rules to Firestore:", err));
    }
  }

  return appStore.config;
}

// Contest Rules management in Firebase Firestore
export async function getContestRulesAsync(): Promise<RuleSectionItem[]> {
  if (db) {
    try {
      // 1. Fetch from dedicated Firestore rules document
      const rulesDoc = await getDoc(doc(db, "rules", "contest_rules"));
      if (rulesDoc.exists()) {
        const data = rulesDoc.data();
        if (Array.isArray(data?.sections) && data.sections.length > 0) {
          return data.sections as RuleSectionItem[];
        }
      }

      // 2. Fetch from master config in Firestore
      const masterDoc = await getDoc(doc(db, "config", "master"));
      if (masterDoc.exists()) {
        const mData = masterDoc.data() as Partial<MasterEventConfig>;
        if (Array.isArray(mData?.general?.rulesSections) && mData.general.rulesSections.length > 0) {
          return mData.general.rulesSections as RuleSectionItem[];
        }
      }

      // 3. First time seeding to Firebase Firestore
      await setDoc(
        doc(db, "rules", "contest_rules"),
        {
          sections: cleanForFirestore(DEFAULT_RULE_SECTIONS),
          updatedAt: Date.now(),
        },
        { merge: true }
      );

      await setDoc(
        doc(db, "config", "master"),
        {
          general: {
            rulesSections: cleanForFirestore(DEFAULT_RULE_SECTIONS),
          },
        },
        { merge: true }
      );
    } catch (e) {
      console.error("Firestore getContestRulesAsync error:", e);
    }
  }

  return appStore.config.general?.rulesSections || DEFAULT_RULE_SECTIONS;
}

export async function saveContestRulesAsync(sections: RuleSectionItem[]): Promise<void> {
  if (!appStore.config.general) {
    appStore.config.general = defaultMasterConfig.general;
  }
  appStore.config.general.rulesSections = sections;

  if (db) {
    try {
      await Promise.all([
        setDoc(
          doc(db, "rules", "contest_rules"),
          {
            sections: cleanForFirestore(sections),
            updatedAt: Date.now(),
          },
          { merge: true }
        ),
        setDoc(
          doc(db, "config", "master"),
          {
            general: {
              rulesSections: cleanForFirestore(sections),
            },
          },
          { merge: true }
        ),
      ]);
    } catch (err) {
      console.error("Failed to save rules to Firestore:", err);
    }
  }
}

// Audit Logs
export function recordAuditLog(log: Omit<AuditLog, "id" | "timestamp">): void {
  const newLog: AuditLog = {
    id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: Date.now(),
    ...log,
  };
  appStore.auditLogs.unshift(newLog);
  if (appStore.auditLogs.length > 500) appStore.auditLogs.pop();

  // Persist audit log to Firebase Firestore
  if (db) {
    addDoc(collection(db, "auditLogs"), cleanForFirestore(newLog)).catch(() => {});
  }
}

export function getAuditLogs(): AuditLog[] {
  return appStore.auditLogs;
}

// Team helpers
export function getTeam(teamId: string): Team | undefined {
  if (db && !appStore.teams.has(teamId)) {
    // Attempt async fetch into cache
    getDoc(doc(db, "teams", teamId))
      .then((snap) => {
        if (snap.exists()) {
          const t = snap.data() as Team;
          appStore.teams.set(teamId, t);
        }
      })
      .catch(() => {});
  }
  return appStore.teams.get(teamId);
}

export async function getTeamAsync(teamId: string): Promise<Team | undefined> {
  const now = Date.now();
  const lastFetched = teamCacheTimestamps.get(teamId) || 0;
  if (db && (!appStore.teams.has(teamId) || now - lastFetched > TEAM_CACHE_TTL_MS)) {
    try {
      const snap = await getDoc(doc(db, "teams", teamId));
      if (snap.exists()) {
        const t = snap.data() as Team;
        appStore.teams.set(teamId, t);
        teamCacheTimestamps.set(teamId, now);
        return t;
      }
    } catch (e) {
      console.error("Firestore getTeamAsync error:", e);
    }
  }
  return appStore.teams.get(teamId);
}

export function saveTeam(team: Team): void {
  appStore.teams.set(team.id, team);
  teamCacheTimestamps.set(team.id, Date.now());

  // Persist team directly to Firebase Firestore
  if (db) {
    const dataToSave = cleanForFirestore({
      ...team,
      activeQuestionId: team.activeQuestionId || "",
      activeQuestionStartedAt: team.activeQuestionStartedAt || 0,
      activeQuestionDeadlineAt: team.activeQuestionDeadlineAt || 0,
      completedQuestionIds: team.completedQuestionIds || [],
    });
    setDoc(doc(db, "teams", team.id), dataToSave, { merge: true }).catch((err) =>
      console.error("Failed to persist team to Firestore:", err)
    );
  }
}

export async function saveTeamAsync(team: Team): Promise<void> {
  appStore.teams.set(team.id, team);
  teamCacheTimestamps.set(team.id, Date.now());

  if (db) {
    try {
      const dataToSave = cleanForFirestore({
        ...team,
        activeQuestionId: team.activeQuestionId || "",
        activeQuestionStartedAt: team.activeQuestionStartedAt || 0,
        activeQuestionDeadlineAt: team.activeQuestionDeadlineAt || 0,
        completedQuestionIds: team.completedQuestionIds || [],
      });
      await setDoc(doc(db, "teams", team.id), dataToSave, { merge: true });
    } catch (err) {
      console.error("Failed to persist team to Firestore:", err);
      throw err;
    }
  }
}

export async function deleteTeamAsync(teamId: string): Promise<void> {
  appStore.teams.delete(teamId);
  teamCacheTimestamps.delete(teamId);
  if (db) {
    try {
      await deleteDoc(doc(db, "teams", teamId));
    } catch (err) {
      console.error("Failed to delete team in Firestore:", err);
    }
  }
}

export function getAllTeams(): Team[] {
  if (db) {
    // Keep in-memory cache synchronized with Firestore
    getDocs(collection(db, "teams"))
      .then((snapshot) => {
        snapshot.forEach((docSnap) => {
          const t = docSnap.data() as Team;
          if (t && t.id) {
            appStore.teams.set(t.id, t);
          }
        });
      })
      .catch(() => {});
  }
  return Array.from(appStore.teams.values()).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getAllTeamsAsync(): Promise<Team[]> {
  if (db) {
    try {
      const snapshot = await getDocs(collection(db, "teams"));
      snapshot.forEach((docSnap) => {
        const t = docSnap.data() as Team;
        if (t && t.id) {
          appStore.teams.set(t.id, t);
        }
      });
    } catch (e) {
      console.error("Firestore getAllTeamsAsync error:", e);
    }
  }
  return Array.from(appStore.teams.values()).sort((a, b) => b.createdAt - a.createdAt);
}

// Question helpers (Full CRUD persisted directly in Firebase Firestore)
export function getActiveQuestion(): Question | undefined {
  const published = Array.from(appStore.questions.values()).find((q) => q.published);
  return published || Array.from(appStore.questions.values())[0];
}

export async function getAllQuestionsAsync(): Promise<Question[]> {
  const now = Date.now();
  if (db && (!questionsCacheTimestamp || now - questionsCacheTimestamp > STATIC_DATA_CACHE_TTL_MS)) {
    try {
      const snap = await getDocs(collection(db, "questions"));
      const fresh = new Map<string, Question>();
      if (snap.size > 0) {
        for (const docSnap of snap.docs) {
          const q = docSnap.data() as Question;
          if (q && q.id) {
            fresh.set(q.id, q);
          }
        }
      }
      appStore.questions = fresh;
      questionsCacheTimestamp = now;
    } catch (e) {
      console.error("Firestore getAllQuestionsAsync error:", e);
    }
  }
  return Array.from(appStore.questions.values()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

export async function getActiveQuestionAsync(): Promise<Question | undefined> {
  const all = await getAllQuestionsAsync();
  const published = all.find((q) => q.published);
  return published || all[0];
}

export async function getQuestionByIdAsync(id?: string): Promise<Question | undefined> {
  if (!id) return undefined;
  const all = await getAllQuestionsAsync();
  return all.find((q) => q.id === id);
}

export async function getPublishedQuestionsAsync(): Promise<Question[]> {
  const all = await getAllQuestionsAsync();
  const published = all.filter((q) => q.published);
  return published.length > 0 ? published : all;
}

export async function saveQuestionAsync(q: Question): Promise<void> {
  appStore.questions.set(q.id, q);
  questionsCacheTimestamp = Date.now();
  if (db) {
    try {
      await setDoc(doc(db, "questions", q.id), cleanForFirestore(q), { merge: true });
    } catch (err) {
      console.error("Failed to persist question to Firestore:", err);
      throw err;
    }
  }
}

export async function deleteQuestionAsync(id: string): Promise<void> {
  appStore.questions.delete(id);
  questionsCacheTimestamp = Date.now();
  if (db) {
    try {
      await deleteDoc(doc(db, "questions", id));
    } catch (err) {
      console.error("Failed to delete question from Firestore:", err);
      throw err;
    }
  }
}

export function getQuestionForParticipant(question: Question): Omit<Question, "hiddenTestCases"> {
  const { hiddenTestCases, ...safeQuestion } = question;
  return safeQuestion;
}

// Round helpers (Persisted in Firebase Firestore)
export async function getAllRoundsAsync(): Promise<Round[]> {
  const now = Date.now();
  if (db && (!roundsCacheTimestamp || now - roundsCacheTimestamp > STATIC_DATA_CACHE_TTL_MS)) {
    try {
      const snap = await getDocs(collection(db, "rounds"));
      const freshRounds = new Map<string, Round>();
      if (snap.size > 0) {
        for (const docSnap of snap.docs) {
          const r = docSnap.data() as Round;
          if (r && r.id) {
            freshRounds.set(r.id, r);
          }
        }
      }
      appStore.rounds = freshRounds;
      roundsCacheTimestamp = now;
    } catch (e) {
      console.error("Firestore getAllRoundsAsync error:", e);
    }
  }
  return Array.from(appStore.rounds.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
}

export async function saveRoundAsync(round: Round): Promise<void> {
  appStore.rounds.set(round.id, round);
  roundsCacheTimestamp = Date.now();
  if (db) {
    try {
      await setDoc(doc(db, "rounds", round.id), cleanForFirestore(round), { merge: true });
    } catch (err) {
      console.error("Failed to persist round to Firestore:", err);
      throw err;
    }
  }
}

export async function deleteRoundAsync(id: string): Promise<void> {
  appStore.rounds.delete(id);
  roundsCacheTimestamp = Date.now();
  if (db) {
    try {
      await deleteDoc(doc(db, "rounds", id));
    } catch (err) {
      console.error("Failed to delete round from Firestore:", err);
      throw err;
    }
  }
}

// Announcements / Notifications helpers (Full CRUD persisted directly in Firebase Firestore)
export async function getAllAnnouncementsAsync(): Promise<Announcement[]> {
  const now = Date.now();
  if (db && (!announcementsCacheTimestamp || now - announcementsCacheTimestamp > LOGS_CACHE_TTL_MS)) {
    try {
      // Fetch directly from dedicated 'announcements' Firestore collection (single source of truth)
      const snap = await getDocs(collection(db, "announcements"));
      const list: Announcement[] = [];
      for (const docSnap of snap.docs) {
        const ann = docSnap.data() as Announcement;
        if (ann && (ann.id || docSnap.id)) {
          const finalId = ann.id || docSnap.id;
          list.push({ ...ann, id: finalId });
        }
      }
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      appStore.config.announcements = list;
      announcementsCacheTimestamp = now;
      return list;
    } catch (e) {
      console.error("Firestore getAllAnnouncementsAsync error:", e);
    }
  }

  const current = Array.isArray(appStore.config.announcements) ? appStore.config.announcements : [];
  return [...current].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveAnnouncementAsync(ann: Announcement): Promise<void> {
  const annId = ann.id || `ann-${Date.now()}`;
  const cleaned = cleanForFirestore({ ...ann, id: annId });

  // 1. Save directly to dedicated 'announcements' Firestore collection
  if (db) {
    try {
      await setDoc(doc(db, "announcements", annId), cleaned, { merge: true });
    } catch (err) {
      console.error("Failed to save announcement in Firestore collection:", err);
    }
  }

  // 2. Update in-memory appStore
  const current = Array.isArray(appStore.config.announcements) ? appStore.config.announcements : [];
  const idx = current.findIndex((a) => a.id === annId);
  if (idx >= 0) {
    current[idx] = { ...current[idx], ...ann, id: annId };
  } else {
    current.unshift({ ...ann, id: annId });
  }
  appStore.config.announcements = current;

  // 3. Sync to config/master in Firestore
  if (db) {
    try {
      await setDoc(doc(db, "config", "master"), cleanForFirestore(appStore.config), { merge: true });
    } catch (err) {
      console.error("Failed to sync announcements to config/master:", err);
    }
  }
}

export async function deleteAnnouncementAsync(id: string): Promise<void> {
  // 1. Delete from dedicated 'announcements' Firestore collection
  if (db) {
    try {
      await deleteDoc(doc(db, "announcements", id));
    } catch (err) {
      console.error("Failed to delete announcement from Firestore collection:", err);
    }
  }

  // 2. Update in-memory appStore
  const current = Array.isArray(appStore.config.announcements) ? appStore.config.announcements : [];
  appStore.config.announcements = current.filter((a) => a.id !== id);

  // 3. Sync to config/master in Firestore
  if (db) {
    try {
      await setDoc(doc(db, "config", "master"), cleanForFirestore(appStore.config), { merge: true });
    } catch (err) {
      console.error("Failed to sync deleted announcement to config/master:", err);
    }
  }
}

// Code Drafts (Autosave to Firebase Firestore per Question and Language)
const getDraftKey = (teamId: string, questionId?: string, language?: string) =>
  questionId
    ? language
      ? `${teamId}_${questionId}_${language}`
      : `${teamId}_${questionId}`
    : teamId;

export function saveCodeDraft(draft: CodeDraft): void {
  const langKey = getDraftKey(draft.teamId, draft.questionId, draft.language);
  const genericKey = getDraftKey(draft.teamId, draft.questionId);

  // 1. Save language-specific draft in-memory
  appStore.drafts.set(langKey, draft);
  // 2. Save generic question draft in-memory
  appStore.drafts.set(genericKey, draft);
  // 3. Save team-level draft for backward compatibility
  appStore.drafts.set(draft.teamId, draft);

  // Persist code draft to Firebase Firestore under both specific lang and generic keys
  if (db) {
    const cleaned = cleanForFirestore(draft);
    setDoc(doc(db, "drafts", langKey), cleaned, { merge: true }).catch((err) =>
      console.error("Failed to save lang draft to Firestore:", err)
    );
    setDoc(doc(db, "drafts", genericKey), cleaned, { merge: true }).catch((err) =>
      console.error("Failed to save generic draft to Firestore:", err)
    );
  }
}

export function getCodeDraft(teamId: string, questionId?: string, language?: string): CodeDraft | undefined {
  if (language && questionId) {
    const langKey = getDraftKey(teamId, questionId, language);
    const langDraft = appStore.drafts.get(langKey);
    if (langDraft) return langDraft;
  }

  const genericKey = getDraftKey(teamId, questionId);
  if (db && !appStore.drafts.has(genericKey)) {
    getDoc(doc(db, "drafts", genericKey))
      .then((snap) => {
        if (snap.exists()) {
          appStore.drafts.set(genericKey, snap.data() as CodeDraft);
        }
      })
      .catch(() => {});
  }
  const genericDraft = appStore.drafts.get(genericKey);
  if (genericDraft) {
    if (!language || genericDraft.language === language) {
      return genericDraft;
    }
  }

  if (!questionId) return appStore.drafts.get(teamId);
  return undefined;
}

export async function getCodeDraftAsync(teamId: string, questionId?: string, language?: string): Promise<CodeDraft | undefined> {
  if (language && questionId) {
    const langKey = getDraftKey(teamId, questionId, language);
    if (db) {
      try {
        const snap = await getDoc(doc(db, "drafts", langKey));
        if (snap.exists()) {
          const draft = snap.data() as CodeDraft;
          appStore.drafts.set(langKey, draft);
          return draft;
        }
      } catch (e) {
        console.error("Firestore getCodeDraftAsync error for langKey:", e);
      }
    }
    const memLangDraft = appStore.drafts.get(langKey);
    if (memLangDraft) return memLangDraft;
  }

  const genericKey = getDraftKey(teamId, questionId);
  if (db) {
    try {
      const snap = await getDoc(doc(db, "drafts", genericKey));
      if (snap.exists()) {
        const draft = snap.data() as CodeDraft;
        appStore.drafts.set(genericKey, draft);
        if (!language || draft.language === language) {
          return draft;
        }
      }
    } catch (e) {
      console.error("Firestore getCodeDraftAsync error:", e);
    }
  }
  const genericDraft = appStore.drafts.get(genericKey);
  if (genericDraft) {
    if (!language || genericDraft.language === language) {
      return genericDraft;
    }
  }
  if (!questionId) return appStore.drafts.get(teamId);
  return undefined;
}

// Copy-Paste Logs (Real-Time Proctoring stored in Firebase Firestore)
export function recordCopyPasteLog(log: Omit<CopyPasteLog, "id">): CopyPasteLog {
  if (!appStore.copyPasteLogs) appStore.copyPasteLogs = [];
  const newLog: CopyPasteLog = {
    id: `cp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    ...log,
  };
  appStore.copyPasteLogs.unshift(newLog);
  if (appStore.copyPasteLogs.length > 1000) appStore.copyPasteLogs.pop();

  if (db) {
    addDoc(collection(db, "copyPasteLogs"), cleanForFirestore(newLog)).catch((err) =>
      console.error("Failed to persist copy-paste log to Firestore:", err)
    );
  }
  return newLog;
}

export async function getCopyPasteLogsAsync(teamId?: string): Promise<CopyPasteLog[]> {
  if (!appStore.copyPasteLogs) appStore.copyPasteLogs = [];
  const now = Date.now();
  if (db && (!copyPasteCacheTimestamp || now - copyPasteCacheTimestamp > LOGS_CACHE_TTL_MS)) {
    try {
      const snap = await getDocs(collection(db, "copyPasteLogs"));
      const logs: CopyPasteLog[] = [];
      snap.forEach((d) => {
        const item = d.data() as CopyPasteLog;
        if (item && item.timestamp) logs.push(item);
      });
      if (logs.length > 0) {
        // Merge with memory
        const idSet = new Set(appStore.copyPasteLogs.map((l) => l.id));
        for (const l of logs) {
          if (!idSet.has(l.id)) {
            appStore.copyPasteLogs.push(l);
            idSet.add(l.id);
          }
        }
      }
      copyPasteCacheTimestamp = now;
    } catch (e) {}
  }
  const all = [...appStore.copyPasteLogs].sort((a, b) => b.timestamp - a.timestamp);
  return teamId ? all.filter((l) => l.teamId === teamId) : all;
}

export function getCopyPasteLogs(teamId?: string): CopyPasteLog[] {
  if (!appStore.copyPasteLogs) appStore.copyPasteLogs = [];
  const all = [...appStore.copyPasteLogs].sort((a, b) => b.timestamp - a.timestamp);
  return teamId ? all.filter((l) => l.teamId === teamId) : all;
}

export function getTeamCopyPasteCount(teamId: string): number {
  if (!appStore.copyPasteLogs) appStore.copyPasteLogs = [];
  return appStore.copyPasteLogs.filter((l) => l.teamId === teamId).length;
}

// Tab Switching Logs (Real-Time Proctoring stored in Firebase Firestore)
export function recordTabSwitchLog(log: Omit<TabSwitchLog, "id">): TabSwitchLog {
  if (!appStore.tabSwitchLogs) appStore.tabSwitchLogs = [];
  const newLog: TabSwitchLog = {
    id: `ts-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    ...log,
  };
  appStore.tabSwitchLogs.unshift(newLog);
  if (appStore.tabSwitchLogs.length > 1000) appStore.tabSwitchLogs.pop();

  if (db) {
    addDoc(collection(db, "tabSwitchLogs"), cleanForFirestore(newLog)).catch((err) =>
      console.error("Failed to persist tab-switch log to Firestore:", err)
    );
  }
  return newLog;
}

export async function getTabSwitchLogsAsync(teamId?: string): Promise<TabSwitchLog[]> {
  if (!appStore.tabSwitchLogs) appStore.tabSwitchLogs = [];
  const now = Date.now();
  if (db && (!tabSwitchCacheTimestamp || now - tabSwitchCacheTimestamp > LOGS_CACHE_TTL_MS)) {
    try {
      const snap = await getDocs(collection(db, "tabSwitchLogs"));
      const logs: TabSwitchLog[] = [];
      snap.forEach((d) => {
        const item = d.data() as TabSwitchLog;
        if (item && item.timestamp) logs.push(item);
      });
      if (logs.length > 0) {
        const idSet = new Set(appStore.tabSwitchLogs.map((l) => l.id));
        for (const l of logs) {
          if (!idSet.has(l.id)) {
            appStore.tabSwitchLogs.push(l);
            idSet.add(l.id);
          }
        }
      }
      tabSwitchCacheTimestamp = now;
    } catch (e) {}
  }
  const all = [...appStore.tabSwitchLogs].sort((a, b) => b.timestamp - a.timestamp);
  return teamId ? all.filter((l) => l.teamId === teamId) : all;
}

export function getTabSwitchLogs(teamId?: string): TabSwitchLog[] {
  if (!appStore.tabSwitchLogs) appStore.tabSwitchLogs = [];
  const all = [...appStore.tabSwitchLogs].sort((a, b) => b.timestamp - a.timestamp);
  return teamId ? all.filter((l) => l.teamId === teamId) : all;
}

export function getTeamTabSwitchCount(teamId: string): number {
  if (!appStore.tabSwitchLogs) appStore.tabSwitchLogs = [];
  return appStore.tabSwitchLogs.filter((l) => l.teamId === teamId).length;
}

export function getAllSubmissions(includeAll: boolean = false): Submission[] {
  const all = Array.from(appStore.submissions.values()).sort((a, b) => b.submittedAt - a.submittedAt);
  if (includeAll) return all;
  return all.filter((s) => s.allPassed === true);
}

export async function getAllSubmissionsAsync(includeAll: boolean = false): Promise<Submission[]> {
  if (db) {
    try {
      const snap = await getDocs(collection(db, "submissions"));
      snap.forEach((d) => {
        const item = d.data() as Submission;
        if (item && item.id) {
          appStore.submissions.set(item.id, item);
        }
      });
    } catch (e) {}
  }
  const all = Array.from(appStore.submissions.values()).sort((a, b) => b.submittedAt - a.submittedAt);
  // Return 100% passed submissions, or auto-submitted submissions where at least one testcase passed
  if (includeAll) return all;
  return all.filter((s) => s.allPassed === true || (s.passedCount !== undefined && s.passedCount > 0));
}

export async function saveTestCaseRunAsync(run: Submission): Promise<void> {
  appStore.testCaseRuns.set(run.id, run);
  if (db) {
    try {
      await setDoc(doc(db, "testcase_runs", run.id), cleanForFirestore(run), { merge: true });
    } catch (err) {
      console.error("Failed to save testcase run to Firestore:", err);
    }
  }
}

export async function getAllTestCaseRunsAsync(): Promise<Submission[]> {
  if (db) {
    try {
      const snap = await getDocs(collection(db, "testcase_runs"));
      snap.forEach((d) => {
        const item = d.data() as Submission;
        if (item && item.id) {
          appStore.testCaseRuns.set(item.id, item);
        }
      });
    } catch (e) {}
  }

  // Combine testcase_runs with all submissions so Test Case & Code Results has complete historical visibility
  const combinedMap = new Map<string, Submission>(appStore.testCaseRuns);
  for (const [id, sub] of appStore.submissions.entries()) {
    if (!combinedMap.has(id)) {
      combinedMap.set(id, sub);
    }
  }
  return Array.from(combinedMap.values()).sort((a, b) => b.submittedAt - a.submittedAt);
}

export function getSubmissionById(id: string): Submission | undefined {
  return appStore.submissions.get(id) || appStore.testCaseRuns.get(id);
}

// Submissions and Hidden Test Evaluation (Stored in Firebase Firestore)
export async function evaluateSubmission(
  submission: Submission,
  question: Question
): Promise<Submission> {
  const hiddenTests = question.hiddenTestCases || [];
  const testResults: TestCaseResult[] = [];
  let passedCount = 0;

  for (const testCase of hiddenTests) {
    try {
      const execResult = await executionQueue.enqueue(
        submission.teamId,
        submission.language,
        submission.sourceCode,
        testCase.input,
        true, // priority job
        question.timeLimitSec * 1000
      );

      const actualTrimmed = (execResult.stdout || "").trim();
      const expectedTrimmed = (testCase.expectedOutput || "").trim();
      const passed = execResult.status === "success" && actualTrimmed === expectedTrimmed;

      if (passed) passedCount++;

      testResults.push({
        testCaseId: testCase.id,
        passed,
        input: testCase.input,
        actualOutput: actualTrimmed,
        expectedOutput: expectedTrimmed,
        executionTimeMs: execResult.executionTimeMs,
        error: execResult.stderr || execResult.error,
        isHidden: true,
      });
    } catch (err: any) {
      testResults.push({
        testCaseId: testCase.id,
        passed: false,
        input: testCase.input,
        expectedOutput: testCase.expectedOutput,
        actualOutput: "",
        error: err.message,
        isHidden: true,
      });
    }
  }

  const allPassed = hiddenTests.length > 0 && passedCount === hiddenTests.length;
  const score = Math.round((passedCount / (hiddenTests.length || 1)) * 100);

  const team = appStore.teams.get(submission.teamId);
  const startTime = team?.startedAt || (submission.submittedAt - 1000 * 60 * 50);
  const endTime = submission.submittedAt;
  const diffMs = Math.max(1000, endTime - startTime);
  const mins = Math.floor(diffMs / 60000);
  const secs = Math.floor((diffMs % 60000) / 1000);

  submission.questionId = question.id;
  submission.questionTitle = question.title;
  submission.status = "completed";
  submission.passedCount = passedCount;
  submission.totalHiddenTests = hiddenTests.length;
  submission.allPassed = allPassed;
  submission.score = score;
  submission.linesOfCode = submission.sourceCode.split("\n").length;
  submission.startTime = startTime;
  submission.endTime = endTime;
  submission.timeTakenMinutes = Math.max(1, mins);
  submission.timeTakenFormatted = `${mins}m ${secs.toString().padStart(2, "0")}s`;
  submission.copyPasteCount = getTeamCopyPasteCount(submission.teamId);
  submission.tabSwitchCount = getTeamTabSwitchCount(submission.teamId);
  submission.evaluations = testResults;

  // 1. ALWAYS store in testCaseRuns (Menu 15: Test Case & Code Results)
  await saveTestCaseRunAsync(submission);

  // 2. ONLY store in submissions if ALL test cases are passed!
  if (allPassed) {
    appStore.submissions.set(submission.id, submission);
    if (db) {
      await setDoc(doc(db, "submissions", submission.id), cleanForFirestore(submission)).catch((err) =>
        console.error("Failed to save submission to Firestore:", err)
      );
    }
  } else {
    // If not all test cases passed, ensure it is NOT stored in submissions
    appStore.submissions.delete(submission.id);
    if (db) {
      try {
        await deleteDoc(doc(db, "submissions", submission.id));
      } catch (_) {}
    }
  }

  if (team) {
    saveTeam(team);
  }

  return submission;
}

export async function saveSubmissionAsync(sub: Submission): Promise<void> {
  appStore.submissions.set(sub.id, sub);
  if (db) {
    try {
      await setDoc(doc(db, "submissions", sub.id), cleanForFirestore(sub), { merge: true });
    } catch (err) {
      console.error("Failed to save submission to Firestore:", err);
    }
  }
}

export async function reEvaluateSubmissionAsync(
  submissionId: string,
  targetQuestionId?: string
): Promise<Submission | null> {
  const submissions = await getAllSubmissionsAsync();
  const sub = submissions.find((s) => s.id === submissionId);
  if (!sub) return null;

  const allQuestions = await getAllQuestionsAsync();
  let question: Question | undefined;

  // 1. Explicit target question
  if (targetQuestionId) {
    question = allQuestions.find((q) => q.id === targetQuestionId);
  }

  // 2. Submission already has questionId
  if (!question && sub.questionId) {
    question = allQuestions.find((q) => q.id === sub.questionId);
  }

  // 3. Match from team questionSolveTimes by timestamp
  const team = await getTeamAsync(sub.teamId);
  if (!question && team?.questionSolveTimes) {
    for (const [qId, qData] of Object.entries(team.questionSolveTimes)) {
      if (
        qData.submittedAt === sub.submittedAt ||
        Math.abs((qData.submittedAt || 0) - (sub.submittedAt || 0)) <= 5000
      ) {
        question = allQuestions.find((q) => q.id === qId);
        if (question) break;
      }
    }
  }

  // 4. Default to first question
  if (!question) {
    question = allQuestions[0];
  }

  const evaluated = await evaluateSubmission(sub, question);

  // Update team's questionSolveTimes
  if (team && question) {
    if (!team.questionSolveTimes) team.questionSolveTimes = {};
    const existing = team.questionSolveTimes[question.id];
    team.questionSolveTimes[question.id] = {
      questionId: question.id,
      questionTitle: question.title,
      startedAt: existing?.startedAt || sub.startTime || (sub.submittedAt - 60000),
      submittedAt: sub.submittedAt,
      timeTakenSeconds: existing?.timeTakenSeconds || sub.questionSolveTimeSeconds || 60,
      timeTakenFormatted: existing?.timeTakenFormatted || sub.questionSolveTimeFormatted || "1m",
      passedCount: evaluated.passedCount || 0,
      totalTests: evaluated.totalHiddenTests || 0,
      score: evaluated.score || 0,
      linesOfCode: evaluated.linesOfCode || 0,
      language: (sub.language || "CPP").toUpperCase(),
    };
    await saveTeamAsync(team);
  }

  return evaluated;
}

export async function reEvaluateAllSubmissionsAsync(): Promise<{ count: number; updated: string[] }> {
  const submissions = await getAllSubmissionsAsync();
  const allQuestions = await getAllQuestionsAsync();
  const updated: string[] = [];

  for (const sub of submissions) {
    try {
      let resolvedQId = sub.questionId;
      if (!resolvedQId) {
        const team = await getTeamAsync(sub.teamId);
        if (team?.questionSolveTimes) {
          for (const [qId, qData] of Object.entries(team.questionSolveTimes)) {
            if (
              qData.submittedAt === sub.submittedAt ||
              Math.abs((qData.submittedAt || 0) - (sub.submittedAt || 0)) <= 5000
            ) {
              resolvedQId = qId;
              break;
            }
          }
        }
      }

      await reEvaluateSubmissionAsync(sub.id, resolvedQId);
      updated.push(sub.id);
    } catch (e) {
      console.error(`Failed to re-evaluate submission ${sub.id}:`, e);
    }
  }

  return { count: updated.length, updated };
}

// Reset Event (Wipes submissions, evaluations, leaderboard timings, testcase results, copy-paste logs, tab switches, and session locks, while STRICTLY PRESERVING teams/members, questions, rounds, and core settings)
export async function resetEventAsync(): Promise<{ success: boolean; message: string }> {
  // 1. Reset Master Configuration event state to 'waiting'
  if (!appStore.config) {
    appStore.config = defaultMasterConfig;
  }
  appStore.config.event.status = "waiting";
  appStore.config.event.eventStartAt = "";
  appStore.config.event.eventEndAt = "";
  appStore.config.event.examStartAt = "";
  appStore.config.event.examEndAt = "";

  if (db) {
    try {
      await setDoc(doc(db, "config", "master"), cleanForFirestore(appStore.config), { merge: true });
    } catch (e) {
      console.error("Failed to update config in Firestore on reset:", e);
    }
  }

  // 2. Reset all Teams exam progress & leaderboard metrics, while STRICTLY PRESERVING team and member details
  const teams = await getAllTeamsAsync();
  for (const team of teams) {
    team.examStatus = "not_started";
    team.startedAt = undefined;
    team.deadlineAt = undefined;
    team.activeQuestionId = "";
    team.activeQuestionStartedAt = 0;
    team.activeQuestionDeadlineAt = 0;
    team.completedQuestionIds = [];
    team.currentRoundId = undefined;
    team.sessionToken = undefined;
    team.currentDeviceId = undefined;
    team.questionSolveTimes = {};
    team.totalFinishTimeSeconds = undefined;
    team.totalFinishTimeFormatted = undefined;
    team.finishedAt = undefined;

    appStore.teams.set(team.id, team);
    if (db) {
      try {
        const teamDataToSave = cleanForFirestore({
          ...team,
          activeQuestionId: "",
          activeQuestionStartedAt: 0,
          activeQuestionDeadlineAt: 0,
          completedQuestionIds: [],
          currentRoundId: "",
          examStatus: "not_started",
          startedAt: 0,
          deadlineAt: 0,
          sessionToken: "",
          currentDeviceId: "",
          questionSolveTimes: {},
          totalFinishTimeSeconds: 0,
          totalFinishTimeFormatted: "",
          finishedAt: 0,
        });
        await setDoc(doc(db, "teams", team.id), teamDataToSave, { merge: true });
      } catch (err) {
        console.error(`Failed to reset team ${team.id} in Firestore:`, err);
      }
    }
  }

  // 3. Clear all Submissions and Test Case Runs (Menus 12, 13, 14, 15: Submissions, Evaluations, Leaderboard, Test Case Results)
  appStore.submissions.clear();
  appStore.testCaseRuns.clear();
  if (db) {
    try {
      const [subSnap, tcSnap] = await Promise.all([
        getDocs(collection(db, "submissions")),
        getDocs(collection(db, "testcase_runs")),
      ]);
      const deletePromises = [
        ...subSnap.docs.map((d) => deleteDoc(doc(db, "submissions", d.id))),
        ...tcSnap.docs.map((d) => deleteDoc(doc(db, "testcase_runs", d.id))),
      ];
      await Promise.all(deletePromises);
    } catch (e) {
      console.error("Failed to clear submissions/testcase_runs in Firestore:", e);
    }
  }

  // 4. Clear all Drafts (autosaved candidate code)
  appStore.drafts.clear();
  if (db) {
    try {
      const draftSnap = await getDocs(collection(db, "drafts"));
      const deletePromises = draftSnap.docs.map((d) => deleteDoc(doc(db, "drafts", d.id)));
      await Promise.all(deletePromises);
    } catch (e) {
      console.error("Failed to clear drafts in Firestore:", e);
    }
  }

  // 5. Clear Proctoring & Integrity Logs (Menu 16: Copy-Paste Logs, Menu 17: Tab-Switch Logs)
  appStore.copyPasteLogs = [];
  appStore.tabSwitchLogs = [];
  if (db) {
    try {
      const [cpSnap, tsSnap] = await Promise.all([
        getDocs(collection(db, "copyPasteLogs")),
        getDocs(collection(db, "tabSwitchLogs")),
      ]);
      const cpDeletes = cpSnap.docs.map((d) => deleteDoc(doc(db, "copyPasteLogs", d.id)));
      const tsDeletes = tsSnap.docs.map((d) => deleteDoc(doc(db, "tabSwitchLogs", d.id)));
      await Promise.all([...cpDeletes, ...tsDeletes]);
    } catch (e) {
      console.error("Failed to clear logs in Firestore:", e);
    }
  }

  // 6. Clear Session & Device Locks (Menu 18: Session & Device Locks)
  clearSession();
  if (db) {
    try {
      const sessionSnap = await getDocs(collection(db, "sessions"));
      const sessionDeletes = sessionSnap.docs.map((d) => deleteDoc(doc(db, "sessions", d.id)));
      await Promise.all(sessionDeletes);
    } catch (e) {
      console.error("Failed to clear sessions in Firestore:", e);
    }
  }

  // Record audit log
  recordAuditLog({
    adminId: "super-admin",
    adminName: "Administrator",
    action: "Reset Event",
    module: "event_lifecycle",
    newValue: JSON.stringify({ status: "waiting" }),
    reason: "Administrator initiated total event reset (cleared Menus 12-18: submissions, evaluations, leaderboard, results, copy-paste, tab-switch, session locks, retaining teams and questions).",
  });

  return {
    success: true,
    message: "Event successfully reset! Menus 12 to 18 (Submissions, Evaluations, Leaderboard, Test Case Results, Copy-Paste Logs, Tab-Switch Monitor, Session & Device Locks) have been cleanly wiped. All registered teams, members, questions, and rounds were safely preserved.",
  };
}
