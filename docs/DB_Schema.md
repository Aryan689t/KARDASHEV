# DATABASE_SCHEMA.md

# Kardashev SK Academy UPSC — Database Schema

**Project:** Kardashev SK Academy UPSC  
**Document:** Database Schema  
**Status:** Proposed — Initial MVP  
**Database:** PostgreSQL (Supabase)  
**Last Updated:** December 2026

---

# 1. Database Overview

Kardashev SK Academy will use PostgreSQL as its primary relational database through Supabase.

The database will store and manage:

- Administrator profiles and roles.
- Current affairs articles.
- Content categories.
- Study resources.
- YouTube video metadata.
- UPSC and State PCS notifications.
- MCQ quizzes and questions.
- Contact enquiries.

Supabase Auth will manage administrator authentication. Supabase Storage will manage uploaded educational files.

The database will act as the central source of truth for application content.

## 1.1 Database Design Principles

The schema should follow these principles:

1. Use relational tables wherever relationships exist.
2. Avoid unnecessary duplication of data.
3. Use foreign keys to maintain referential integrity.
4. Use UUIDs for primary keys.
5. Use timestamps to track creation and modification.
6. Use indexes for frequently queried fields.
7. Separate public content from administrative information.
8. Store rich educational content in a structured format.
9. Never expose correct quiz answers through public APIs before submission.
10. Design the schema to support future expansion without unnecessary complexity.

---

# 2. Database Entities

The initial database will contain the following entities.

| Table | Purpose |
|---|---|
| profiles | Administrator profiles and roles |
| categories | Content categorization |
| articles | Current affairs and educational articles |
| article_categories | Article-category relationships |
| resources | Study material and PDFs |
| videos | YouTube lecture metadata |
| updates | UPSC and PCS notifications |
| quizzes | Quiz information |
| questions | MCQ questions |
| question_options | Options for individual questions |
| enquiries | Contact form submissions |

Supabase's built-in `auth.users` table will manage authentication identities.

---

# 3. Common Database Conventions

Unless otherwise specified:

- Primary keys will use UUID.
- Timestamps will use `TIMESTAMPTZ`.
- Text fields will use `TEXT` or `VARCHAR` where appropriate.
- Boolean fields will use `BOOLEAN`.
- Structured rich content will use `JSONB`.
- Monetary values are not required for the initial MVP.

Common timestamps:

```sql
created_at TIMESTAMPTZ DEFAULT NOW()
updated_at TIMESTAMPTZ DEFAULT NOW()
```

The `updated_at` field should be maintained using database triggers or an equivalent reliable update mechanism.

---

# 4. Profiles Table

**Table:** `profiles`

Stores application-specific information about administrators.

Authentication credentials will not be stored in this table. Supabase Auth manages those separately.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key, FK to auth.users.id | Authenticated user ID |
| full_name | VARCHAR(150) | NOT NULL | Administrator's name |
| role | VARCHAR(30) | NOT NULL | User's application role |
| is_active | BOOLEAN | DEFAULT TRUE | Whether account is active |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

### Initial roles

- `educator`
- `technical_admin`

### Relationships

- One authentication user has one profile.
- An administrator can create multiple articles.
- An administrator can create multiple resources.
- An administrator can create multiple updates.

### Security

- Profiles should only be readable and modifiable according to appropriate permissions.
- Users must not be allowed to assign themselves administrator roles.
- Role changes must be performed through trusted administrative operations.

---

# 5. Categories Table

**Table:** `categories`

Stores categories used to organize educational content.

The same category system can support articles, resources, videos and updates.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique category ID |
| name | VARCHAR(100) | NOT NULL | Category name |
| slug | VARCHAR(120) | UNIQUE, NOT NULL | URL-friendly identifier |
| content_type | VARCHAR(30) | NOT NULL | Content type this category belongs to |
| description | TEXT | NULL | Optional category description |
| is_active | BOOLEAN | DEFAULT TRUE | Whether category is available |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |

### Initial content types

- `article`
- `resource`
- `video`
- `update`
- `quiz`

### Example categories

- Current Affairs
- Polity
- Economy
- Environment and Ecology
- Science and Technology
- International Relations
- Geography
- History
- Defence and Security

Categories should be configurable through the admin dashboard rather than hardcoded into the frontend.

### Constraints

