# AI_CONTEXT.md

# Kardashev SK Academy UPSC — AI Development Context

> This document is the central reference for AI coding assistants working on the Kardashev project. Read it before making changes to the codebase.

---

## 1. Project Identity

**Project Name:** Kardashev SK Academy UPSC  
**Repository:** KARDASHEV  
**Product Type:** Educational platform for UPSC and State PCS aspirants.

Kardashev SK Academy UPSC is an educational platform built around the teaching and content of Satender Sir.

The platform aims to provide students with:

- Current affairs and news analysis.
- UPSC and State PCS study resources.
- Educational video lectures.
- Important examination updates.
- Basic MCQ practice.

The platform should be easy to maintain and should allow the educator to publish content without requiring programming knowledge.

## 2. Primary Users and Responsibilities

### Satender Sir — Educator and Content Administrator

Responsible for:

- Creating educational articles.
- Writing and verifying study material.
- Uploading PDFs.
- Adding YouTube videos.
- Publishing UPSC and State PCS updates.
- Creating MCQ quizzes.

### Aryan — Technical Administrator

Responsible for:

- Application development.
- Backend and database management.
- Deployment.
- Security.
- Performance optimization.
- Technical maintenance.

### Students — Public Users

Students should be able to access public educational content without creating an account.

---

## 3. Confirmed Technology Stack

AI assistants must follow this stack unless the project owner explicitly approves a change.

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Frontend language | TypeScript |
| UI styling | Tailwind CSS |
| UI components | shadcn/ui |
| Backend | Node.js |
| Backend framework | Express.js |
| Backend language | TypeScript |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| File storage | Supabase Storage |
| Frontend hosting | Vercel |
| API communication | REST over HTTPS |

### Supporting libraries

These are planned choices, not all mandatory installations:

- Lucide React — icons.
- React Hook Form — form management.
- Zod — validation.
- Tiptap — rich-text article editor.
- Playwright — end-to-end testing.

The confirmed ORM is **Prisma** connected to Supabase PostgreSQL.

---

## 4. Architecture

The application follows a modular monolith architecture with separately deployed frontend and backend applications.

### Frontend

Next.js is responsible for:

- Public website pages.
- Admin dashboard interface.
- SEO and metadata.
- Rendering published content.
- Calling backend REST APIs.

### Backend

Express.js is responsible for:

- REST API endpoints.
- Authentication verification.
- Authorization.
- Business logic.
- Request validation.
- Database operations.
- Secure file-management workflows.

### Database

Supabase PostgreSQL stores:

- Admin profiles.
- Categories.
- Articles.
- Resources.
- Videos.
- Examination updates.
- Quizzes.
- Questions.
- Question options.
- Contact enquiries.

Supabase Auth handles identity and authentication.

Supabase Storage handles PDFs and images.

### Important architectural rule

Do not move all backend functionality into Next.js Route Handlers.

The project intentionally uses a separate Express backend.

Next.js should communicate with Express through defined REST API contracts.

---

## 5. Project Structure

The planned monorepo structure is:

```text
KARDASHEV/
│
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   └── types/
│   │
│   └── api/
│       └── src/
│           ├── config/
│           ├── middleware/
│           ├── modules/
│           ├── routes/
│           ├── services/
│           ├── utils/
│           └── server.ts
│
├── docs/
│
├── .gitignore
├── README.md
└── package.json
```

This is the intended structure, not a requirement to create every directory immediately.

Create folders when their functionality is needed.

Do not reorganize an existing working project simply to match this example.

---

## 6. Database Reference

Refer to `docs/DATABASE_SCHEMA.md` before implementing database-related functionality.

The planned entities include:

| Entity | Purpose |
|---|---|
| profiles | Admin profile and role information |
| categories | Content categorization |
| articles | Current-affairs articles |
| article_categories | Article-category relationships |
| resources | Study material metadata |
| resource_categories | Resource-category relationships |
| videos | YouTube video metadata |
| video_categories | Video-category relationships |
| updates | UPSC and PCS announcements |
| update_categories | Update-category relationships |
| quizzes | Quiz information |
| quiz_categories | Quiz-category relationships |
| questions | Quiz questions |
| question_options | Answer options |
| enquiries | Contact form submissions |

