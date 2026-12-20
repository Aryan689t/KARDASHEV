# ARCHITECTURE.md

# Kardashev SK Academy UPSC — System Architecture

**Project:** Kardashev SK Academy UPSC  
**Document:** System Architecture  
**Status:** Proposed — Initial MVP  
**Last Updated:** December 2026

---

# 1. Architecture Overview

Kardashev SK Academy will follow a modular, client-server architecture with a separately deployed frontend and backend.

The application consists of three primary layers:

1. **Presentation Layer:** Next.js frontend.
2. **Application Layer:** Node.js and Express backend.
3. **Data Layer:** Supabase PostgreSQL, Authentication and Storage.

The architecture is designed to support a public educational website and a secure content management dashboard.

### Primary architectural goals

- Fast public-facing pages.
- Separation of frontend and backend responsibilities.
- Secure administrative operations.
- Centralized business logic.
- Efficient database communication.
- Simple content publishing workflows.
- Maintainability and future scalability.

---

# 2. High-Level System Architecture

```mermaid
flowchart TD
    A["Students / Public Visitors"] --> B["Next.js Frontend"]
    C["Satender Sir / Administrator"] --> B

    B --> D["Express REST API"]

    D --> E["Authentication Middleware"]
    E --> F["Controllers"]
    F --> G["Service Layer"]

    G --> H["Supabase PostgreSQL"]
    G --> I["Supabase Storage"]
    E --> J["Supabase Auth"]

    B --> K["YouTube Embeds"]

    L["GitHub"] --> M["Deployment Pipeline"]
    M --> B
    M --> D
```

### Component responsibilities

| Component | Responsibility |
|---|---|
| Next.js | User interface, routing, rendering and SEO |
| Express | API endpoints and business logic |
| Supabase PostgreSQL | Persistent application data |
| Supabase Auth | Administrator authentication |
| Supabase Storage | Educational files and uploaded assets |
| YouTube | Video hosting |
| GitHub | Source code and version control |
| Vercel | Frontend deployment |
| Backend Hosting | Express API deployment |

---

# 3. Frontend Architecture

**Technology:** Next.js + React + TypeScript

The frontend will contain two major areas:

1. Public website.
2. Administrative dashboard.

## 3.1 Public Website

The public website will be accessible without authentication.

Main sections:

- Homepage.
- About the Academy.
- Current Affairs.
- Study Resources.
- Video Lectures.
- UPSC and PCS Updates.
- Practice and MCQs.
- Contact.

### Rendering strategy

Public pages should use the most efficient rendering approach for their content.

| Page Type | Preferred Rendering |
|---|---|
| Homepage | Static generation with revalidation |
| About | Static generation |
| Current Affairs listing | Static or cached rendering |
| Individual articles | Static generation with revalidation |
| Study Resources | Static or cached rendering |
| Individual resources | Static or cached rendering |
| Video listings | Static or cached rendering |
| Exam updates | Cached rendering with revalidation |
| Practice pages | Static shell with interactive quiz components |
| Contact | Static page with API submission |

The frontend should not fetch all website data again whenever a visitor navigates between pages.

## 3.2 Administrative Dashboard

The admin dashboard will be accessible only to authorized administrators.

Main sections:

- Dashboard overview.
- Article management.
- Resource management.
- Video management.
- Exam update management.
- Quiz management.
- Enquiry management.

The dashboard will use authenticated API requests to communicate with the Express backend.

Administrative pages may use dynamic rendering where required.

---

# 4. Backend Architecture

**Technology:** Node.js + Express + TypeScript

The backend will be an independent REST API.

It will be responsible for business logic, data validation, authentication verification, authorization and database operations.

## 4.1 Backend Request Lifecycle

Every API request will follow a structured processing flow.

```mermaid
flowchart TD
    A["Incoming HTTP Request"] --> B["CORS and Common Middleware"]
    B --> C["Route Matching"]
    C --> D{"Authentication Required?"}
    D -->|Yes| E["Verify Supabase JWT"]
    D -->|No| F["Request Validation"]
    E --> F
    F --> G["Controller"]
    G --> H["Service Layer"]
    H --> I["Database / Storage"]
    I --> J["Response"]
```

### Backend layers

**Routes**

Define the API endpoints and connect them to middleware and controllers.

**Controllers**

Receive requests, invoke services and return appropriate HTTP responses.

**Services**

Contain the actual business logic.

**Middleware**

Handle authentication, authorization, rate limiting, request logging and error handling.

**Validators**

Validate incoming request bodies, query parameters and route parameters.

**Database Layer**