The combination of `content_type` and `slug` should be unique.

This allows different content types to have categories with the same name when necessary.

---

# 6. Articles Table

**Table:** `articles`

Stores current affairs articles and educational content.

This is one of the most important tables in the application.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique article ID |
| title | VARCHAR(255) | NOT NULL | Article title |
| slug | VARCHAR(280) | UNIQUE, NOT NULL | URL-friendly identifier |
| excerpt | TEXT | NULL | Short article summary |
| content | JSONB | NOT NULL | Structured rich text content |
| featured_image_url | TEXT | NULL | Featured image location |
| status | VARCHAR(20) | DEFAULT 'draft' | Publishing status |
| author_id | UUID | FK to profiles.id | Article creator |
| published_at | TIMESTAMPTZ | NULL | Publication timestamp |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

### Status values

- `draft`
- `published`
- `archived`

### Content format

The `content` column will store structured rich text, preferably using Tiptap's JSON document format.

This allows articles to contain:

- Headings.
- Paragraphs.
- Lists.
- Tables.
- Links.
- Images.
- Bold and italic formatting.

The backend must validate the structure before saving it.

### Additional requirements

- Only published articles should appear in public APIs.
- Publishing an article should set `published_at`.
- Editing an already published article should update `updated_at`.
- Slugs must be unique.
- Article content must be safely rendered.

### Relationships

- One administrator can create multiple articles.
- An article can belong to multiple categories.
- Categories can contain multiple articles.

---

# 7. Article Categories Table

**Table:** `article_categories`

A junction table implementing the many-to-many relationship between articles and categories.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| article_id | UUID | FK to articles.id | Article reference |
| category_id | UUID | FK to categories.id | Category reference |

### Primary Key

Composite primary key:

```sql
PRIMARY KEY (article_id, category_id)
```

### Example

An article about India's semiconductor policy could belong to:

- Economy.
- Science and Technology.
- Current Affairs.

This avoids duplicating article records for different categories.

---

# 8. Resources Table

**Table:** `resources`

Stores information about educational resources such as PDFs and study materials.

The actual files will be stored in Supabase Storage.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique resource ID |
| title | VARCHAR(255) | NOT NULL | Resource title |
| slug | VARCHAR(280) | UNIQUE, NOT NULL | URL-friendly identifier |
| description | TEXT | NULL | Resource description |
| file_path | TEXT | NOT NULL | Supabase Storage object path |
| file_name | VARCHAR(255) | NOT NULL | Original file name |
| file_type | VARCHAR(50) | NOT NULL | File MIME type |
| file_size | BIGINT | NOT NULL | File size in bytes |
| status | VARCHAR(20) | DEFAULT 'draft' | Publishing status |
| uploaded_by | UUID | FK to profiles.id | Administrator who uploaded it |
| published_at | TIMESTAMPTZ | NULL | Publication timestamp |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

### Relationships

- A resource can belong to multiple categories.
- An administrator can upload multiple resources.

### Resource categories

Examples:

- Polity Notes.
- Geography Notes.
- Economy Notes.
- Environment Notes.
- Previous Year Questions.
- Revision Material.

### Security

- File type and size must be validated.
- Private files must use signed URLs or authenticated access.
- Public files should only be accessible when intentionally published.
- File metadata must be stored separately from the actual file.

A separate resource-category junction table can be introduced when implementing multiple resource categories. For the initial implementation, if each resource needs only one category, a `category_id` foreign key can be used instead.

---

# 9. Videos Table

**Table:** `videos`

Stores metadata for educational videos hosted on YouTube.

The application will not host video files independently.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique video ID |
| title | VARCHAR(255) | NOT NULL | Video title |
| slug | VARCHAR(280) | UNIQUE, NOT NULL | URL-friendly identifier |
| description | TEXT | NULL | Video description |
| youtube_video_id | VARCHAR(50) | UNIQUE, NOT NULL | YouTube video ID |
| thumbnail_url | TEXT | NULL | Thumbnail URL |
| status | VARCHAR(20) | DEFAULT 'draft' | Publishing status |
| uploaded_by | UUID | FK to profiles.id | Administrator |
| published_at | TIMESTAMPTZ | NULL | Publication timestamp |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

### Relationships

- Videos can belong to multiple categories.
- Categories can contain multiple videos.

