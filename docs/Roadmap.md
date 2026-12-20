# DEVELOPMENT_ROADMAP.md

# Kardashev SK Academy UPSC — Development Roadmap

**Project:** Kardashev SK Academy UPSC  
**Repository:** `KARDASHEV`  
**Status:** Planning  
**Approach:** Phased development  
**Architecture:** Next.js frontend + Express backend + Supabase

---

## 1. Development Philosophy

The project will be developed as a modular monolith with independently deployed frontend and backend applications.

The development process will follow these principles:

1. Build the foundation before implementing features.
2. Complete one functional module at a time.
3. Keep the frontend, backend and database responsibilities separate.
4. Use AI as a coding assistant, not as a replacement for understanding.
5. Test each feature before moving to the next.
6. Prioritize performance, security and maintainability from the beginning.
7. Keep the first release focused on the actual needs of the academy.

## 2. Project Phases

| Phase | Focus | Expected outcome |
|---|---|---|
| 0 | Repository and environment setup | Development environment ready |
| 1 | Project foundations | Frontend and backend running |
| 2 | Database and authentication | Supabase integrated |
| 3 | Public website | Main pages functional |
| 4 | Backend APIs | Content APIs functional |
| 5 | Admin dashboard | Educator can manage content |
| 6 | Content management | Articles, PDFs, videos and updates publishable |
| 7 | Practice module | Basic MCQ practice functional |
| 8 | Performance and security | Production-ready quality |
| 9 | Deployment | Website publicly accessible |

---

## Phase 0 — Repository and Environment Setup

**Goal:** Prepare the existing `KARDASHEV` repository for development.

### Tasks

- [ ] Inspect the existing GitHub repository.
- [ ] Clone the repository locally.
- [ ] Decide the monorepo directory structure.
- [ ] Initialize Git and configure `.gitignore`.
- [ ] Create a root README.
- [ ] Configure environment variable examples.
- [ ] Create separate frontend and backend applications.

### Proposed directory structure

```text
KARDASHEV/
│
├── apps/
│   ├── web/                 # Next.js frontend
│   └── api/                 # Express backend
│
├── docs/                    # Project documentation
│   ├── PROJECT_REQUIREMENTS.md
│   ├── PRODUCT_SPECIFICATION.md
│   ├── TECH_STACK.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   └── DEVELOPMENT_ROADMAP.md
│
├── .gitignore
├── README.md
└── package.json
```

### Completion criteria

- Frontend and backend folders exist.
- Both applications can run independently.
- Git repository is connected correctly.
- No secrets are committed to GitHub.

---

## Phase 1 — Project Foundations

**Goal:** Establish the frontend and backend foundations.

### Frontend

- [x] Initialize Next.js with TypeScript.
- [x] Configure Tailwind CSS.
- [x] Configure ESLint.
- [x] Install and configure shadcn/ui.
- [x] Set up Lucide icons.
- [x] Create the root layout.
- [x] Create a reusable component structure.
- [x] Set up public and admin route groups.

### Backend

- [x] Initialize Node.js with TypeScript.
- [x] Set up Express.
- [x] Configure development scripts.
- [x] Configure environment variables.
- [x] Add CORS configuration.
- [x] Add JSON parsing middleware.
- [x] Add centralized error handling.
- [x] Add request logging.
- [x] Create `/api/v1/health`.

### Completion criteria

- Next.js runs successfully.
- Express runs successfully.
- Frontend can communicate with the backend.
- Health endpoint returns a successful response.
- TypeScript compilation works in both applications.

---

## Phase 2 — Database and Authentication

**Goal:** Connect the backend to Supabase and establish secure data access.

### Tasks

- [x] Create Supabase project in Mumbai region if available.
- [x] Configure PostgreSQL.
- [x] Configure Supabase Auth.
- [x] Configure Supabase Storage (`study-resources` bucket + `POST /api/v1/resources/upload`).
- [x] Set up environment variables.
- [x] Implement database connection strategy.
- [x] Create initial database migrations (SQL migration `0001_init` applied to Mumbai Supabase PostgreSQL).
- [x] Implement database tables from `DATABASE_SCHEMA.md` (defined in `apps/api/prisma/schema.prisma`).
- [ ] Configure Row Level Security policies.
- [ ] Create educator and technical admin roles.
- [x] Test database connectivity.

