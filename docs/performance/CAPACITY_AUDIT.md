# Kardashev SK Academy — Capacity Testing Preparation Audit

**Audit Type:** Read-Only Architecture & Capacity Readiness Audit  
**Target Concurrency:** 25–50 simultaneous students (Stress ceiling: 75 virtual users)  
**Target Stack:** Next.js 15 (Vercel) + Express/TypeScript (Render) + Supabase PostgreSQL (Mumbai, `ap-south-1`) + Prisma ORM + Supabase Storage  

> **Scope & Verification Note:** All endpoint paths, rate-limit configurations, database operations, and Prisma settings below are verified directly against the repository source (`apps/api` and `apps/web`). Infrastructure behavior (Render Free/Starter tier sleep/CPU behavior, Vercel serverless egress IP pooling, Supabase Session Pooler concurrency ceilings) is explicitly marked where inferred from platform architecture rather than observed in a live load test.

---

## 1. Public & Student-Facing API Endpoint Inventory

All Express API routes are mounted under `/api/v1` in `apps/api/src/app.ts` with `app.set("trust proxy", 1)` and global `publicApiLimiter` (`120 req / 60s / IP`, skipping `/api/v1/health*`).

### 1.1 Health & Taxonomy

| Endpoint | Method | Auth | Rate Limit | DB Ops | Request / Response Shape | Safe for Load Test? | Persistent Records? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/v1/health` | `GET` | None | Exempt | Read (`SELECT 1`) | Query: none. Returns `{ success, data: { status, database, ... } }` | Yes | No |
| `/api/v1/health/ready` | `GET` | None | Exempt | Read (`SELECT 1`) | Query: none. Readiness check with DB ping | Yes | No |
| `/api/v1/health/live` | `GET` | None | Exempt | None | Query: none. Lightweight liveness probe | Yes | No |
| `/api/v1/categories` | `GET` | None | `120 / 60s / IP` | Read (`findMany`, **no `take` limit**) | Optional `contentType` query. Returns `{ success: true, data: Category[] }` | Yes | No |

### 1.2 Content Browsing (Current Affairs, Study Resources, Videos, Exam Updates)

All list endpoints enforce `paginationQuerySchema` (`page >= 1` default `1`, `limit` `1..50` default `12`) and filter `status: "published"` and `deletedAt: null`.

| Endpoint | Method | Auth | Rate Limit | DB Ops | Request / Response Shape | Safe for Load Test? | Persistent Records? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/v1/articles` | `GET` | None | `120 / 60s / IP` | Read (`findMany` + `count`) | Query: `page`, `limit`, `category`, `q`. Returns paginated published articles | Yes | No |
| `/api/v1/articles/:slug` | `GET` | None | `120 / 60s / IP` | Read (`findFirst`) | Params: `slug`. Returns published article detail + categories | Yes | No |
| `/api/v1/resources` | `GET` | None | `120 / 60s / IP` | Read (`findMany` + `count`) | Query: `page`, `limit`, `category`, `resourceType`, `q`. Returns paginated resources with resolved `downloadUrl` | Yes | No |
| `/api/v1/resources/:slug` | `GET` | None | `120 / 60s / IP` | Read (`findFirst`) | Params: `slug`. Returns published resource detail + resolved `downloadUrl` | Yes | No |
| `/api/v1/videos` | `GET` | None | `120 / 60s / IP` | Read (`findMany` + `count`) | Query: `page`, `limit`, `category`, `q`. Returns paginated published videos (`youtubeVideoId`) | Yes | No |
| `/api/v1/videos/:slug` | `GET` | None | `120 / 60s / IP` | Read (`findFirst`) | Params: `slug`. Returns published video detail | Yes | No |
| `/api/v1/updates` | `GET` | None | `120 / 60s / IP` | Read (`findMany` + `count`) | Query: `page`, `limit`, `category`, `q`. Returns paginated updates + dynamic `isExpired` | Yes | No |
| `/api/v1/updates/:slug` | `GET` | None | `120 / 60s / IP` | Read (`findFirst`) | Params: `slug`. Returns published exam update detail | Yes | No |