A `video_categories` junction table can be used if multiple categories are required.

### Video embedding

The frontend should construct the YouTube embed using the stored YouTube video ID.

The website should lazy-load embedded video players to improve page performance.

---

# 10. Updates Table

**Table:** `updates`

Stores important examination notifications and announcements.

Examples:

- UPSC examination notifications.
- Application deadlines.
- Admit card announcements.
- Examination schedules.
- Results.
- State PCS notifications.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique update ID |
| title | VARCHAR(255) | NOT NULL | Notification title |
| slug | VARCHAR(280) | UNIQUE, NOT NULL | URL-friendly identifier |
| description | TEXT | NULL | Update details |
| organization | VARCHAR(150) | NULL | Issuing authority |
| official_url | TEXT | NULL | Official source URL |
| notification_date | DATE | NULL | Notification publication date |
| deadline | TIMESTAMPTZ | NULL | Application or action deadline |
| status | VARCHAR(20) | DEFAULT 'draft' | Publishing status |
| created_by | UUID | FK to profiles.id | Administrator |
| published_at | TIMESTAMPTZ | NULL | Publication timestamp |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

### Relationships

An update can belong to multiple categories.

Examples:

- UPSC.
- State PCS.
- Examination.
- Admit Card.
- Results.

### Important distinction

The `status` column represents the publishing state of the content.

Whether an application deadline has passed should be calculated from the `deadline` value rather than permanently stored as a publishing status.

This avoids stale deadline information.

---

# 11. Quizzes Table

**Table:** `quizzes`

Stores quiz information.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique quiz ID |
| title | VARCHAR(255) | NOT NULL | Quiz title |
| slug | VARCHAR(280) | UNIQUE, NOT NULL | URL-friendly identifier |
| description | TEXT | NULL | Quiz description |
| instructions | TEXT | NULL | Quiz instructions |
| duration_minutes | INTEGER | NULL | Optional time limit |
| status | VARCHAR(20) | DEFAULT 'draft' | Publishing status |
| created_by | UUID | FK to profiles.id | Administrator |
| published_at | TIMESTAMPTZ | NULL | Publication timestamp |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

### Status values

- `draft`
- `published`
- `archived`

### Relationships

- One quiz contains multiple questions.
- One quiz can belong to multiple categories.

---

# 12. Questions, Quiz Questions & Question Categories Tables

**Table:** `questions`

Stores independently managed, reusable MCQ questions for both the Question Bank (`/practice/questions`) and timed mock tests (`quizzes`).

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique question ID |
| quiz_id | UUID | NULL, FK to quizzes.id | Transitional compatibility link |
| slug | VARCHAR(280) | UNIQUE, NOT NULL | URL-friendly identifier |
| question_text | TEXT | NOT NULL | Question statement |
| explanation | TEXT | NULL | Explanation of the answer |
| difficulty | QuestionDifficulty | DEFAULT 'moderate' | `foundation`, `moderate`, or `advanced` |
| topic | VARCHAR(150) | NULL | Sub-topic label |
| marks | NUMERIC(5,2) | DEFAULT 1 | Marks for correct answer |
| negative_marks | NUMERIC(5,2) | DEFAULT 0 | Penalty for incorrect answer |
| display_order | INTEGER | NULL | Transitional legacy sequence |
| status | PublishStatus | DEFAULT 'draft' | `draft`, `published`, or `archived` |
| created_by | UUID | FK to profiles.id | Authoring administrator |
| published_at | TIMESTAMPTZ | NULL | Publication timestamp |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

**Table:** `quiz_questions` — Composite PK `(quiz_id, question_id)` with unique `(quiz_id, display_order)` linking reusable questions to mock tests (backfilled from legacy `questions.quiz_id` in migration `20261220211000_question_bank_cms`), plus optional `marks_override` and `negative_marks_override` (`20261220213500_mock_test_engine`).

**Tables:** `quiz_attempts` & `quiz_answers` (`20261220213500_mock_test_engine`) — Store anonymous timed mock test attempts (`attempt_token_hash` SHA-256 unique, `status` `in_progress | submitted | expired`, `started_at`, `expires_at`, `submitted_at`, `score`, `correct_count`, `incorrect_count`, `unattempted_count`) and autosaved answers (`(attempt_id, question_id)` unique).