### Database rules

1. Use UUID primary keys where specified.
2. Use foreign keys to maintain relationships.
3. Use timestamps for record creation and updates.
4. Use database constraints where appropriate.
5. Create indexes for frequently queried fields.
6. Use migrations for schema changes.
7. Never modify the production database schema casually.
8. Respect Row Level Security policies.
9. Never expose service-role credentials to the frontend.

If a relationship or schema decision is unclear, ask before implementing it.

---

## 7. Public Website Routes

Refer to `docs/PRODUCT_SPECIFICATION.md` for detailed requirements.

The planned public routes are:

```text
/
 /about
 /current-affairs
 /current-affairs/[slug]
 /study-resources
 /study-resources/[slug]
 /videos
 /videos/[slug]
 /updates
 /updates/[slug]
 /practice
 /practice/[slug]
 /contact
```

The planned admin routes are:

```text
/admin/login
/admin
/admin/articles
/admin/resources
/admin/videos
/admin/updates
/admin/quizzes
/admin/enquiries
```

Do not implement every route at once. Follow the development roadmap.

---

## 8. Coding Standards

### General principles

- Write readable, maintainable code.
- Prefer simple solutions over unnecessary abstractions.
- Use TypeScript properly.
- Avoid unnecessary `any` types.
- Use meaningful variable and function names.
- Keep functions focused on one responsibility.
- Avoid duplicated business logic.
- Keep components reasonably small.
- Do not introduce unnecessary dependencies.

### Frontend

- Use Server Components by default.
- Use Client Components only when interactivity requires them.
- Keep API communication in reusable service modules.
- Separate UI components from business logic.
- Use reusable layouts and components.
- Handle loading, error and empty states.
- Use semantic HTML.
- Maintain accessibility.

### Backend

- Keep routes, controllers, services and database operations separated.
- Validate incoming requests.
- Use centralized error handling.
- Keep secrets in environment variables.
- Implement authentication and authorization through middleware.
- Never trust user-supplied roles or permissions.
- Return consistent API responses.

### TypeScript

- Define interfaces or types for API requests and responses.
- Avoid unnecessary type assertions.
- Avoid disabling TypeScript checks to hide errors.
- Keep shared types organized.

---

## 9. API Conventions

The backend should use REST API conventions.

Planned API prefix:

```text
/api/v1
```

Example endpoints:

