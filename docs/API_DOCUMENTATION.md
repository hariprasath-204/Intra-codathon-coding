# ONE DAY INTRACODATHON 2k26 - API Documentation

All sensitive operations, biometric evaluation, and compiler communication pass strictly through server-side Next.js route handlers.

---

## 1. Authentication & Session Control

### `POST /api/auth/login`
Authenticates a team and binds the current hardware device to an atomic session lock.
- **Payload:**
  ```json
  {
    "teamId": "COD27-T01",
    "leaderIdentifier": "24MCA001",
    "deviceId": "dev-xyz123"
  }
  ```
- **Responses:**
  - `200 OK`: Login successful, sets HttpOnly `codathan_session_token` cookie.
  - `409 Conflict`: `ALREADY_LOGGED_IN` - Another computer is actively bound to this team.
  - `403 Forbidden`: Registration pending approval or rejected.

### `POST /api/auth/verify-session`
Validates heartbeat and device identity on page refresh or interval.
- **Payload:** `{ "teamId": "COD27-T01", "token": "sess_..." }`
- **Response:** `200 OK` with team status, remaining timer ms.

### `POST /api/auth/logout`
Explicitly releases active PC session lock.

---

## 2. Registration System

### `POST /api/register`
Registers a 2-member team with photos and validates against duplicates.
- **Payload:**
  ```json
  {
    "teamName": "Binary Dynamos",
    "collegeName": "Ayya Nadar Janaki Ammal College",
    "department": "Department of Computer Applications",
    "leaderIndex": 0,
    "members": [
      {
        "name": "Arun Kumar S",
        "registerNumber": "24MCA001",
        "email": "arun@anjac.ac.in",
        "mobile": "9842100001",
        "photoUrl": "https://..."
      },
      ...
    ]
  }
  ```
- **Response:** `200 OK` with unique generated `Team ID`.

---

## 3. Biometric Face Verification

### `POST /api/face-verify`
Performs feature and similarity verification between live camera snapshot and registered reference photo.
- **Payload:**
  ```json
  {
    "teamId": "COD27-T01",
    "participantId": "mem-1",
    "livePhotoBase64": "data:image/jpeg;base64,..."
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "verified": true,
    "score": 96.5,
    "allMembersVerified": true
  }
  ```

---

## 4. OnlineCompiler Integration & Queue

### `POST /api/compile`
Enqueues and executes C++ (GCC 15) or Java (OpenJDK 25) code via the OnlineCompiler Piston API.
- **Payload:**
  ```json
  {
    "teamId": "COD27-T01",
    "token": "sess_...",
    "language": "cpp",
    "sourceCode": "#include <iostream>...",
    "stdin": "2\n5\n..."
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "result": {
      "stdout": "...",
      "stderr": "",
      "exitCode": 0,
      "status": "success",
      "executionTimeMs": 24
    }
  }
  ```

---

## 5. Exam Lifecycle & Evaluation

### `POST /api/exam/session`
Initiates or resumes the server-authoritative 120-minute timer.
- **Response:** Returns `deadlineAt`, sanitized question (hidden tests excluded), and unique `trackingId` for dynamic watermark.

### `POST /api/exam/autosave`
Debounced background draft save endpoint.
- **Payload:** `{ "teamId": "...", "language": "cpp", "sourceCode": "..." }`

### `POST /api/exam/submit`
Performs final leader-only submission, executes all confidential hidden test cases, records internal marks, and returns participant completion message (with zero internal marks exposed).
