import { ExecutionResult } from "@/types";

const API_URL = process.env.ONLINECOMPILER_API_URL || "https://api.onlinecompiler.io/api/v2/piston/execute";
const DEFAULT_KEY = process.env.ONLINECOMPILER_API_KEY || "a6ed2c1539a350079a242c2c2deecc36";

// Array format of API keys for OnlineCompiler.io
let configuredApiKeys: string[] = [];

if (process.env.ONLINECOMPILER_API_KEYS) {
  configuredApiKeys = process.env.ONLINECOMPILER_API_KEYS.split(",")
    .map((k) => k.trim())
    .filter(Boolean);
}

if (configuredApiKeys.length === 0) {
  configuredApiKeys = [DEFAULT_KEY];
}

let activeKeyIndex = 0;

export function maskApiKey(key: string): string {
  if (!key || key.length < 10) return "••••••••••••";
  return key.slice(0, 8) + "••••••••••••••••••••••••" + key.slice(-6);
}

export function getOnlineCompilerKeys(): string[] {
  return [...configuredApiKeys];
}

export function setOnlineCompilerKeys(keys: string[]): void {
  if (Array.isArray(keys) && keys.length > 0) {
    const valid = keys.map((k) => k.trim()).filter(Boolean);
    if (valid.length > 0) {
      configuredApiKeys = valid;
      if (activeKeyIndex >= configuredApiKeys.length) {
        activeKeyIndex = 0;
      }
    }
  }
}

export function getActiveKeyIndex(): number {
  return activeKeyIndex;
}

export function setActiveKeyIndex(idx: number): void {
  if (idx >= 0 && idx < configuredApiKeys.length) {
    activeKeyIndex = idx;
  }
}

export async function executeCodeOnProvider(
  language: "cpp" | "java",
  sourceCode: string,
  stdin: string = "",
  timeoutMs: number = 8000
): Promise<ExecutionResult> {
  const isJava = language === "java";
  let fileName = "main.cpp";
  if (isJava) {
    const classMatch = sourceCode.match(/public\s+class\s+([A-Za-z0-9_]+)/);
    fileName = classMatch ? `${classMatch[1]}.java` : "Main.java";
  }
  const langKey = isJava ? "java" : "cpp";

  const payload = {
    language: langKey,
    version: "*",
    files: [
      {
        name: fileName,
        content: sourceCode,
      },
    ],
    stdin: stdin || "",
    compile_timeout: 10000,
    run_timeout: Math.max(3000, timeoutMs),
  };

  const keysSnapshot = [...configuredApiKeys];
  const totalKeys = keysSnapshot.length;
  const startIndex = activeKeyIndex % totalKeys;
  // Round-robin: advance activeKeyIndex immediately so concurrent requests distribute evenly
  activeKeyIndex = (startIndex + 1) % totalKeys;

  let attempts = 0;
  let lastErrorResult: ExecutionResult | null = null;

  // Multi-key round-robin + automatic failover loop
  while (attempts < totalKeys) {
    const keyIndex = (startIndex + attempts) % totalKeys;
    const currentKey = keysSnapshot[keyIndex];
    attempts++;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs + 4000);

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: currentKey,
          "x-api-key": currentKey,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timer);

      // Check for Rate Limit (HTTP 429) or Quota Reached (HTTP 402, 403)
      if (res.status === 429 || res.status === 402 || res.status === 403) {
        console.warn(
          `[OnlineCompiler] Key #${keyIndex + 1} (${maskApiKey(currentKey)}) reached limit (HTTP ${res.status}). Automatically rotating to next key in array...`
        );

        lastErrorResult = {
          stdout: "",
          stderr: `Compiler API key #${keyIndex + 1} rate limit reached. Auto-switching to next key...`,
          exitCode: 429,
          status: "provider_unavailable",
          error: "Rate limit reached on compiler service key.",
        };

        // If there are more keys in the array, immediately retry with the next key!
        if (attempts < totalKeys) {
          continue;
        }
      }

      if (!res.ok) {
        return {
          stdout: "",
          stderr: `Compiler service returned HTTP ${res.status}: ${res.statusText}`,
          exitCode: res.status,
          status: "provider_unavailable",
          error: `Provider error: ${res.statusText}`,
        };
      }

      const data = await res.json();

      // Check if response body indicates rate limit or quota exceeded
      if (
        data.message &&
        typeof data.message === "string" &&
        (data.message.toLowerCase().includes("rate limit") ||
          data.message.toLowerCase().includes("quota") ||
          data.message.toLowerCase().includes("limit reached"))
      ) {
        console.warn(
          `[OnlineCompiler] Key #${keyIndex + 1} reached limit in response body (${data.message}). Auto-switching...`
        );
        if (attempts < totalKeys) {
          continue;
        }
      }

      // Check for compilation failure
      if (data.compile && data.compile.code !== 0) {
        return {
          stdout: data.compile.stdout || "",
          stderr: data.compile.stderr || data.compile.output || "Compilation error",
          compileOutput: data.compile.output || data.compile.stderr,
          exitCode: data.compile.code || 1,
          status: "compilation_error",
          executionTimeMs: data.compile.wall_time || 0,
        };
      }

      // Check run result
      const run = data.run || {};
      const stdout = run.stdout || "";
      let stderr = run.stderr || "";
      const exitCode = run.code !== undefined ? run.code : 0;
      const executionTimeMs = run.wall_time || run.cpu_time || 0;

      let status: ExecutionResult["status"] = "success";
      if (
        run.status === "TO" ||
        run.signal === "SIGKILL" ||
        run.signal === "SIGXCPU" ||
        exitCode === 124 ||
        exitCode === 137
      ) {
        status = "timed_out";
        if (!stderr) {
          stderr = run.message || "Time limit exceeded (possible infinite loop).";
        }
      } else if (exitCode !== 0 || (stderr && !stdout)) {
        status = "runtime_error";
        if (!stderr && run.message) {
          stderr = run.message;
        }
      }

      return {
        stdout,
        stderr,
        exitCode,
        status,
        executionTimeMs,
      };
    } catch (err: any) {
      clearTimeout(timer);
      if (err.name === "AbortError") {
        return {
          stdout: "",
          stderr: `Execution timed out after ${timeoutMs}ms limit.`,
          exitCode: 124,
          status: "timed_out",
          error: "Execution timed out.",
        };
      }
      return {
        stdout: "",
        stderr: err.message || "Failed to reach compiler provider",
        exitCode: 500,
        status: "provider_unavailable",
        error: err.message,
      };
    }
  }

  // If all keys in array were exhausted
  return (
    lastErrorResult || {
      stdout: "",
      stderr: "All configured OnlineCompiler API keys have reached their rate limit.",
      exitCode: 429,
      status: "provider_unavailable",
      error: "All compiler API keys exhausted.",
    }
  );
}