Handle database queries and interactions with Supabase.

## 4.2 Proposed Backend Structure

```text
backend/
└── src/
    ├── config/
    │   ├── env.ts
    │   ├── supabase.ts
    │   └── cors.ts
    │
    ├── routes/
    │   ├── article.routes.ts
    │   ├── resource.routes.ts
    │   ├── video.routes.ts
    │   ├── update.routes.ts
    │   ├── quiz.routes.ts
    │   └── contact.routes.ts
    │
    ├── controllers/
    │   ├── article.controller.ts
    │   ├── resource.controller.ts
    │   ├── video.controller.ts
    │   ├── update.controller.ts
    │   ├── quiz.controller.ts
    │   └── contact.controller.ts
    │
    ├── services/
    │   ├── article.service.ts
    │   ├── resource.service.ts
    │   ├── video.service.ts
    │   ├── update.service.ts
    │   ├── quiz.service.ts
    │   └── contact.service.ts
    │
    ├── middleware/
    │   ├── authenticate.ts
    │   ├── authorize.ts
    │   ├── validate.ts
    │   ├── rateLimiter.ts
    │   └── errorHandler.ts
    │
    ├── validators/
    ├── utils/
    ├── types/
    ├── app.ts
    └── server.ts
```

This is the proposed organization. Modules can be introduced gradually as features are implemented.

---

# 5. Frontend and Backend Communication

The Next.js application and Express API will communicate using REST over HTTPS.

### Example production URLs

```text
Frontend:
https://www.kardashevskacademy.com

Backend:
https://api.kardashevskacademy.com
```

These are proposed domain conventions, not confirmed purchased domains.

### API request example

A student opens a current affairs article.

```text
Student
   |
   v
Next.js Article Page
   |
   v
Express API
   |
   v
Article Controller
   |
   v
Article Service
   |
   v
Supabase PostgreSQL
   |
   v
Article Data
   |
   v
Next.js renders the article
```

### API conventions

- API prefix: `/api/v1`
- Implemented modules: `health`, `auth` (`/me`), `categories`, `articles`, and `resources` (public read-only + protected CRUD/publish/unpublish).
- Current Affairs CMS connected end-to-end: `/admin/current-affairs` (Tiptap JSONB editor) and public `/current-affairs` + `/current-affairs/[slug]` (`TiptapRenderer`) backed by Express + Prisma + Supabase PostgreSQL.
- Study Resources CMS connected end-to-end: `/admin/study-resources` and public `/study-resources` + `/study-resources/[slug]` backed by Express + Prisma, supporting both Supabase Storage PDF uploads (`POST /api/v1/resources/upload` into `SUPABASE_STORAGE_BUCKET`, with magic-byte/20 MB validation and orphan cleanup on replace/delete) and external URLs (`fileType = "text/uri-list"`).
- Data format: JSON.
- Communication: HTTPS.
- Authentication: Supabase access token where required.
- HTTP methods: GET, POST, PUT/PATCH and DELETE.
- Consistent error response structure.
- Request validation before business logic execution.

Example response:

```json
{
  "success": true,
  "data": {
    "title": "Example Current Affairs Article",
    "slug": "example-current-affairs"
  }
}
```

Example error response:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid article data"
  }
}
```

---

# 6. Database Architecture

**Database:** PostgreSQL  
**Platform:** Supabase

The database will be the central source of truth for application content.

### Initial logical entities

| Entity | Purpose |
|---|---|
| Admin Users / Profiles | Administrator information and roles |
| Articles | Current affairs and educational articles |
| Categories | Subject and content categorization |
| Resources | PDFs and study materials |
| Videos | YouTube video metadata |
| Updates | UPSC and PCS notifications |
| Quizzes | Quiz information |
| Questions | MCQ questions and options |
| Quiz Submissions | Submitted answers and results |
| Enquiries | Contact form submissions |

Relationships, fields, constraints and indexes will be documented separately in `DATABASE_SCHEMA.md`.

### Database access principle

The Express backend will be the primary application data-access layer.

The frontend must not use privileged database credentials.

The backend will use appropriately scoped Supabase credentials and enforce authorization.

---

# 7. Authentication and Authorization Architecture

**Authentication Provider:** Supabase Auth

The initial MVP requires authentication for administrators, not ordinary visitors.

### Administrator login flow

```mermaid
sequenceDiagram
    participant A as Administrator
    participant F as Next.js
    participant S as Supabase Auth
    participant B as Express API

    A->>F: Submit login credentials
    F->>S: Authenticate
    S-->>F: Access token and session
    F->>B: Request with access token
    B->>S: Verify token
    S-->>B: Verified identity
    B->>B: Check administrator permissions
    B-->>F: Authorized response