### Authentication

- [x] Implement admin login (`/admin/login` with `@supabase/ssr`).
- [x] Verify Supabase JWT tokens in Express (`supabase.auth.getUser` + `profiles` check).
- [x] Implement authorization middleware (`authorize("educator", "technical_admin")`).
- [x] Protect admin APIs (`/api/v1/auth/me`).
- [x] Handle expired sessions (middleware refresh + 401/redirect).

### Completion criteria

- Backend connects to Supabase.
- Admin can authenticate.
- Unauthorized requests cannot access protected endpoints.
- Database permissions are tested.

---

## Phase 3 — Public Website

**Goal:** Build the actual academy website using realistic placeholder content initially.

### Development order

1. Homepage (Implemented with placeholder content)
2. About page (Implemented — placeholder educator details pending verification)
3. Current Affairs listing (Implemented with illustrative placeholder content)
4. Current Affairs article page (Implemented with illustrative placeholder content)
5. Study Resources listing (Implemented with illustrative placeholder content)
6. Individual resource page (Implemented with illustrative placeholder content)
7. Videos page (Implemented with illustrative placeholder content)
8. Individual video page (Implemented with illustrative placeholder content)
9. Updates page (Implemented listing & detail pages with illustrative placeholder content)
10. Practice page (Implemented listing & interactive quiz pages with illustrative placeholder content)
11. Contact page (Implemented frontend validation demo; backend enquiry API & verified contact details pending)

### Pending Verified Content (About Page)

- [ ] Verified photograph of Satender Sir.
- [ ] Educational qualifications.
- [ ] Teaching experience.
- [ ] Subjects taught.
- [ ] Teaching philosophy and approach.
- [ ] Educator-approved biography.

### Tasks

- [ ] Implement responsive navigation.
- [ ] Build reusable page layouts.
- [ ] Build reusable content cards.
- [ ] Add loading, empty and error states.
- [ ] Add SEO metadata.
- [ ] Optimize images and fonts.
- [ ] Implement responsive layouts for mobile, tablet and desktop.

### Completion criteria

- All public routes render correctly.
- Navigation works.
- Pages work on mobile devices.
- Content layouts are consistent.
- No unnecessary client-side JavaScript is introduced.

---

## Phase 4 — Backend API Development

**Goal:** Build the APIs that power the website.

### API modules

| Module | Responsibilities |
|---|---|
| Auth | Admin authentication and authorization (Implemented `/api/v1/auth/me`) |
| Articles | Create, edit, publish and retrieve articles (Implemented `/api/v1/articles`) |
| Categories | Manage content categories (Implemented `/api/v1/categories`) |
| Resources | Manage study materials and PDFs (Implemented `/api/v1/resources` + Supabase Storage PDF upload) |
| Videos | Manage YouTube video metadata (Implemented `/api/v1/videos` + ID/URL validation) |
| Updates | Manage UPSC and State PCS updates (Implemented `/api/v1/updates`) |
| Quizzes | Manage questions (`/api/v1/questions` implemented) and timed mock tests (`/api/v1/quizzes` implemented) |
| Enquiries | Receive and manage contact submissions |

### Tasks

- [x] Establish REST API conventions (`/api/v1`).
- [x] Implement request validation using Zod.
- [x] Create controllers and service layers (`categories`, `articles`).
- [ ] Implement database queries (remaining modules: `resources`, `videos`, `updates`, `quizzes`, `enquiries`).
- [x] Add pagination and filtering (implemented on `/api/v1/articles`).
- [x] Add consistent API response formats.
- [x] Add centralized error handling.
- [ ] Test APIs using Postman or Bruno.

### Live Integration Audit Notes (Categories & Articles)

- **Verified against Mumbai Supabase (`ap-south-1`)**: `prisma migrate status` confirms `0001_init` is up to date; `GET /api/v1/health` reports `database.status = "connected"`; live Category CRUD (create, update, activate/deactivate, duplicate `[contentType, slug]` `409`, cleanup) passed; unauthenticated `/api/v1/articles/admin` returns `401 AUTH_REQUIRED`, and Bearer requests fail closed with `503 AUTH_NOT_CONFIGURED` while `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` are unset.
- **Pending live verification**: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `apps/api/.env` and at least one active row in `profiles` are required to test authenticated `POST/PATCH/publish/archive/DELETE` article flows and transaction rollback end-to-end against live PostgreSQL.