### 1.3 Question Bank & Timed Mock Test Engine

Public question endpoints never expose `isCorrect` or `explanation` before submission/checking. Mock test attempts use cryptographically random 32-byte tokens (`X-Attempt-Token` header on Express, or HttpOnly cookie via Next.js `/api/practice/*` same-origin proxies).

| Endpoint | Method | Auth | Rate Limit | DB Ops | Request / Response Shape | Safe for Load Test? | Persistent Records? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/v1/questions` | `GET` | None | `120 / 60s / IP` | Read (`findMany` + `count`) | Query: `page`, `limit`, `category`, `difficulty`, `q`. Correct options/explanations omitted | Yes | No |
| `/api/v1/questions/:slug` | `GET` | None | `120 / 60s / IP` | Read (`findFirst`) | Params: `slug`. Options returned without `isCorrect` | Yes | No |
| `/api/v1/questions/:slug/check` | `POST` | None | `120 / 60s / IP` + **`30 / 60s / IP`** (`quizAttemptLimiter`) | Read (`findFirst`) | Body: `{ selectedOptionId: uuid }`. Returns `{ isCorrect, correctOptionId, explanation }` | Yes | No |
| `/api/v1/quizzes` | `GET` | None | `120 / 60s / IP` | Read (`findMany` + `count`) | Query: `page`, `limit`, `category`, `q`. Returns published mock test summaries | Yes | No |
| `/api/v1/quizzes/:slug` | `GET` | None | `120 / 60s / IP` | Read (`findFirst`) | Params: `slug`. Returns quiz metadata + question count (no answers) | Yes | No |
| `/api/v1/quizzes/:slug/attempts` | `POST` | None (generates attempt token) | `120 / 60s / IP` + **`30 / 60s / IP`** | **Write** (creates `QuizAttempt`) | Body: none. Returns attempt state, questions, and `attemptToken` | **With synthetic quiz + cleanup** | **Yes (`QuizAttempt`)** |
| `/api/v1/quizzes/attempts/:attemptId` | `GET` | Attempt Token (`X-Attempt-Token`) | `120 / 60s / IP` | Read (or Write if auto-expiring) | Params: `attemptId` (UUID). Returns attempt state/results | With synthetic attempt | Only on timeout finalization |
| `/api/v1/quizzes/attempts/:attemptId/answers` | `PUT` | Attempt Token (`X-Attempt-Token`) | `120 / 60s / IP` + **`30 / 60s / IP`** | **Write** (upserts `QuizAnswer`) | Body: `{ questionId: uuid, selectedOptionId: uuid \| null }` | **With synthetic attempt + cleanup** | **Yes (`QuizAnswer`)** |
| `/api/v1/quizzes/attempts/:attemptId/submit` | `POST` | Attempt Token (`X-Attempt-Token`) | `120 / 60s / IP` + **`30 / 60s / IP`** | **Write** (grades & updates `QuizAttempt`) | Body: none. Grades within `expiresAt + 10s` grace window; returns score & breakdown | **With synthetic attempt + cleanup** | **Yes (`QuizAttempt` update)** |

### 1.4 Contact & Next.js Same-Origin Proxy Routes

| Endpoint | Method | Auth | Rate Limit | DB Ops | Notes | Safe for Load Test? | Persistent Records? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/v1/enquiries` | `POST` | None | `120 / 60s / IP` + **`5 / 15m / IP`** (`enquirySubmitLimiter`) | **Write** (`Enquiry`), skipped if honeypot `website` is non-empty | **Avoid** in general load tests; only test with honeypot or cleanup | **No (unless honeypot)** | **Yes (`Enquiry`)** |
| Next.js `/api/practice/tests/[slug]/attempts` | `POST` | Same-origin cookie proxy | Proxied to Express | Proxied | Sets HttpOnly attempt cookie on `apps/web` | With synthetic quiz | Yes (via Express) |
| Next.js `/api/practice/attempts/[attemptId]/answers` | `PUT` | HttpOnly cookie | Proxied to Express | Proxied | Reads HttpOnly cookie, forwards `X-Attempt-Token` | With synthetic attempt | Yes (via Express) |
| Next.js `/api/practice/attempts/[attemptId]/submit` | `POST` | HttpOnly cookie | Proxied to Express | Proxied | Reads HttpOnly cookie, forwards `X-Attempt-Token` | With synthetic attempt | Yes (via Express) |