```

### Security requirements

- Verify access tokens on protected backend requests.
- Validate administrator permissions on the server.
- Do not rely on frontend route protection alone.
- Keep privileged Supabase credentials server-side.
- Use secure session handling.
- Apply appropriate token expiration and refresh handling.
- Restrict administrative API access by role.

The backend must distinguish between authentication (who the user is) and authorization (what the user can do).

In the implemented foundation:
- Express verifies incoming `Bearer` tokens via `supabase.auth.getUser(token)`, then checks the `profiles` table (`is_active` and `role`: `educator` | `technical_admin`) and exposes `GET /api/v1/auth/me`.
- Next.js manages SSR session cookies via `@supabase/ssr` middleware on `/admin/*`, provides `/admin/login`, and verifies admin access against `/api/v1/auth/me`.

---

# 8. Content Publishing Architecture

Content publishing is one of the most important workflows in the system.

Satender Sir should be able to create, edit and publish content without technical assistance.

### Article publishing workflow

```mermaid
flowchart TD
    A["Administrator Login"] --> B["Open Admin Dashboard"]
    B --> C["Create Article"]
    C --> D["Enter Article Content"]
    D --> E["Save as Draft"]
    E --> F["Review Content"]
    F --> G{"Ready to Publish?"}
    G -->|No| D
    G -->|Yes| H["Publish Article"]
    H --> I["Express API Validates Data"]
    I --> J["Save in PostgreSQL"]
    J --> K["Trigger Cache Revalidation"]
    K --> L["Article Available Publicly"]
```

### Content states

The initial content publishing system should support:

- Draft.
- Published.
- Archived.

Only published content should be visible through public APIs.

### Cache revalidation

When an administrator publishes or updates an article:

1. The backend validates and saves the content.
2. The backend securely triggers a revalidation endpoint in Next.js.
3. Next.js refreshes the relevant cached page or data.
4. Visitors receive the latest published content.

The revalidation endpoint must be protected using a server-side secret.

---

# 9. File Upload Architecture

**Storage:** Supabase Storage

Study resources and other educational files will be stored in Supabase Storage.

### Upload flow

```mermaid
flowchart TD
    A["Administrator Selects PDF"] --> B["Next.js Admin Dashboard"]
    B --> C["Express Backend Validates Request"]
    C --> D["Verify Administrator Permissions"]
    D --> E["Upload to Supabase Storage"]
    E --> F["Save File Metadata in PostgreSQL"]
    F --> G["Return Upload Result"]
    G --> H["Resource Available on Website"]
```

### File security

- Validate file extensions and actual file types.
- Enforce upload size limits.
- Restrict upload operations to authorized administrators.
- Store file metadata in PostgreSQL.
- Use appropriate public or private storage policies.
- Avoid exposing private files through unrestricted public URLs.

---

# 10. Quiz Architecture

The initial quiz system will allow visitors to attempt MCQs without creating an account.

### Quiz flow

1. Visitor opens a quiz.
2. Frontend fetches published questions.
3. Visitor selects answers.
4. Frontend submits answers to Express.
5. Backend validates the submission.
6. Backend calculates the score.
7. Result is returned to the frontend.

### Important security rule

Correct answers must not be exposed in public quiz-fetching API responses before submission.

The backend must calculate the score rather than trusting a score submitted by the browser.

Anonymous quiz results may be stored or processed according to the final product requirements.

---

# 11. Caching and Performance Architecture

Performance is a primary architectural requirement.

### Public content

Public content such as articles, resources and video listings should be cached wherever appropriate.

Preferred approach:

- Static generation for stable pages.
- Revalidation after publishing or editing content.
- Cacheable public API responses.
- Pagination for large collections.
- Optimized images and lazy-loaded video embeds.

### Administrative content

Administrative operations should generally use authenticated, non-public API requests.

Private dashboard data must never be placed in a shared public cache.

### Network optimization

- Deploy the database in Mumbai.
- Choose a backend hosting region close to the database.
- Use Vercel's CDN for static asset delivery.
- Avoid unnecessary cross-region requests.
- Minimize the number of API calls required for a page.
- Use appropriate database indexes.

### Performance monitoring

Monitor:

- Largest Contentful Paint.
- Interaction to Next Paint.
- Cumulative Layout Shift.
- API response times.
- Database query performance.
- Failed requests.

Target Core Web Vitals:

| Metric | Target |
|---|---|
| LCP | ≤ 2.5 seconds |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |

Targets should be measured on real production pages and realistic devices.

---

# 12. Deployment Architecture

The frontend and backend will be deployed independently.

```mermaid
flowchart TD
    A["GitHub Repository"] --> B["Deployment Pipeline"]

    B --> C["Vercel"]
    B --> D["Backend Hosting Provider"]

    C --> E["Next.js Frontend"]
    D --> F["Express REST API"]

    E --> F
    F --> G["Supabase Mumbai"]
    F --> H["Supabase Storage"]
    F --> I["Supabase Auth"]
```

### Deployment responsibilities

| Service | Deployment Responsibility |
|---|---|
| GitHub | Source code |
| Vercel | Next.js frontend |
| Backend Host | Express application |
| Supabase | Database, authentication and storage |

The backend hosting provider is still to be finalized.

### Environment separation

The project should maintain separate development and production configurations.

Where practical, development and production should use separate Supabase projects to avoid accidental modification of production data.

---

# 13. Security Architecture

Security must be enforced across all layers.

### Frontend

- Do not expose privileged credentials.
- Use HTTPS.
- Validate forms for usability.
- Avoid storing sensitive information unnecessarily.
- Protect administrative page access.

### Backend

- Verify administrator authentication.
- Enforce role-based permissions.
- Validate every incoming request.
- Apply rate limiting.
- Configure CORS for approved origins.
- Use centralized error handling.
- Avoid leaking internal errors or secrets.

### Database

- Apply appropriate Row Level Security policies.
- Restrict database permissions.
- Keep service-role credentials private.
- Use appropriate constraints and indexes.
- Protect private resources.

### General

- Use environment variables for secrets.
- Avoid committing `.env` files.
- Keep dependencies updated.
- Log important administrative operations without recording passwords or tokens.

---

# 14. Error Handling and Logging

The backend should use centralized error handling.

Expected error categories:

- Validation errors.
- Authentication errors.
- Authorization errors.
- Resource not found.
- Database errors.
- External service errors.
- Internal server errors.

The API should return consistent HTTP status codes and response formats.

Production logging should capture:

- Request failures.
- Unexpected exceptions.
- Important administrative actions.
- External service failures.
- API response times.

Sensitive information must not be included in logs.

---

# 15. Scalability and Future Extensions

The initial architecture should remain modular enough to support future requirements.

Potential future additions:

- Student accounts.
- Personalized student dashboards.
- Paid courses and payment gateways.
- Advanced examination systems.
- Background workers.
- Scheduled notifications.
- Email automation.
- Analytics and reporting.
- AI-powered educational assistance.

These features are not required for the initial MVP.

A separate worker or queue system should only be introduced when actual background-processing requirements justify it.

Microservices and Kubernetes are not required for the initial architecture.

---

# 16. Architectural Decisions

| Decision | Selected Approach | Reason |
|---|---|---|
| Frontend | Next.js | React-based rendering and SEO |
| Backend | Express.js | Independent REST API and backend learning |
| Communication | REST over HTTPS | Simple frontend/backend separation |
| Database | Supabase PostgreSQL | Managed relational database |
| Authentication | Supabase Auth | Managed authentication |
| Storage | Supabase Storage | Managed file storage |
| Public rendering | Static generation and caching | Faster content delivery |
| Admin access | Protected backend APIs | Secure content management |
| Video hosting | YouTube | Reuse existing video library |
| Frontend hosting | Vercel | Next.js deployment support |
| Backend hosting | To be finalized | Independent Express deployment |

---

# 17. Open Architectural Decisions

The following decisions should be finalized during implementation planning:

1. Exact frontend and backend deployment providers.
2. Final domain and API subdomain.
3. Final administrator role permissions.
4. Supabase storage bucket structure.
5. Database access implementation: Prisma confirmed (`apps/api/prisma/schema.prisma` and `0001_init` migration generated; live Supabase application pending credentials).
6. Exact caching and revalidation strategy.
7. Contact enquiry email notification provider.
8. Backup and recovery strategy.
9. Development and production environment setup.

---

# 18. Final Architectural Principle

Kardashev SK Academy should remain a modular monolithic application with a separately deployed frontend and backend.

The system should be simple enough to build and maintain while providing a reliable foundation for future growth.

**The architecture must prioritize three things:**

1. Students should be able to access educational content quickly.
2. Satender Sir should be able to publish content independently.
3. The application should remain secure, understandable and maintainable as it grows.

The goal is not to build the most complicated architecture. The goal is to build a dependable educational platform that solves the actual needs of the academy.