### Completion criteria

- Public APIs return published content only.
- Admin APIs support authorized content management.
- Invalid requests are rejected.
- Pagination and filtering work correctly.

---

## Phase 5 — Admin Dashboard

**Goal:** Allow Satender Sir to manage the academy without writing code.

### Dashboard

- [ ] Admin login page.
- [ ] Dashboard overview.
- [ ] Content statistics.
- [ ] Recent content activity.
- [ ] Navigation between management modules.

### Content management

- [x] Article management (`/admin/current-affairs`).
- [x] Rich-text article editor using Tiptap.
- [x] Draft and published states (publish/unpublish with validation).
- [x] Resource management (`/admin/study-resources` — Supabase Storage PDF uploads + external URLs).
- [x] Video management (`/admin/videos` — YouTube ID/URL extraction, transactional categories, publish/unpublish, YouTube channel draft sync implemented & unit-tested).
- [x] UPSC and PCS updates management (`/admin/updates` — organization, dates, safe official URL validation, transactional categories, publish/unpublish).
- [x] Quiz management (Phase 5E.1 Question Bank `/admin/questions` + `/practice/questions` and Phase 5E.2 Timed Mock Tests `/admin/quizzes` + `/practice/tests` with non-destructive reattempts completed).
- [ ] Enquiry management.

### Pending Product Decisions

- **YouTube Channel Sync — Deferred:** Implementation (`POST /api/v1/videos/sync-youtube` + `/admin/videos` sync trigger) and mocked tests/builds are complete, but live integration is intentionally deferred. `YOUTUBE_API_KEY` has not been configured and no videos have been imported from `@SATENDERGEOTECHUPSC`. Do not configure the API key, run live sync, or import videos until Aryan confirms with Satender (Mama) whether YouTube videos should be displayed on the academy website.

### Completion criteria

Satender Sir can log in, create content, edit it, save drafts and publish it without needing technical assistance.

---

## Phase 6 — Content Publishing Integration

**Goal:** Connect the admin dashboard to the public website.

### Tasks

- [ ] Connect article editor to backend APIs.
- [ ] Connect resource uploads to Supabase Storage.
- [ ] Connect YouTube video metadata.
- [ ] Connect exam updates.
- [ ] Implement publishing and unpublishing.
- [ ] Implement Next.js cache revalidation after publishing.
- [ ] Add content previews.
- [ ] Add success and failure feedback.

### Completion criteria

Publishing content through the dashboard makes it available on the public website without manually changing code or redeploying the entire application.

---

## Phase 7 — MCQ Practice Module

**Goal:** Provide basic practice functionality for UPSC and State PCS students.

### Tasks

- [ ] Build quiz listing page.
- [ ] Build quiz instructions page.
- [ ] Implement question navigation.
- [ ] Implement answer selection.
- [ ] Implement submission.
- [ ] Calculate scores on the backend.
- [ ] Display results and explanations.
- [ ] Support anonymous attempts without requiring student accounts.

### Completion criteria

Students can attempt a quiz, submit answers and view their results.

---

## Phase 8 — Performance, Security and Quality

**Goal:** Ensure the website is reliable and fast for its Indian audience.

### Performance

- [ ] Use Server Components by default.
- [ ] Use static generation and ISR where appropriate.
- [ ] Optimize image sizes and formats.
- [ ] Use lazy-loaded YouTube embeds.
- [ ] Avoid unnecessary API requests.
- [ ] Implement pagination.
- [ ] Minimize JavaScript sent to browsers.
- [ ] Test production builds.
- [ ] Measure Core Web Vitals.

### Security

- [ ] Verify JWT tokens on protected routes.
- [ ] Enforce backend authorization.
- [ ] Configure database RLS.
- [ ] Validate all user inputs.
- [ ] Add rate limiting.
- [ ] Protect secrets and API credentials.
- [ ] Add spam protection to contact forms.
- [ ] Review file upload restrictions.

### Testing

- [ ] Unit tests for important services.
- [ ] API integration tests.
- [ ] Playwright tests for critical user flows.
- [ ] Mobile responsiveness testing.
- [ ] Lighthouse audits.