```text
GET     /api/v1/health
GET     /api/v1/auth/me

GET     /api/v1/categories
GET     /api/v1/categories/admin
POST    /api/v1/categories
PATCH   /api/v1/categories/:id
PATCH   /api/v1/categories/:id/status
DELETE  /api/v1/categories/:id

GET     /api/v1/articles
GET     /api/v1/articles/:slug
GET     /api/v1/articles/admin
GET     /api/v1/articles/admin/:id
POST    /api/v1/articles
PATCH   /api/v1/articles/:id
PATCH   /api/v1/articles/:id/publish
PATCH   /api/v1/articles/:id/unpublish
PATCH   /api/v1/articles/:id/archive
DELETE  /api/v1/articles/:id

GET     /api/v1/resources
GET     /api/v1/resources/:slug
GET     /api/v1/resources/admin
GET     /api/v1/resources/admin/:id
POST    /api/v1/resources/upload
POST    /api/v1/resources
PATCH   /api/v1/resources/:id
PATCH   /api/v1/resources/:id/publish
PATCH   /api/v1/resources/:id/unpublish
DELETE  /api/v1/resources/:id

GET     /api/v1/videos
GET     /api/v1/videos/:slug
GET     /api/v1/videos/admin
GET     /api/v1/videos/admin/:id
POST    /api/v1/videos
POST    /api/v1/videos/sync-youtube
PATCH   /api/v1/videos/:id
PATCH   /api/v1/videos/:id/publish
PATCH   /api/v1/videos/:id/unpublish
DELETE  /api/v1/videos/:id

GET     /api/v1/updates
GET     /api/v1/updates/:slug
GET     /api/v1/updates/admin
GET     /api/v1/updates/admin/:id
POST    /api/v1/updates
PATCH   /api/v1/updates/:id
PATCH   /api/v1/updates/:id/publish
PATCH   /api/v1/updates/:id/unpublish
DELETE  /api/v1/updates/:id

GET     /api/v1/questions
GET     /api/v1/questions/:slug
POST    /api/v1/questions/:slug/check
GET     /api/v1/questions/admin
GET     /api/v1/questions/admin/:id
POST    /api/v1/questions
PATCH   /api/v1/questions/:id
PATCH   /api/v1/questions/:id/publish
PATCH   /api/v1/questions/:id/unpublish
DELETE  /api/v1/questions/:id

GET     /api/v1/quizzes
GET     /api/v1/quizzes/:slug
POST    /api/v1/quizzes/:slug/attempts
GET     /api/v1/quizzes/attempts/:attemptId
PUT     /api/v1/quizzes/attempts/:attemptId/answers
POST    /api/v1/quizzes/attempts/:attemptId/submit
GET     /api/v1/quizzes/admin
GET     /api/v1/quizzes/admin/:id
POST    /api/v1/quizzes
PATCH   /api/v1/quizzes/:id
PATCH   /api/v1/quizzes/:id/publish
PATCH   /api/v1/quizzes/:id/unpublish
DELETE  /api/v1/quizzes/:id

POST    /api/v1/enquiries
```

These are examples of the intended API structure. Confirm existing route implementations before creating new ones.

### API requirements

- Use appropriate HTTP methods.
- Return correct HTTP status codes.
- Validate request parameters and bodies.
- Handle errors consistently.
- Add pagination to collection endpoints.
- Restrict administrative operations to authorized users.

---

## 10. Authentication and Security

Security is a core requirement.

AI assistants must:

1. Never expose Supabase service-role keys.
2. Never commit `.env` files.
3. Never trust frontend-only authorization.
4. Verify JWT tokens on protected backend endpoints.
5. Validate all incoming data.
6. Enforce role-based permissions.
7. Respect database RLS policies.
8. Restrict file types and sizes.
9. Avoid exposing private enquiries.
10. Use secure production configuration.

Public visitors should not need authentication to read published educational content.

---

## 11. Performance Requirements

The website must be designed for a fast experience, particularly for users accessing it from India.

### Targets

| Metric | Target |
|---|---:|
| LCP | ≤ 2.5 seconds |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |
| Lighthouse performance | 90+ |

### Performance guidelines

- Prefer static rendering for public content.
- Use ISR and caching where appropriate.
- Use Server Components by default.
- Optimize images.
- Optimize font loading.
- Lazy-load YouTube embeds.
- Avoid unnecessary API requests.
- Use pagination.
- Avoid unnecessarily large dependencies.
- Keep backend and database deployment regions geographically close.
- Measure production performance rather than judging only by development-server speed.

These metrics are targets, not guarantees.

---

## 12. Content Management Rules

The educator must be able to manage content without writing code.

Planned content workflow:

```text
Create content
      ↓
Save draft
      ↓
Review content
      ↓
Publish
      ↓
Display on public website
```

The system should support:

- Drafts.
- Editing.
- Publishing.
- Unpublishing.
- Content previews.
- Relevant categories.
- SEO metadata.

AI assistants must not invent educational facts, examination dates, official announcements or citations.

Educational content should be supplied or verified by the educator.

---

## 13. AI Coding Assistant Rules

These instructions are mandatory when working on the repository.

### Before writing code

1. Read this file.
2. Inspect the existing repository.
3. Read the relevant project documentation.
4. Identify existing patterns and conventions.
5. Understand the affected files.
6. Explain the implementation plan for substantial changes.

### While writing code