### 1.5 Admin Endpoints (Excluded from Student Load Tests)

Admin endpoints require Supabase JWT Bearer tokens (`educator` or `technical_admin` active profile in `profiles`) and enforce `adminWriteLimiter` (`60 req / 60s / req.auth.userId`), `pdfUploadLimiter` (`10 req / 15m / IP`), `youtubeSyncLimiter` (`5 req / 1h / req.auth.userId`), and `authMeLimiter` (`30 req / 60s / IP`). Student capacity testing must **not** hit admin mutation, PDF upload, or YouTube sync endpoints.

---

## 2. Database Connection, Prisma Pool & Query Audit

### 2.1 Prisma Client & Connection Pool Configuration
- **Singleton:** `apps/api/src/config/prisma.ts` instantiates a single `PrismaClient` instance per Node.js process (`globalForPrisma.prisma` in non-production, module singleton in production). No per-request `PrismaClient` instantiation exists.
- **Datasource:** `apps/api/prisma/schema.prisma` uses `provider = "postgresql"` and `url = env("DATABASE_URL")`.
- **Pooler Mode:** Configured for Supabase Mumbai (`ap-south-1`) Session Pooler on port `5432` (not PgBouncer transaction mode on `6543`).
- **Pool Bounds:** Recommended production Render setting is `connection_limit=5&pool_timeout=15` on a single Render API instance. Under 50–75 concurrent VUs executing concurrent `QuizAttempt` / `QuizAnswer` writes, 5 connections will serialize concurrent DB operations; if queries exceed 15 seconds waiting for a pool slot, Prisma will throw a pool timeout (`P2024`).

### 2.2 Query Boundedness & Expensive Operations
- **Bounded Content Queries:** All public list endpoints (`articles`, `resources`, `videos`, `updates`, `questions`, `quizzes`) validate query parameters with `paginationQuerySchema`, capping `limit` at `50` (default `12`).
- **Unbounded Query Identified:** `category.service.ts` (`prisma.category.findMany`) has **no `take` / pagination limit** on `GET /api/v1/categories`. In practice, UPSC subject categories remain small (typically < 30 rows), so risk is low unless categories grow unboundedly.
- **Homepage SSR Fan-Out (`apps/web/src/app/(public)/page.tsx`):** The homepage uses `export const dynamic = "force-dynamic"` and executes **6 parallel backend API requests** (`listPublishedArticles`, `listPublishedQuestions`, `listPublishedQuizzes`, `listPublishedResources`, `listPublishedUpdates`, `listPublishedVideos`) via `Promise.allSettled` on every page load.
  - **Capacity impact:** 50 students loading `/` simultaneously = **300 backend API requests + 300+ DB queries** in a single burst.

---

## 3. PDF Storage & Download Behavior

- **Upload Path:** Admin-only (`POST /api/v1/resources/upload`), capped at 20 MB, validated by `.pdf` extension, MIME type, and `%PDF-` magic bytes (`apps/api/src/services/storage.service.ts`).
- **Public Download Path:** Express does **not** stream or proxy PDF bytes during student downloads. Public `GET /api/v1/resources` and `GET /api/v1/resources/:slug` resolve `filePath` via `storageService.resolvePublicUrl(filePath)` (Supabase `getPublicUrl` for bucket `study-resources`, or direct HTTPS URL for external links).
- **Capacity Impact:** PDF downloads offload bandwidth directly to Supabase Storage / CDN rather than Render Express memory/CPU.

---

## 4. Critical Bottlenecks & Risks for 50–75 Concurrent Users

