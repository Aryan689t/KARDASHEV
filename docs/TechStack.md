# TECH_STACK.md

# Kardashev SK Academy UPSC — Technology Stack

**Project:** Kardashev SK Academy UPSC  
**Document:** Technology Stack  
**Status:** Proposed — Initial MVP  
**Last Updated:** December 2026

---

## 1. Overview

Kardashev SK Academy will use a modern, full-stack JavaScript/TypeScript architecture.

The application will have a separate frontend and backend:

- **Frontend:** Next.js with TypeScript
- **Backend:** Node.js with Express.js and TypeScript
- **Database:** PostgreSQL through Supabase
- **Authentication:** Supabase Auth
- **File Storage:** Supabase Storage
- **ORM:** Prisma (with Supabase PostgreSQL)
- **Frontend Hosting:** Vercel
- **Backend Hosting:** A suitable Node.js hosting provider

The primary engineering priorities are performance, maintainability, security, scalability and ease of content management.

---

## 2. Frontend

### 2.1 Next.js

**Technology:** Next.js  
**Language:** TypeScript  
**Framework:** React

Next.js will power the public-facing website and the administrative dashboard.

Responsibilities:

- Website pages and layouts.
- Client-side interactivity.
- Routing and navigation.
- Server-side rendering where appropriate.
- Static generation for public content.
- Search engine optimization.
- Image and font optimization.
- Communication with the Express backend.

**Rendering strategy:**

- Prefer Static Site Generation (SSG) for public pages wherever possible.
- Use Incremental Static Regeneration (ISR) or appropriate caching for frequently updated content.
- Use Server Components by default.
- Use Client Components only when browser-side interactivity is required.
- Use dynamic rendering only when necessary.

**Reason for selection:**

Next.js provides routing, rendering, SEO capabilities and performance optimizations within the React ecosystem.

### 2.2 TypeScript

TypeScript will be used throughout the frontend and backend.

Benefits:

- Static type checking.
- Better code maintainability.
- Improved developer experience.
- Fewer runtime errors caused by incorrect data structures.
- Shared understanding of API request and response types.

### 2.3 Tailwind CSS

Tailwind CSS will be used for styling.

Responsibilities:

- Responsive layouts.
- Consistent spacing and typography.
- Reusable styling patterns.
- Responsive design across desktop, tablet and mobile.

### 2.4 UI Components and Icons

| Technology | Purpose |
|---|---|
| shadcn/ui | Reusable and accessible UI components |
| Lucide React | Icons |
| Tailwind CSS | Styling |
| React Hook Form | Form management |
| Zod | Form and data validation |

These libraries will be introduced when required rather than installed all at once.

---

## 3. Backend

### 3.1 Node.js

Node.js will provide the runtime environment for the backend.

### 3.2 Express.js

Express.js will be used to build an independent REST API.

Responsibilities:

- API endpoint management.
- Request and response handling.
- Business logic.
- Authentication and authorization middleware.
- Input validation.
- Error handling.
- Database communication.
- Administrative operations.
- Contact form processing.
- Quiz submission and result processing.

### 3.3 Backend Architecture

The backend will follow a modular layered architecture.

Proposed structure:

```text
backend/
└── src/
    ├── config/
    ├── routes/
    ├── controllers/
    ├── services/
    ├── middleware/
    ├── validators/
    ├── utils/
    ├── types/
    └── server.ts
```

Responsibilities:

- **Routes:** Define API endpoints.
- **Controllers:** Handle incoming requests and outgoing responses.
- **Services:** Contain business logic.
- **Middleware:** Handle authentication, authorization and common request processing.
- **Validators:** Validate incoming data.
- **Config:** Manage environment configuration and external service connections.
- **Utils:** Contain reusable helper functions.

### 3.4 API Communication

The frontend and backend will communicate through REST APIs over HTTPS.

Example endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/categories | Fetch active categories |
| POST | /api/v1/categories | Create a category (Admin) |
| GET | /api/v1/articles | Fetch published articles (paginated) |
| GET | /api/v1/articles/:slug | Fetch an individual published article |
| POST | /api/v1/articles/admin | Create a draft article (Admin) |
| PATCH | /api/v1/articles/admin/:id | Update an article (Admin) |
| PATCH | /api/v1/articles/admin/:id/publish | Publish an article (Admin) |
| PATCH | /api/v1/articles/admin/:id/archive | Archive an article (Admin) |
| DELETE | /api/v1/articles/admin/:id | Delete an article (Admin) |
| GET | /api/v1/resources | Fetch study resources |
| POST | /api/v1/enquiries | Submit a contact enquiry |
| GET | /api/v1/videos | Fetch video information |
| GET | /api/v1/updates | Fetch exam and notification updates |
| GET | /api/v1/quizzes | Fetch available quizzes |
| POST | /api/v1/quizzes/:id/submit | Submit quiz answers |

