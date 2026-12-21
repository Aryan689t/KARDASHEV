# Kardashev SK Academy — Pre-Load-Test Reliability Review

**Review Type:** Read-Only Architectural & Reliability Review (Pre-Load-Test)  
**Reference:** `docs/performance/CAPACITY_AUDIT.md`  
**Target Concurrency:** 25–50 simultaneous students (Stress ceiling: 75 VUs)  

> **Evidence Note:** Every file path, configuration, and code behavior below was verified directly in the repository. Runtime infrastructure properties not visible in source code (e.g., exact production `DATABASE_URL` pool query parameters on Render, exact number of Vercel serverless egress IPs per region) are explicitly marked as **Insufficient Evidence / Platform-Dependent** rather than guessed.

---

## Executive Summary

| # | Review Area | Severity | Necessary Before Load Test? |
| :--- | :--- | :--- | :--- |
| 1 & 2 | Homepage 6-request SSR fan-out (`force-dynamic` + `no-store`) | **High** | **Recommended** (or test API directly and isolate SSR test) |
| 3 & 4 | `express-rate-limit` behind Render + shared Vercel SSR egress IP (`120/min/IP`) | **Critical** (for SSR) / **Medium** (for direct browser API) | **Yes, for SSR load testing** (without disabling rate limits, add short SSR caching/ISR) |
| 5 | Repeated uncached category & listing API requests on navigation | **Medium** | **No** (helpful optimization, not a hard blocker for API-only k6) |
| 6 | Prisma connection pool (`connection_limit=5`, `pool_timeout=15`) saturation risk | **Medium–High** | **Monitor closely** during 25–75 VU stages (verify live `DATABASE_URL` params on Render) |
| 7 | Unbounded `GET /api/v1/categories` (`findMany` without `take`) | **Low** | **No** |

---

## Detailed Findings

### 1. Six Parallel API Requests on the Dynamic Homepage

- **Verified Code Behavior:**
  `apps/web/src/app/(public)/page.tsx` declares `export const dynamic = "force-dynamic"` (line 21) and executes `Promise.allSettled([...])` (lines 48–62) on every request, issuing 6 parallel `fetch()` calls to `NEXT_PUBLIC_API_URL`:
  1. `listPublishedArticles({ page: 1, limit: 3 })` → `GET /api/v1/articles?page=1&limit=3` (`cache: "no-store"`)
  2. `listPublishedVideos({ page: 1, limit: 3 })` → `GET /api/v1/videos?page=1&limit=3` (`cache: "no-store"`)
  3. `listPublishedResources({ page: 1, limit: 3, sort: "latest" })` → `GET /api/v1/resources?page=1&limit=3&sort=latest` (`cache: "no-store"`)
  4. `listPublishedUpdates({ page: 1, limit: 3, sort: "latest" })` → `GET /api/v1/updates?page=1&limit=3&sort=latest` (`cache: "no-store"`)
  5. `listPublishedQuestions({ page: 1, limit: 1 })` → `GET /api/v1/questions?page=1&limit=1` (`cache: "no-store"`)
  6. `listPublishedQuizzes({ page: 1, limit: 1 })` → `GET /api/v1/quizzes?page=1&limit=1` (`cache: "no-store"`)
- **Potential Production Impact:** Every single homepage load multiplies into 6 Express API requests and 6+ database read pairs (`findMany` + `count`). At 50 concurrent homepage visits, this produces 300 API requests in one burst.
- **Severity:** **High**
- **Recommended Fix:** Replace `force-dynamic` + `cache: "no-store"` on `HomePage` (or its 6 public read fetches) with short-lived ISR / `next: { revalidate: 30 }` (or `60`), or create a single aggregated public homepage summary endpoint on Express if immediate freshness is required without 6x fan-out.
- **Necessary Before Load Testing?** **Recommended if testing Vercel SSR (`/`).** Not strictly required if k6 targets Express API endpoints directly, provided SSR is tested separately at low volume.

---

### 2. Origin of Homepage API Requests (Vercel SSR vs. Student Browser)

- **Verified Code Behavior:**
  `HomePage` in `apps/web/src/app/(public)/page.tsx` is an `async` React Server Component (no `"use client"` directive). All 6 `listPublished*` calls run inside `HomePage()` on the Next.js server.