1. Make small, focused changes.
2. Reuse existing components and utilities.
3. Do not duplicate existing functionality.
4. Do not silently change architectural decisions.
5. Do not install unnecessary packages.
6. Do not rewrite working files without a clear reason.
7. Do not invent missing requirements.
8. Keep security and performance in mind.

### After writing code

1. Explain what changed.
2. Explain important implementation decisions.
3. Run relevant checks.
4. Fix errors introduced by the changes.
5. Mention any remaining limitations.
6. Update documentation if architecture or behavior changes.

### Never do these things

- Generate the entire application in one prompt.
- Replace Express with Next.js Route Handlers.
- Switch databases without approval.
- Introduce microservices.
- Add Kubernetes or complex infrastructure without approval.
- Add student accounts to the MVP without approval.
- Introduce payment functionality without approval.
- Hardcode secrets.
- Disable security checks to make code work.
- Claim a feature is complete without testing it.

---

## 14. Development Workflow

Every feature should follow this process:

```text
Requirement
    ↓
Understand existing code
    ↓
Plan implementation
    ↓
Define API contract
    ↓
Implement backend
    ↓
Test backend
    ↓
Implement frontend
    ↓
Integrate
    ↓
Test complete workflow
    ↓
Update documentation
```

Use Git commits after meaningful milestones.

Suggested commit naming:

```text
feat: add article listing API
feat: implement admin login
fix: resolve article publishing error
refactor: improve API error handling
docs: update database documentation
test: add article API tests
```

---

## 15. Source of Truth and Decision Management

Project documentation should be treated as the source of truth.

| Document | Responsibility |
|---|---|
| PROJECT_REQUIREMENTS.md | What the product must achieve |
| PRODUCT_SPECIFICATION.md | How product features should behave |
| TECH_STACK.md | Technologies and tools |
| ARCHITECTURE.md | System architecture and data flow |
| DATABASE_SCHEMA.md | Database structure |
| DEVELOPMENT_ROADMAP.md | Implementation sequence |
| AI_CONTEXT.md | Rules and context for AI assistants |

If documents conflict:

1. Do not silently choose one.
2. Identify the conflicting statements.
3. Explain the implications.
4. Ask the project owner to confirm the decision.
5. Update the relevant documentation after approval.

Explicitly confirmed decisions made by the project owner take precedence over earlier proposals.

---

## 16. Current Project Status

At the time of writing:

- [x] Project requirements documented.
- [x] Product specification documented.
- [x] Technology stack proposed.
- [x] Architecture documented.
- [x] Database schema drafted.
- [x] Development roadmap documented.
- [x] AI development context documented.
- [x] GitHub repository created.
- [x] Repository structure initialized.
- [x] Frontend initialized.
- [x] Backend initialized.
- [x] Database configured.
- [x] Development started.
- [x] Data protection, soft-deletion archival, PDF versioning, and independent PDF backup system implemented (`docs/DISASTER_RECOVERY.md`).

### Pending Product Decisions

#### YouTube Channel Sync — Deferred

- YouTube Channel Sync implementation (`POST /api/v1/videos/sync-youtube` and `/admin/videos` UI) is complete.
- Automated tests (mocked `fetch` + in-memory Prisma) and build checks have passed.
- Live integration has **not** been configured or tested.
- `YOUTUBE_API_KEY` has not been configured in `apps/api/.env`.
- No videos have been imported from the live channel (`@SATENDERGEOTECHUPSC`).
- Live sync is intentionally deferred until Aryan discusses with Satender (Mama) whether he wants YouTube videos displayed on the academy website.
- Do **not** configure `YOUTUBE_API_KEY`, execute live sync, or import videos until explicit approval is received.

---

## Final Instruction

**Build with understanding, not blind code generation.**

The goal is to create a reliable educational platform while maintaining clean engineering practices.

AI assistants should help accelerate development, explain unfamiliar concepts and identify mistakes. They should never make important technical decisions silently or turn a manageable project into an unnecessarily complex system.