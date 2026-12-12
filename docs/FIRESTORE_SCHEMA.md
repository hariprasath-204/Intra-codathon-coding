# Cloud Firestore Schema Documentation

ONE DAY INTRACODATHON 2k26 uses a structured, normalized data model designed to prevent race conditions during high concurrency.

## Collections & Documents

### 1. `teams`
Document ID: `COD27-T01` (Team ID)
```typescript
{
  id: string,                       // "COD27-T01"
  teamName: string,                 // "Binary Dynamos"
  collegeName: string,              // "Ayya Nadar Janaki Ammal College"
  department: string,               // "Department of Computer Applications"
  leaderEmail: string,              // "leader@anjac.ac.in"
  leaderRegisterNumber: string,     // "24MCA001"
  status: "pending" | "approved" | "rejected",
  createdAt: number,
  updatedAt: number,
  approvedAt?: number,
  approvedBy?: string,
  rejectionReason?: string,
  examStatus: "not_started" | "in_progress" | "submitted" | "timed_out",
  startedAt?: number,
  deadlineAt?: number,              // Server authoritative deadline (startedAt + 120 mins)
  members: [
    {
      id: string,
      name: string,
      registerNumber: string,
      email: string,
      mobile: string,
      photoUrl: string,
      isLeader: boolean,
      verified: boolean,
      faceMatchScore?: number,
      verificationTimestamp?: number
    }
  ]
}
```

### 2. `sessions` (Atomic Device Locks)
Document ID: `COD27-T01`
```typescript
{
  teamId: string,
  token: string,                    // Secure session token
  deviceId: string,                 // Hardware fingerprint
  ipAddress: string,
  userAgent: string,
  createdAt: number,
  lastHeartbeat: number,
  expiresAt: number,
  isActive: boolean
}
```

### 3. `questions`
Document ID: `codathan-2k27-q1`
```typescript
{
  id: string,
  title: string,
  difficulty: "Medium",
  description: string,
  constraints: string[],
  inputFormat: string,
  outputFormat: string,
  sampleTestCases: [
    { id: string, input: string, expectedOutput: string, explanation: string }
  ],
  hiddenTestCases: [                // RESTRICTED TO SERVER ONLY
    { id: string, input: string, expectedOutput: string, weight: number }
  ],
  timeLimitSec: number,
  memoryLimitMb: number,
  supportedLanguages: ["cpp", "java"],
  published: boolean
}
```

### 4. `codeDrafts` (Continuous Autosave)
Document ID: `COD27-T01`
```typescript
{
  teamId: string,
  examId: string,
  language: "cpp" | "java",
  sourceCode: string,
  version: number,
  updatedAt: number,
  savedBySessionId: string
}
```

### 5. `submissions` & `evaluations`
Document ID: `SUB-1773950000-ABC`
```typescript
{
  id: string,
  teamId: string,
  teamName: string,
  collegeName: string,
  language: "cpp" | "java",
  sourceCode: string,
  submittedAt: number,
  submittedBy: string,
  status: "completed",
  passedCount: number,
  totalHiddenTests: number,
  score: number,
  allPassed: boolean,
  evaluations: [
    {
      testCaseId: string,
      passed: boolean,
      executionTimeMs: number,
      actualOutput: string,
      expectedOutput: string
    }
  ]
}
```