1. **Single-IP Load Generator vs. Rate Limiting (`429 RATE_LIMIT_EXCEEDED`):**
   - `publicApiLimiter` allows **120 requests/min per IP** (~2 req/s).
   - `quizAttemptLimiter` allows **30 requests/min per IP** (~0.5 req/s).
   - **Impact:** Running 25–75 VUs from a single k6 machine (one source IP) will immediately trigger `429` responses after 30 quiz actions or 120 GETs in a minute—testing the rate limiter rather than backend capacity.
2. **Vercel SSR Shared Egress IP Bottleneck (Inferred Platform Behavior):**
   - Because `apps/api` sets `app.set("trust proxy", 1)`, `req.ip` reflects the direct caller to Render. When students hit `apps/web` SSR routes (like `/` with `force-dynamic`, firing 6 API calls per visit), requests to Render originate from **Vercel's shared serverless egress IPs**, not the student's browser IP.
   - **Impact:** 20+ concurrent students hitting SSR `/` within 60 seconds (>120 API calls from a shared Vercel egress IP) can exhaust `publicApiLimiter` on Render, causing `429`s during SSR and triggering degraded/empty homepage sections!
3. **Render Single-Instance CPU, Memory & Cold Starts (Inferred Platform Behavior):**
   - Render Free tier sleeps after 15 minutes of inactivity (30–60s cold start) and has constrained CPU/RAM; in-memory `express-rate-limit` counters reset on restart.
   - Under 50–75 concurrent VUs, `Promise.allSettled` fan-out from `/` plus concurrent `QuizAttempt`/`QuizAnswer` writes can saturate single-process Node event loop or the 5-connection Prisma pool.
4. **Persistent Database Growth from Mock Tests:**
   - Every `POST /api/v1/quizzes/:slug/attempts` + `PUT /answers` writes permanent `QuizAttempt` and `QuizAnswer` rows.

---

## 5. Recommended k6 Load Test Plan

### 5.1 Test Data Requirements
Before running any test:
1. Ensure at least **12–20 published items** exist in `articles`, `resources`, `videos`, `updates`, and `questions` (or note actual counts so pagination queries match real data).
2. Create **1 dedicated synthetic published Mock Test** (e.g., slug `load-test-mock-01`, `durationMinutes: 60`) linked to 10–20 published synthetic questions so all created `QuizAttempt` / `QuizAnswer` rows can be cleanly identified and deleted after testing.
3. **Do not** load-test `POST /api/v1/enquiries` without setting the `website` honeypot field (or omit it entirely), and **do not** run PDF uploads or YouTube sync.

### 5.2 Authentication & Rate-Limit Strategy
- **Student Browsing & Practice:** Anonymous (`Authorization` not required). For mock test attempts, extract `attemptToken` from `POST /api/v1/quizzes/:slug/attempts` and pass `X-Attempt-Token: <token>` on subsequent `GET`, `PUT /answers`, and `POST /submit` calls.
- **No Synthetic Admin Accounts Needed:** Students do not log in; admin CMS accounts should not be used in student capacity runs.
- **Handling Rate Limits During Load Testing (Without Disabling Security):**
  - **Do not disable** `publicApiLimiter` or `quizAttemptLimiter` in production.
  - Instead, run capacity tests against a **staging environment** or distribute k6 across multiple source IPs, **or** calibrate k6 think-time (`sleep()`) so total single-IP RPS stays below `2 req/s` (`120/min`) for reads and `0.5 req/s` (`30/min`) for quiz writes—noting that single-IP testing will measure per-IP rate-limit enforcement above that threshold.
  - Specifically test **both**:
    - Direct Express API calls (`https://<api-host>/api/v1/...`) to measure Express + Prisma + Supabase capacity.
    - Vercel SSR (`https://<web-host>/`) at lower ramp rates to observe whether Vercel egress IP sharing triggers `publicApiLimiter` `429`s.

### 5.3 Recommended k6 Scenarios