### Target performance metrics

| Metric | Target |
|---|---:|
| Largest Contentful Paint | ≤ 2.5 seconds |
| Interaction to Next Paint | ≤ 200 ms |
| Cumulative Layout Shift | ≤ 0.1 |
| Lighthouse performance | 90+ |

These are targets to measure and improve, not guaranteed outcomes.

---

## Phase 9 — Deployment

**Goal:** Make the academy website publicly accessible.

### Tasks

- [ ] Deploy Next.js frontend on Vercel.
- [ ] Deploy Express backend on a suitable Node.js host.
- [ ] Configure production environment variables.
- [ ] Connect production Supabase project.
- [ ] Configure CORS and allowed origins.
- [ ] Configure custom domain.
- [ ] Configure HTTPS.
- [ ] Configure production database migrations.
- [ ] Test admin login.
- [ ] Test article publishing.
- [ ] Test PDF uploads.
- [ ] Test videos and quizzes.
- [ ] Run final performance checks.

### Completion criteria

- Public website is live.
- Admin dashboard works.
- Content publishing works.
- Database and storage work in production.
- Critical user flows pass testing.

---

## 3. Suggested Milestones

| Milestone | Deliverable |
|---|---|
| M1 | Repository and development environment ready |
| M2 | Frontend, backend and database connected |
| M3 | Public website structure completed |
| M4 | Backend APIs completed |
| M5 | Admin dashboard completed |
| M6 | Content publishing workflow completed |
| M7 | MCQ practice completed |
| M8 | Testing and optimization completed |
| M9 | Production launch |

Milestones should be based on completed functionality rather than fixed calendar dates.

---

## 4. Recommended Development Workflow

For every feature, follow this sequence:

1. Understand the requirement.
2. Identify which application and database tables are involved.
3. Plan the implementation.
4. Write the API contract if backend functionality is needed.
5. Implement the backend.
6. Test the backend independently.
7. Implement the frontend.
8. Connect frontend and backend.
9. Test the complete user flow.
10. Update documentation.

Do not generate an entire application in one AI prompt.

Use small, understandable tasks. Review generated code, run it, debug it and explain the implementation back to yourself before moving forward.

---

## 5. Learning Objectives

This project should help develop practical engineering skills in:

- Next.js and React architecture.
- TypeScript.
- REST API design.
- Express middleware and backend architecture.
- PostgreSQL and relational database design.
- Authentication and authorization.
- File uploads and cloud storage.
- API validation and error handling.
- Performance optimization.
- Testing and deployment.
- Git and collaborative development practices.

---

## 6. MVP Release Boundary

The first release is complete when:

- The public academy website is accessible.
- Students can read current-affairs articles.
- Students can access study resources.
- Students can watch embedded YouTube videos.
- Students can view important UPSC and PCS updates.
- Students can attempt basic MCQ quizzes.
- Satender Sir can manage and publish content through an admin dashboard.
- Aryan can maintain the technical infrastructure.
- The website meets its basic performance and security requirements.

Paid courses, student accounts, subscriptions, payment gateways, advanced analytics and LMS functionality remain outside the initial MVP.

---

## 7. Final Development Principle

**Build Kardashev as a real product, not a collection of generated pages.**

Every feature must have a clear purpose, a defined data flow, a working implementation and a testable outcome.

The objective is not just to launch a website. It is to build a reliable platform that the academy can continue using and expanding.

---

## Completed Data Protection & Disaster Recovery Milestone

- [x] CMS soft-deletion / archival (`deletedAt`, `deletedBy`), restore (with slug-conflict resolution), and permanent-delete confirmation across Articles, Resources, Videos, Updates, Questions, and Quizzes.
- [x] Resource PDF versioning (`resource_versions` table, SHA-256 checksums, transactional replacement rollback, and version restoration).
- [x] Independent PDF backup worker (`Cloudflare R2` / S3-compatible via `@aws-sdk/client-s3`), `backup_jobs` & `backup_manifests` tracking, `/admin/backups` UI, and `docs/DISASTER_RECOVERY.md`.
- [ ] Apply additive migration `20261221013000_data_protection_backup_versioning` to Supabase (`npx prisma migrate deploy`) and configure Cloudflare R2 & Render Cron credentials before production launch.