Administrative endpoints must require appropriate authentication and authorization.

---

## 4. Database

### 4.1 PostgreSQL

PostgreSQL will be the primary relational database.

It will store:

- Articles and current affairs content.
- Study resources and metadata.
- Video information.
- Exam and notification updates.
- Quiz questions and answers.
- Administrative user information.
- Contact enquiries.
- Content categories and related records.

### 4.2 Supabase

Supabase will provide managed PostgreSQL infrastructure and supporting services.

Services used:

| Supabase Service | Purpose |
|---|---|
| PostgreSQL | Main relational database |
| Supabase Auth | Administrator authentication |
| Supabase Storage | PDF and file storage |
| Row Level Security | Database-level access control |

### 4.3 Database Region

**Preferred region: Mumbai, India (ap-south-1).**

The primary audience is expected to access the website from India.

Selecting a geographically appropriate database region will help reduce network latency between the application and database.

The region must be selected when creating the Supabase project because changing regions requires migration to another project.

### 4.4 Database Access

The backend will be responsible for database access.

The frontend should not receive privileged database credentials.

Supabase's service-role credentials must remain on the server and must never be exposed to the browser.

---

## 5. Authentication and Authorization

**Technology:** Supabase Auth

Supabase Auth will manage administrator authentication.

Initial requirements:

- Secure administrator login.
- Session management.
- Protected administrative endpoints.
- Role-based authorization where required.
- Secure logout.
- Server-side permission checks.

Initial user roles:

1. Educator / Content Administrator.
2. Technical Administrator.

Public visitors will not need accounts for the MVP.

Authentication and authorization must be enforced by the backend, not merely by hiding frontend components.

---

## 6. File Storage

**Technology:** Supabase Storage

Supabase Storage will be used for:

- Study material PDFs.
- Educational documents.
- Article images.
- Other uploaded educational resources.

Requirements:

- Appropriate storage access policies.
- Public access only for intended public resources.
- Restricted access for private files.
- File type and size validation.
- Secure upload handling.

Large files should not unnecessarily pass through the application server if a secure direct-upload approach is appropriate.

---

## 7. Content Management

Satender Sir should be able to publish and manage educational content without writing code.

The administrative dashboard will provide:

- Article creation and editing.
- Draft and published states.
- Study resource uploads.
- Video management.
- Exam notification management.
- Quiz management.
- Enquiry management.

### Rich Text Editor

**Proposed technology:** Tiptap.

It will provide a rich text editing experience for educational articles.

The editor should support:

- Headings.
- Paragraphs.
- Lists.
- Links.
- Images.
- Tables.
- Emphasis and formatting.

The stored content format should be structured and safe to render.

---

## 8. Video Integration

**Platform:** YouTube

Existing educational videos will be embedded from the academy's YouTube channel.

The website will not independently host video files.

Requirements:

- YouTube video embedding.
- Video titles and descriptions.
- Subject and topic categorization.
- Featured video sections.
- Lazy loading of video embeds.

---

## 9. Hosting and Deployment

### 9.1 Frontend Hosting

**Proposed platform:** Vercel

Vercel will host the Next.js application.

Expected benefits:

- CDN-based asset delivery.
- Next.js deployment support.
- Preview deployments.
- GitHub integration.
- Production deployment workflows.

### 9.2 Backend Hosting

The Express backend will be deployed independently using a Node.js-compatible hosting provider.

The selected provider must support:

- Node.js applications.
- Environment variables.
- HTTPS.
- Production logging.
- Reliable application restarts.
- Suitable deployment regions.

The final provider will be selected after evaluating cost, reliability and regional latency.

### 9.3 Deployment Workflow

Proposed workflow:

1. Developer pushes code to GitHub.
2. Changes are reviewed and tested.
3. Frontend is deployed through Vercel.
4. Backend is deployed through its hosting provider.
5. Production environment variables are configured securely.
6. Application health and performance are verified.

---

## 10. Performance Requirements

Performance is a core product requirement.

The website must feel responsive on ordinary mobile devices and typical Indian internet connections.

### 10.1 Frontend Performance

- Use static generation for suitable public pages.
- Avoid unnecessary client-side JavaScript.
- Minimize unnecessary component hydration.
- Optimize images with Next.js Image.
- Use optimized fonts.
- Lazy-load videos and heavy components.
- Avoid large third-party libraries when lightweight alternatives exist.
- Use pagination for large content collections.

### 10.2 Backend Performance