1. **Scenario A — Public Content Browsing (`60%` of VUs):**
   - `GET /api/v1/categories`
   - `GET /api/v1/articles?page=1&limit=12` -> `GET /api/v1/articles/:slug`
   - `GET /api/v1/resources?page=1&limit=12` -> `GET /api/v1/resources/:slug`
   - `GET /api/v1/videos?page=1&limit=12` -> `GET /api/v1/videos/:slug`
   - `GET /api/v1/updates?page=1&limit=12` -> `GET /api/v1/updates/:slug`
   - Realistic `sleep(2..5)` between page views.
2. **Scenario B — Question Bank Practice (`25%` of VUs):**
   - `GET /api/v1/questions?page=1&limit=12`
   - `GET /api/v1/questions/:slug`
   - `POST /api/v1/questions/:slug/check` with `{ selectedOptionId }` (respecting `30/min/IP` if single-IP).
3. **Scenario C — Timed Mock Test Lifecycle (`15%` of VUs):**
   - `GET /api/v1/quizzes` -> `GET /api/v1/quizzes/:slug`
   - `POST /api/v1/quizzes/:slug/attempts` (capture `attemptId` and `attemptToken`)
   - Loop 3–5x: `PUT /api/v1/quizzes/attempts/:attemptId/answers` (with `X-Attempt-Token` + `sleep(3..6)`)
   - `POST /api/v1/quizzes/attempts/:attemptId/submit` (with `X-Attempt-Token`)
   - `GET /api/v1/quizzes/attempts/:attemptId` (verify graded review)
4. **Scenario D — Homepage SSR Burst (Separate Low-Volume Check):**
   - `GET https://<web-host>/` to verify SSR latency and confirm whether 6x API fan-out triggers `429`s via shared Vercel IPs.

### 5.4 Proposed Progressive VU Stages

Run sequentially, inspecting metrics between stages before advancing:

| Stage | Target VUs | Duration (Ramp + Hold) | Purpose |
| :--- | :--- | :--- | :--- |
| **Stage 1 (Smoke / Baseline)** | `5` VUs | `1m` ramp + `2m` hold | Verify scripts, token extraction, 0% errors, baseline p95 latency |
| **Stage 2 (Light Load)** | `10` VUs | `1m` ramp + `3m` hold | Observe initial DB pool behavior and SSR response times |
| **Stage 3 (Target Lower Bound)** | `25` VUs | `2m` ramp + `5m` hold | Validate minimum expected student concurrency |
| **Stage 4 (Target Peak)** | `50` VUs | `2m` ramp + `5m` hold | Validate primary production concurrency target |
| **Stage 5 (Stress Ceiling)** | `75` VUs | `2m` ramp + `3m` hold | Identify breaking point (pool timeouts, CPU saturation, `429`/`503`) |

---

## 6. Monitoring Checklist & Safety Precautions

### 6.1 Monitoring Checklist During Runs
- **Render Dashboard (API):** CPU %, Memory MB, HTTP `5xx` count, `429` rate-limit count, response latency p50/p95/p99, unexpected restarts.
- **Supabase Dashboard (Mumbai):** Active PostgreSQL connections (watch against `connection_limit=5` saturation and Session Pooler limits), query latency, `P2024` pool timeout logs.
- **Sentry (if configured):** Watch for unhandled exceptions, Prisma `P2024` timeouts, or `500` errors.
- **Health Endpoint:** Poll `GET /api/v1/health/ready` out-of-band every 15s to detect DB connectivity degradation.

### 6.2 Safety Precautions
- **Warm-up before measurement:** Hit `GET /api/v1/health/ready` before Stage 1 to wake Render if sleeping.
- **Stop-loss thresholds:** Abort the test immediately if `5xx` error rate exceeds `2%`, `GET /api/v1/health/ready` fails, or Render memory approaches instance OOM limits.
- **Post-test cleanup:** Delete synthetic `QuizAttempt` (cascades `QuizAnswer`) rows created against `load-test-mock-01`, and remove or unpublish the synthetic mock test if running against production.
- **Never** modify `.env`, disable `helmet` / `rateLimit` / `authenticate` / RLS, or log secrets in k6 output.
