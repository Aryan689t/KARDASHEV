# Kardashev Staging Browser QA & Operational Checklist

> **Safety Rules:** Run interactive/mutating QA **only** on Staging (`https://kardashev-staging.vercel.app` + `https://kardashev-staging-api-v2.onrender.com`). **Never** submit real contact enquiries or create/edit/delete test records on Production (`https://kardashev-zeta.vercel.app`).

---

## 1. Staging Browser E2E Checklist (Manual Verification)

Use an isolated `[QA-STAGING]` prefix for all temporary records and delete/clean them up immediately after verification.

| Flow | Steps (Staging Only) | Expected Result | Cleanup |
| :--- | :--- | :--- | :--- |
| **Admin Login & Logout** | Open `/admin/login`, sign in with `technical_admin`, verify `/admin` loads, click **Logout**. | Redirects to `/admin` on login; redirects to `/admin/login` on logout; `/admin` blocked when logged out (`307`). | None |
| **Article Create & Edit** | In `/admin/current-affairs/new`, create `[QA-STAGING] Test Article` as `draft`, save, edit title, publish, view on `/current-affairs`, then archive/delete. | Draft hidden publicly; published article visible on `/current-affairs` & `[slug]`; archive hides it publicly. | Archive & permanently delete `[QA-STAGING]` article |
| **Resource Upload & Download** | In `/admin/study-resources/new`, upload a small valid `.pdf` (`< 1 MB`), publish, open `/study-resources/[slug]`, test download; also test uploading a `.txt` renamed `.pdf`. | Valid PDF uploads (`201`) and downloads; spoofed PDF rejected (`400`). | Delete `[QA-STAGING]` resource |
| **Quiz Attempt & Submit** | Open `/practice/tests`, start a published quiz, select answers, submit, verify score & explanations. | Attempt cookie (`HttpOnly`) set; score & explanations rendered; `/api/practice/...` returns `200`. | None (isolated anonymous attempt) |
| **Contact Form Validation** | Open `/contact`, submit empty/invalid email first (client/API `400`), then test valid submission `[QA-STAGING] Test Enquiry`. | Invalid input shows validation error; valid submission returns `201` and appears in `/admin/enquiries`. | Delete `[QA-STAGING]` enquiry in `/admin/enquiries` |
| **Responsive UI** | Test `/`, `/practice`, `/current-affairs`, `/contact`, `/admin` at `375px` (mobile), `768px` (tablet), `1280px` (desktop). | Zero horizontal overflow (`scrollWidth <= innerWidth`), working mobile menu, readable typography, accessible buttons/forms. | None |
| **Console & Network** | Keep DevTools **Console** and **Network** open across all flows above. | Zero uncaught console errors, zero unexpected `4xx/5xx` requests, zero broken images. | None |

---

## 2. Rate Limiter & Render Scaling Guidance

- **Current Topology:** `apps/api/src/middleware/rateLimit.ts` uses `express-rate-limit`'s default in-memory `MemoryStore` with `app.set("trust proxy", 3)` in `apps/api/src/app.ts` (Cloudflare edge + 2 Render LB hops).
- **Safe for Single Instance:** On a single Render API instance, `MemoryStore` accurately enforces `120 req/60s/IP` (`publicApiLimiter`), `30 req/60s/IP` (`quizAttemptLimiter`, `authMeLimiter`), `10 req/15m/IP` (`pdfUploadLimiter`), `5 req/15m/IP` (`enquirySubmitLimiter`), and user-keyed admin limits.
- **When Redis Becomes Necessary:** As soon as Render scales horizontally (`>= 2` API instances or autoscaling), each instance would maintain an isolated `MemoryStore` counter. Before enabling multi-instance scaling, attach a shared external store (e.g., `rate-limit-redis` backed by Upstash/Render Redis).

---

## 3. Render Cold-Start vs. Sustained Latency

- **Cold-Start Latency (`~14–16s` p95 in 5-VU/30s k6 test):** Caused by Render Free-tier instance spin-down when idle + initial TLS/TCP setup and Prisma lazy second-connection acquisition (`connection_limit=5&pool_timeout=15`) when `count()` and `findMany()` run concurrently via `Promise.all`.
- **Sustained Warm Latency (`~175–380ms`):** Once Render is awake and 2 Prisma pool connections are open, `GET /api/v1/articles` consistently completes in `~175–380ms` (PostgreSQL execution time `0.117ms`).
- **Recommendation:** Do not alter Prisma pool limits or rate limits for cold starts. Upgrading Render from Free to a paid always-on Starter instance is only justified if idle spin-down latency is unacceptable for live student traffic.