- Avoid unnecessary database queries.
- Use appropriate database indexes.
- Implement pagination.
- Fetch only the required fields.
- Avoid N+1 query problems.
- Cache suitable public responses.
- Keep backend infrastructure geographically close to the database where possible.

### 10.3 Performance Targets

Initial engineering targets:

| Metric | Target |
|---|---|
| Largest Contentful Paint (LCP) | ≤ 2.5 seconds |
| Interaction to Next Paint (INP) | ≤ 200 ms |
| Cumulative Layout Shift (CLS) | ≤ 0.1 |
| Lighthouse Performance | Aim for 90+ on key public pages |

These are targets to measure and improve, not guaranteed results. Testing should include real devices and realistic network conditions.

---

## 11. Security Requirements

Security must be implemented at both frontend and backend levels.

Requirements:

- Validate all incoming API data.
- Use secure environment variables.
- Never expose privileged Supabase keys.
- Protect administrator routes and endpoints.
- Apply role-based authorization.
- Use HTTPS in production.
- Implement rate limiting for sensitive endpoints.
- Add spam protection to contact forms.
- Sanitize and safely render rich text content.
- Configure appropriate CORS policies.
- Avoid leaking sensitive information in error responses.
- Apply database Row Level Security where appropriate.

---

## 12. Testing and Quality Assurance

Proposed tools:

| Tool | Purpose |
|---|---|
| TypeScript | Static type checking |
| ESLint | Code quality |
| Playwright | End-to-end testing |
| Lighthouse | Performance auditing |
| Postman / Bruno | API testing |

Important testing scenarios:

- Public page loading.
- Article publishing.
- Administrator authentication.
- Unauthorized API access.
- PDF uploads and downloads.
- Contact form submissions.
- Quiz submissions.
- Responsive layouts.
- Production performance.

---

## 13. Development Tools

| Tool | Purpose |
|---|---|
| VS Code | Code editor |
| Git | Version control |
| GitHub | Source code hosting |
| npm | Package management |
| Postman / Bruno | API testing |
| Vercel | Frontend deployment |
| Supabase Dashboard | Database and infrastructure management |

---

## 14. Proposed Repository Structure

```text
kardashev-sk-academy/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   └── types/
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── utils/
│   │   └── server.ts
│   └── package.json
│
├── docs/
│   ├── PROJECT_REQUIREMENTS.md
│   ├── PRODUCT_SPECIFICATION.md
│   ├── TECH_STACK.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── DEVELOPMENT_ROADMAP.md
│   └── AI_CONTEXT.md
│
├── .gitignore
└── README.md
```

---

## 15. Technology Decisions Summary

| Area | Selected Technology | Status |
|---|---|---|
| Frontend | Next.js + React | Selected |
| Language | TypeScript | Selected |
| Styling | Tailwind CSS | Selected |
| Backend | Node.js + Express | Selected |
| API Architecture | REST | Selected |
| Database | PostgreSQL | Selected |
| Database Platform | Supabase | Selected |
| Database Region | Mumbai | Preferred |
| Authentication | Supabase Auth | Selected |
| File Storage | Supabase Storage | Selected |
| ORM | Prisma | Selected |
| UI Components | shadcn/ui | Proposed |
| Icons | Lucide React | Proposed |
| Forms | React Hook Form + Zod | Proposed |
| Rich Text Editor | Tiptap | Proposed |
| Video Hosting | YouTube | Selected |
| Frontend Hosting | Vercel | Proposed |
| Backend Hosting | To be finalized | Open |
| Version Control | Git + GitHub | Selected |
| Testing | Playwright | Proposed |

---

## 16. Out of Scope for the Initial Stack

The following technologies and infrastructure are not required for the initial MVP:

- Redis or a dedicated caching server.
- Microservices architecture.
- Kubernetes.
- Docker-based orchestration.
- Dedicated message queues.
- Separate AI/ML infrastructure.
- Independent video hosting infrastructure.
- Mobile application frameworks.

These may be considered later if actual product requirements justify them.

---

## 17. Future Scalability

The architecture should allow future additions without requiring a complete rewrite.

Potential future capabilities:

- Student accounts and dashboards.
- Paid courses and payment integration.
- Advanced examination and assessment systems.
- Email and notification services.
- Background workers for scheduled tasks.
- Analytics and reporting.
- AI-powered educational assistance.

These features are not part of the initial MVP.

---

## 18. Final Engineering Principle

The technology stack should serve the educational product, not make the product unnecessarily complicated.

The primary priorities are:

1. Fast and reliable experience for students.
2. Simple content publishing for the educator.
3. Secure administrative operations.
4. Maintainable code and clear architecture.
5. Reasonable infrastructure costs.
6. Ability to expand when the academy grows.

**A fast, reliable and useful educational platform is more important than using the largest possible number of technologies.**