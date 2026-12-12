# OnlineCompiler.io Execution Setup Guide

ONE DAY INTRACODATHON 2k26 uses the official **OnlineCompiler.io** Piston execution engine for live C++ and Java compiling.

## Official Endpoint
```
POST https://api.onlinecompiler.io/api/v2/piston/execute
```

## Supported Compilers & Runtimes
1. **C++**:
   - Compiler: GCC 15
   - Language key: `"cpp"`
   - Source filename: `"main.cpp"`
2. **Java**:
   - Runtime: OpenJDK 25
   - Language key: `"java"`
   - Source filename: `"Main.java"`
   - Main class name: `public class Main`

## Concurrency & Queue Architecture
- Designed for ~34 active teams.
- Global concurrency limiter set to 6 parallel executions to respect provider limits.
- Fair queue scheduling with priority pre-emption for Final Submissions over custom test runs.
- Rate-limiting: Teams are rate-limited to 1 manual run per 1.5 seconds.
- Timeout protection: Standard runs abort at 8 seconds; final hidden evaluations abort at configured question time limit (default 2.0s).

## Verification
You can verify compiler connectivity at any time using:
```bash
node scripts/test-compiler.mjs
node scripts/test-java.mjs
```
Both C++ and Java have been verified with Status 200 execution!