- **Potential Production Impact:** All 6 requests originate from **Vercel's serverless SSR runtime**, not from the student's browser. Consequently, Express does not see individual student client IPs for homepage data fetches—it sees Vercel's outbound serverless IP(s).
- **Severity:** **High** (compounds Finding #4 below)
- **Recommended Fix:** See Findings #1 and #4 (short-TTL `revalidate` on public SSR fetches so Vercel serves cached HTML/data at the edge instead of calling Render on every page hit).
- **Necessary Before Load Testing?** Same as Finding #1.

---

### 3. `express-rate-limit` IP Identification Behind Render's Reverse Proxy

- **Verified Code Behavior:**
  - `apps/api/src/app.ts` sets `app.set("trust proxy", 1)`.
  - `apps/api/src/middleware/rateLimit.ts` uses `express-rate-limit` (`^8.7.6`) with:
    ```ts
    function resolveIpKey(req: Request): string {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      return ipKeyGenerator(ip);
    }
    ```
  - `publicApiLimiter` applies `120` requests per `60_000 ms` per key (`resolveIpKey`), skipping `/health` and `/health/*`.
- **Potential Production Impact:** With `trust proxy = 1`, Express trusts the single proxy hop added by Render's load balancer and sets `req.ip` to the **immediate caller's IP** connecting to Render:
  - For direct browser-to-API calls (e.g., client-side quiz interactions), `req.ip` is the student's public IP.
  - For Next.js SSR calls from Vercel, `req.ip` is **Vercel's outbound serverless IP**, not the student's IP.
  - Do **not** change `trust proxy` to `true` or trust arbitrary forwarded headers, as that would allow IP spoofing.
- **Severity:** **Medium** (working as designed for security, but critical when paired with uncached Vercel SSR).
- **Recommended Fix:** Keep `trust proxy = 1` and `resolveIpKey` unchanged. Reduce SSR-to-API call volume via Next.js `revalidate` caching instead.
- **Necessary Before Load Testing?** **No** (do not modify `trust proxy` or rate limits).

---

### 4. Risk of Shared Vercel Outgoing IP Triggering `120 req/min/IP` Limit

- **Verified Code Behavior:**
  - `HomePage` fires **6 uncached API requests** per visit from Vercel SSR.
  - `publicApiLimiter` blocks at **120 requests / 60s / IP** (`2 req/sec` sustained).
  - Listing pages (`/current-affairs`, `/study-resources`, `/videos`, `/updates`) also use `force-dynamic` and `cache: "no-store"`.
- **Evidence Boundary:** Repository code cannot observe how many distinct outbound NAT IPs Vercel allocates to the deployment's serverless region at runtime.
- **Potential Production Impact:** If concurrent SSR requests from multiple students share a single Vercel outbound IP (common in serverless regions), just **21 homepage visits within 60 seconds** (`21 × 6 = 126 > 120`) from that shared IP will trigger `429 RATE_LIMIT_EXCEEDED` on Render. Because `HomePage` uses `Promise.allSettled`, `429` errors silently degrade homepage sections into `"unavailable"` states for legitimate students.
- **Severity:** **Critical** (for Vercel SSR concurrency at 25–50+ students)
- **Recommended Fix:** Enable short-TTL caching (`next: { revalidate: 30 }` or `60`) on public read-only Server Component fetches (`HomePage` and public listing pages) so Vercel absorbs burst traffic at the edge rather than hitting Render on every SSR render.
- **Necessary Before Load Testing?** **Yes, if load-testing `https://<web-host>/` (Vercel SSR).** If testing Express directly from distributed IPs or rate-calibrated k6, document this as a known SSR bottleneck and test SSR separately at low VUs first.

---

### 5. Repeated / Unnecessary Frontend API Requests During Navigation

- **Verified Code Behavior:**
  - `PublicLayout` (`apps/web/src/app/(public)/layout.tsx`) and `Navbar` (`apps/web/src/components/layout/navbar.tsx`) do **not** make any API calls.
  - However, across `apps/web/src/services/*.ts`:
    - `listPublicArticleCategories()` in `articles.service.ts` uses `next: { revalidate: 60 }`.
    - **All other public category and content fetches** (`resources.service.ts`, `videos.service.ts`, `updates.service.ts`, `questions.service.ts`, `quizzes.service.ts`) use `cache: "no-store"`.
  - All 4 public listing pages (`current-affairs/page.tsx`, `study-resources/page.tsx`, `videos/page.tsx`, `updates/page.tsx`) declare `export const dynamic = "force-dynamic"`.
  - Next.js `<Link>` prefetches visible routes in production by default, which on `force-dynamic` + `no-store` routes triggers full SSR + backend API fetches even before a user clicks.
- **Potential Production Impact:** Every filter change, pagination click, or prefetched navigation on `/study-resources`, `/videos`, and `/updates` re-fetches static category lists unnecessarily alongside the paginated content query (2+ API calls per navigation).
- **Severity:** **Medium**
- **Recommended Fix:** Standardize all public category fetches (`resources`, `videos`, `updates`, `questions`, `quizzes`) to `next: { revalidate: 60 }` (matching `articles.service.ts`), and consider `revalidate: 30` on public listing fetches where real-time-to-the-second updates are unnecessary.
- **Necessary Before Load Testing?** **No**, unless testing end-to-end Vercel SSR navigation bursts.

---

### 6. Prisma Connection Pool & Saturation Evidence

- **Verified Code Behavior:**
  - `apps/api/src/config/prisma.ts` creates a single `PrismaClient` singleton per Node.js process (`env.DATABASE_URL`). No per-request `PrismaClient` instantiation exists.
  - `apps/api/prisma/schema.prisma` configures `datasource db` with `url = env("DATABASE_URL")`.
  - `apps/api/.env.example` documents `connection_limit=5&pool_timeout=15` using Supabase Session Pooler (`:5432`).
  - `apps/api/src/services/quiz-attempt.service.ts` uses `db.$transaction(...)` for atomic attempt finalization (`updateMany` where `status: "in_progress"`).
- **Evidence Boundary:** Actual production `DATABASE_URL` query parameters on Render cannot be inspected in a read-only audit (no access to production secrets). Whether `connection_limit=5&pool_timeout=15` is actively set in Render's live environment variable must be verified by the owner in the Render dashboard.
- **Potential Production Impact:** With `connection_limit=5`, only 5 concurrent database operations can execute simultaneously per Render instance. At 50–75 VUs—especially if homepage SSR bursts (`6` API calls × `2` queries each) overlap with concurrent `QuizAttempt` / `QuizAnswer` writes—connections will queue. If wait time exceeds `15s`, Prisma throws `P2024` (pool timeout), resulting in `500` errors.
- **Severity:** **Medium–High**
- **Recommended Fix:**
  1. Confirm `connection_limit=5&pool_timeout=15` is present in Render's `DATABASE_URL` before testing.
  2. Monitor Supabase active connections and Sentry/Render logs for `P2024` errors during Stage 3 (25 VUs), Stage 4 (50 VUs), and Stage 5 (75 VUs).
  3. If `P2024` occurs under 50–75 VUs with a single Render instance, test raising `connection_limit` cautiously (e.g., `8–10`) within Supabase Session Pooler limits, or reduce SSR query fan-out via Finding #1.
- **Necessary Before Load Testing?** **Verify `DATABASE_URL` pool parameters in Render dashboard before testing;** code changes are not required prior to baseline testing.

---

### 7. Category Listing Unbounded Query (`GET /api/v1/categories`)

- **Verified Code Behavior:**
  - `apps/api/src/services/category.service.ts` (`listCategories`, lines 26–34) runs `prisma.category.findMany(...)` with **no `take` limit**.
  - `apps/api/src/validators/category.validators.ts` (`listCategoriesQuerySchema`) only validates `contentType?: ContentType`.
- **Potential Production Impact:** Currently negligible while UPSC subject categories remain small (<30 rows). However, an unbounded `findMany` can cause excessive payload size and DB scan cost if categories grow large over time.
- **Severity:** **Low**
- **Recommended Fix:** Add a defensive upper bound in `category.service.ts` (e.g., `take: 100` by default or optional `limit` query param bounded `1..100` via `listCategoriesQuerySchema`) while keeping the existing `{ success: true, data: Category[] }` response shape intact for frontend compatibility.
- **Necessary Before Load Testing?** **No.**

---

## Pre-Load-Test Action Summary

1. **Before running any k6 test:**
   - Confirm Render's `DATABASE_URL` includes `connection_limit=5&pool_timeout=15`.
   - Warm up Render via `GET /api/v1/health/ready` to avoid cold-start skew.
   - Decide whether to test **Express API directly** first (to measure true backend + Prisma capacity without Vercel SSR IP-sharing interference) vs. **Vercel SSR** (which will likely hit `429` at ~21+ uncached `/` hits/min from a shared egress IP unless `revalidate` caching is added first).
2. **Do not** disable rate limits, `trust proxy`, or RLS to make load tests pass.