**Table:** `question_categories` — Composite PK `(question_id, category_id)` linking questions to `categories` where `content_type = 'question'`.

---

# 13. Question Options Table

**Table:** `question_options`

Stores answer options for individual questions.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique option ID |
| question_id | UUID | FK to questions.id | Associated question |
| option_text | TEXT | NOT NULL | Answer option |
| is_correct | BOOLEAN | DEFAULT FALSE | Whether the option is correct |
| display_order | INTEGER | NOT NULL | Option sequence |

### Security requirement

The `is_correct` column must never be exposed through public quiz-fetching APIs.

The backend should:

1. Fetch question and option text for public display.
2. Keep correctness information server-side.
3. Accept submitted answers.
4. Calculate the result on the backend.
5. Return the score and permitted explanations.

For single-answer MCQs, the database should enforce that each question has exactly one correct option before the quiz is published.

---

# 14. Enquiries Table

**Table:** `enquiries`

Stores contact form submissions from public visitors.

### Columns

| Column | Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique enquiry ID |
| name | VARCHAR(150) | NOT NULL | Visitor name |
| email | VARCHAR(255) | NOT NULL | Visitor email |
| phone | VARCHAR(30) | NULL | Optional phone number |
| subject | VARCHAR(255) | NULL | Enquiry subject |
| message | TEXT | NOT NULL | Enquiry message |
| status | VARCHAR(20) | DEFAULT 'new' | Enquiry status |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Submission timestamp |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

### Status values

- `new`
- `in_progress`
- `resolved`
- `archived`

### Security

- Public users can submit enquiries through a controlled API endpoint.
- Public users must not be allowed to read all enquiries.
- Only authorized administrators can view or update enquiries.
- Rate limiting and spam protection should be implemented.

---

# 15. Relationships Overview

The primary database relationships are:

| Relationship | Type |
|---|---|
| auth.users → profiles | One-to-one |
| profiles → articles | One-to-many |
| profiles → resources | One-to-many |
| profiles → videos | One-to-many |
| profiles → updates | One-to-many |
| profiles → quizzes | One-to-many |
| articles ↔ categories | Many-to-many (`article_categories`) |
| resources ↔ categories | Many-to-many (`resource_categories`) |
| videos ↔ categories | Many-to-many (`video_categories`) |
| updates ↔ categories | Many-to-many (`update_categories`) |
| quizzes ↔ categories | Many-to-many (`quiz_categories`) |
| quizzes → questions | One-to-many |
| questions → question_options | One-to-many |

---

# 16. Indexing Strategy

Indexes should be created for columns frequently used in filtering, searching, sorting and joining.

Initial recommended indexes:

| Table | Column(s) | Reason |
|---|---|---|
| articles | slug | Article lookup |
| articles | status, published_at | Published article listing |
| articles | author_id | Administrator content lookup |
| categories | content_type, slug | Category lookup |
| article_categories | category_id | Category-based filtering |
| resources | slug | Resource lookup |
| resources | status, published_at | Public resource listing |
| videos | slug | Video lookup |
| videos | youtube_video_id | YouTube video lookup |
| updates | slug | Update lookup |
| updates | deadline | Deadline-based filtering |
| quizzes | slug | Quiz lookup |
| quizzes | status | Published quiz listing |
| questions | quiz_id, display_order | Question retrieval |
| question_options | question_id, display_order | Option retrieval |
| enquiries | status, created_at | Admin enquiry management |

Avoid adding indexes to every column. Indexes should be based on actual query patterns and reviewed as the application grows.

---

# 17. Data Validation and Constraints

The database should enforce essential integrity rules.

Examples:

- Primary keys must be unique.
- Required fields must not be null.
- Slugs must be unique within their tables.
- Foreign keys must reference valid records.
- Publishing statuses must use permitted values.
- Question display order must be valid.
- File sizes must be positive.
- Quiz duration, when provided, must be positive.
- Deadline and publication dates must use appropriate timestamp types.

Request-level validation should also be performed in the Express backend.

Database constraints and API validation serve different purposes and should both be used.

---

# 18. Database Security and Row Level Security

Supabase Row Level Security (RLS) must be configured deliberately.

### Public access

Public visitors should only be able to access content intended for publication.

Examples:

- Published articles.
- Published resources.
- Published videos.
- Published updates.
- Published quizzes and their public question content.

### Administrative access

Authorized administrators should be able to:

- Create content.
- Update content.
- Publish content.
- Archive content.
- Manage enquiries.
- Manage quiz questions and answers.

### Sensitive data

The following information must never be exposed through public database access:

- Administrator profile details beyond what is necessary.
- Contact enquiry records.
- Correct quiz answers before submission.
- Private storage object paths or private file contents.
- Privileged credentials.

The Express backend will enforce application permissions, while database policies provide an additional security layer.

---

# 19. Initial Migration and Seeding Strategy

The database should be created and maintained through version-controlled SQL migrations.

Proposed setup order:

1. Create the Supabase project in Mumbai.
2. Configure the database and environment variables.
3. Create profiles and role-related structures.
4. Create categories.
5. Create articles and article-category relationships.
6. Create resources.
7. Create videos.
8. Create updates.
9. Create quizzes, questions and options.
10. Create enquiries.
11. Add indexes and constraints.
12. Configure RLS policies.
13. Add initial categories and test records.

Development data should be separate from production content.

Initial administrator accounts should be provisioned securely rather than created through unrestricted public registration.

---

# 20. Future Database Extensions

The following tables are not required for the initial MVP but may be added later.

| Future Table | Purpose |
|---|---|
| students | Student account profiles |
| student_progress | Learning progress |
| quiz_attempts | Persistent quiz attempt records |
| payments | Payment transactions |
| courses | Paid course information |
| enrollments | Course enrollment |
| subscriptions | Subscription records |
| notifications | User-specific notifications |
| audit_logs | Detailed administrative activity history |

These should only be introduced when the associated product features are approved.

---

# 21. Open Decisions

The following items must be finalized before production database implementation:

1. **Resolved:** Resources, videos, updates, and quizzes all use normalized many-to-many category junction tables (`resource_categories`, `video_categories`, `update_categories`, `quiz_categories`) matching `article_categories`, with `onDelete: Restrict` on `category_id` and creator foreign keys to prevent accidental deletion of educational content.
2. **Resolved:** Single-answer MCQ integrity is enforced at the database level via partial unique index `question_options_one_correct_per_question_idx` (`WHERE is_correct = true`) and `CHECK` constraints in `apps/api/prisma/migrations/0001_init/migration.sql`.
3. Whether anonymous quiz attempts should be persisted in the database.
4. Exact administrator permissions.
5. Final storage bucket names and access policies.
6. **Resolved:** Prisma ORM is confirmed (`apps/api/prisma/schema.prisma`).
7. Whether article revisions or version history are required.
8. Whether a separate tag system is needed in addition to categories.

---

# 22. Final Database Design Principle

The database should represent the real educational content and workflows of Kardashev SK Academy.

The initial schema should remain normalized, understandable and secure.

It should support the academy's current publishing requirements without introducing unnecessary complexity for features that may only be built in the future.

**The database should make content management reliable, public access efficient and future expansion straightforward.**

---

# 23. Data Protection, Soft Deletion, PDF Versioning & Backup Manifests (`20261221013000_data_protection_backup_versioning`)

- **Soft Deletion / Archival:** `articles`, `resources`, `videos`, `updates`, `quizzes`, and `questions` include nullable `deleted_at` (`TIMESTAMPTZ(6)`) and `deleted_by` (`UUID` referencing `profiles.id` with `ON DELETE SET NULL`). Public queries filter `deleted_at IS NULL`; historical `quiz_attempts` and `quiz_answers` remain protected by `ON DELETE RESTRICT`.
- **PDF Versioning (`resource_versions`):** Tracks `version_number`, `file_path`, `file_name`, `file_type`, `file_size`, `sha256_checksum`, `is_active`, and `uploaded_by`. Replacing a resource PDF creates a new version without deleting previous PDFs from Supabase Storage.
- **Backup Tracking (`backup_jobs`, `backup_manifests`):** Tracks scheduled/manual PDF backup jobs, SHA-256 checksums, retention deadlines (`retain_until`), `is_protected` (preventing automatic deletion of the only recoverable copy), and `restored_at`.
- **RLS:** `resource_versions`, `backup_jobs`, and `backup_manifests` all have `ENABLE ROW LEVEL SECURITY` enabled in the migration SQL.