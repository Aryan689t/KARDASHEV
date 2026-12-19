# Product Specification Document
# Kardashev SK Academy

**Version:** 1.0  
**Status:** Initial Draft  
**Related Document:** PROJECT_REQUIREMENTS.md  
**Product:** Kardashev SK Academy – UPSC & State PCS Educational Platform

---

# 1. Product Overview

## 1.1 Purpose

This document defines the functional behaviour, page structure, navigation, user interactions and content organization of the Kardashev SK Academy website.

It serves as the implementation reference for frontend development, backend development and UI/UX design.

## 1.2 Product Objectives

The website must:

1. Establish a professional online identity for Kardashev SK Academy.
2. Provide UPSC and State PCS educational resources.
3. Organize current affairs content systematically.
4. Integrate the academy's existing YouTube video library.
5. Provide accessible study materials.
6. Allow students to practise examination-oriented MCQs.
7. Allow Satender Sir to manage educational content independently.
8. Provide a foundation for future learning management features.

## 1.3 Product Philosophy

The platform should prioritize:

- Educational value over unnecessary features.
- Simple navigation.
- Structured content discovery.
- Readability and accessibility.
- Mobile-first usability.
- Easy content publishing.
- Consistent visual identity.

---

# 2. User Roles and Access

## 2.1 Public Visitor

A visitor should be able to access all publicly published educational content without creating an account.

Permissions:

- View homepage.
- Read current affairs.
- Browse study resources.
- Watch embedded videos.
- View UPSC and PCS notifications.
- Attempt practice quizzes.
- Submit contact enquiries.

## 2.2 Administrator / Educator

Satender Sir will be the primary administrator.

Permissions:

- Log into the admin dashboard.
- Create and edit articles.
- Publish and unpublish articles.
- Upload educational resources.
- Manage video entries.
- Create and manage MCQ questions.
- Publish announcements.
- Manage content categories.

## 2.3 Technical Administrator

Aryan will manage the technical infrastructure.

Responsibilities:

- Application development.
- Database management.
- Authentication infrastructure.
- Hosting and deployment.
- Security and backups.
- Technical maintenance.

The initial version will use a single authorized educator account. Additional administrator roles can be introduced later if required.

---

# 3. Global Website Structure

## 3.1 Primary Navigation

The main navigation should contain:

1. Home
2. About
3. Current Affairs
4. Study Resources
5. Video Lectures
6. UPSC & PCS Updates
7. Practice
8. Contact

An Admin Login option should be available separately and should not dominate the public navigation.

## 3.2 Global Components

The following components should be consistent across public pages.

### Header

Contains:

- Academy logo.
- Academy name.
- Primary navigation.
- Mobile navigation menu.
- Optional search functionality.

The header should remain visually consistent across pages.

### Footer

Contains:

- Academy logo and tagline.
- Short academy description.
- Quick navigation links.
- YouTube channel link.
- Contact information.
- Social media links.
- Copyright information.

### Breadcrumb Navigation

Inner pages should display breadcrumbs where useful.

Example:

Home > Current Affairs > Science & Technology > AI Data Centres

### Loading States

Data-driven sections should display appropriate loading indicators or skeleton placeholders.

### Empty States

When content is unavailable, the interface should display a useful message instead of a broken or empty layout.

Example:

"No articles have been published in this category yet."

### Error States

The interface should handle:

- Failed API requests.
- Missing content.
- Invalid routes.
- Upload failures.
- Network interruptions.

Errors should be communicated clearly without exposing technical information.

---

# 4. Page Specifications

# 4.1 Homepage

**Route:** `/`

## Purpose

Introduce Kardashev SK Academy and help visitors discover educational content quickly.

## Page Sections

### A. Hero Section

Contains:

- Academy branding.
- Tagline: "Think. Lead. Transform."
- Introduction to the academy.
- UPSC and State PCS positioning.
- Primary CTA: Explore Learning Resources.
- Secondary CTA: Watch on YouTube.

### B. Introduction Section

Introduce Satender Sir and the academy.

Content:

- Educator photograph.
- Short biography.
- Teaching philosophy.
- Link to the About page.

### C. Latest Current Affairs

Display recently published articles.

Each article card should contain:

- Thumbnail.
- Article title.
- Publication date.
- Category.
- Short description.
- Read More link.

Display a limited number of featured articles and provide a link to view all articles.

### D. Featured Video Lectures

Display selected YouTube videos.

Each card should contain:

- Video thumbnail.
- Video title.
- Category.
- Video duration if available.
- Watch Video action.

Selecting a video should open its dedicated detail page or the embedded video experience.

### E. Study Resources

Display selected downloadable resources.

Each card should contain:

- Resource title.
- Subject.
- Short description.
- File format.
- View or Download action.

### F. UPSC & PCS Updates

Display recent examination notifications and important announcements.

Each update should contain:

- Title.
- Examination or organization.
- Publication date.
- Important deadline where applicable.
- Official source link where available.

### G. Practice Section

Introduce the available practice questions.

CTA: Start Practising.

### H. Final CTA

Encourage visitors to:

- Explore educational content.
- Subscribe to the YouTube channel.
- Contact the academy.

---

# 4.2 About Page

**Route:** `/about`

## Purpose

Build credibility and introduce the academy and its educator.

## Sections

### Academy Introduction

- Academy name.
- Background.
- Educational objectives.
- UPSC and PCS focus.

### About Satender Sir

- Professional photograph.
- Introduction.
- Teaching experience.
- Educational background, if verified.
- Areas of expertise.
- Teaching methodology.

### Vision and Mission

Explain the academy's approach to civil services preparation.

### Existing Digital Presence

Include a link to the official YouTube channel.

Important: All personal achievements, qualifications and experience must be supplied and verified by the educator. The website must not invent credentials.

---

# 4.3 Current Affairs Hub

**Route:** `/current-affairs`

## Purpose

Provide structured and examination-oriented current affairs content.

This is one of the primary sections of the website.

## Listing Page

### Page Header

Title: Current Affairs

Description: Examination-oriented news analysis and important developments for UPSC and State PCS aspirants.

### Category Filters

Initial categories:

1. National Affairs
2. International Relations
3. Science & Technology
4. Environment & Ecology
5. Economy
6. Polity & Governance
7. Defence & Security
8. Government Schemes
9. Health & Biotechnology

### Article Search

Visitors should be able to search articles by title or relevant keywords.

### Article Cards

Each card should contain:

- Thumbnail.
- Title.
- Short description.
- Category.
- Publication date.
- Read More link.

### Sorting

Allow visitors to view:

- Latest articles.
- Older articles.

### Pagination

Use pagination or a load-more interaction when the article collection grows.

## Article Detail Page

**Route:** `/current-affairs/[slug]`

Each article should support the following structure:

1. Article title.
2. Category.
3. Publication date.
4. Featured image.
5. Introduction.
6. Main article content.
7. Important facts.
8. Why it matters for UPSC/PCS.
9. Prelims relevance.
10. Mains perspective.
11. Relevant syllabus topics.
12. Practice questions, where available.
13. Related articles.

Not every article must contain every section. The educator should be able to choose the relevant sections when publishing.

### Article Interactions

- Share article.
- Copy article link.
- Navigate to related articles.
- Return to article listing.

---

# 4.4 Study Resources

**Route:** `/study-resources`

## Purpose

Provide a centralized collection of notes, PDFs and educational material.

## Resource Organization

Initial subject categories:

- History.
- Indian Polity.
- Geography.
- Economy.
- Environment.
- Science & Technology.
- International Relations.
- General Studies.

## Resource Listing

Each resource card should display:

- Resource title.
- Subject.
- Topic.
- Description.
- File format.
- Upload date.
- View or Download action.

## Filters

Visitors should be able to filter resources by:

- Subject.
- Topic.
- Resource type.

Search should support resource titles and relevant keywords.

## Resource Detail

**Route:** `/study-resources/[slug]`

Display:

- Resource title.
- Description.
- Subject.
- Topic.
- Relevant examination.
- File details.
- Download button.

The initial version should support PDF resources.

---

# 4.5 Video Lectures

**Route:** `/videos`

## Purpose

Organize and showcase the academy's existing YouTube content.

## Video Listing

The listing page should contain:

- Featured video section.
- Recently added videos.
- Subject categories.
- Video thumbnails.
- Video titles.
- Short descriptions.
- Search and filtering.

Potential categories:

- Current Affairs.
- Science & Technology.
- Environment.
- International Relations.
- Indian Polity.
- Economy.
- General Studies.
- Motivation and Guidance.

## Video Detail Page

**Route:** `/videos/[slug]`

Display:

- Embedded YouTube player.
- Video title.
- Description.
- Category.
- Publication date.
- Related videos.
- Link to the original YouTube video.

The system should use YouTube video IDs or validated YouTube URLs.

Video playback should rely on YouTube's official embedding functionality.

---

# 4.6 UPSC & PCS Updates

**Route:** `/updates`

## Purpose

Provide relevant examination notifications and government recruitment updates.

## Categories

- UPSC Notifications.
- State PCS Notifications.
- Examination Dates.
- Admit Cards.
- Results.
- Government Recruitment.

## Listing Cards

Each update should contain:

- Notification title.
- Organization.
- Examination category.
- Publication date.
- Important deadline.
- Short description.
- Official notification link.

## Update Detail Page

**Route:** `/updates/[slug]`

Display:

- Notification title.
- Organization.
- Examination name.
- Important dates.
- Eligibility summary, if verified.
- Relevant information.
- Official source link.
- Last updated date.

All important examination information must be verified against official sources before publication.

Expired notifications should remain accessible as historical information but must be clearly marked as expired.

---

# 4.7 Practice / MCQ Section

**Route:** `/practice`

## Purpose

Allow aspirants to practise examination-oriented multiple-choice questions.

## Practice Landing Page

Display:

- Available quizzes.
- Subject categories.
- Number of questions.
- Difficulty level, if assigned.
- Start Quiz action.

## Quiz Experience

**Route:** `/practice/[slug]`

Each question should contain:

- Question text.
- Four answer options.
- Question navigation.
- Submit Answer action.
- Next Question action.

### Evaluation

After answering:

- Display the correct answer.
- Display an explanation.
- Indicate whether the selected answer was correct.

### Results Page

Display:

- Total questions.
- Correct answers.
- Incorrect answers.
- Unattempted questions.
- Final score.
- Review Answers action.
- Retry Quiz action.

The initial quiz system does not require student accounts.

Individual performance should remain session-based or locally available. No persistent student profiles are required in the MVP.

---

# 4.8 Contact Page

**Route:** `/contact`

## Purpose

Allow interested students to contact the academy.

## Page Elements

- Academy contact information.
- Email address.
- WhatsApp contact.
- YouTube link.
- Contact enquiry form.

## Enquiry Form Fields

- Full Name.
- Email Address.
- Phone Number (optional).
- Subject.
- Message.

### Form Behaviour

1. Visitor fills out the form.
2. Frontend validates required fields.
3. Visitor submits the form.
4. Backend validates the submitted information.
5. Enquiry is stored securely.
6. Success message is displayed.

The administrator should be able to access submitted enquiries.

Include basic spam protection.

---

# 5. Admin Dashboard Specification

**Base Route:** `/admin`

The admin dashboard should be separate from the public-facing website.

Its primary objective is to make educational content management simple for Satender Sir.

The interface should prioritize clarity and ease of use over visual complexity.

## 5.1 Admin Authentication

**Route:** `/admin/login`

Features:

- Email and password login.
- Secure session handling.
- Logout functionality.
- Protected dashboard routes.

There must be no public administrator registration.

Only authorized administrator accounts should have access.

## 5.2 Dashboard Overview

**Route:** `/admin`

Display summary cards:

- Total published articles.
- Total study resources.
- Total videos.
- Total examination updates.
- Total practice quizzes.
- Recent publishing activity.

Provide quick actions:

- Write Article.
- Add Resource.
- Add Video.
- Publish Update.
- Create Quiz.

## 5.3 Article Management

**Route:** `/admin/articles`

Features:

- View all articles.
- Search articles.
- Filter by category.
- Filter by publication status.
- Create new article.
- Edit article.
- Delete article.
- Publish article.
- Unpublish article.

### Article Editor

Fields:

- Title.
- Slug.
- Short description.
- Featured image.
- Category.
- Article content.
- Publication date.
- SEO title.
- SEO description.
- Related tags.

### Article Status

- Draft.
- Published.

Draft articles must not be accessible through public article pages.

### Publishing Workflow

1. Administrator opens article editor.
2. Enters article information.
3. Adds article content.
4. Uploads featured image if required.
5. Saves draft.
6. Previews article.
7. Publishes article.

## 5.4 Resource Management

**Route:** `/admin/resources`

Features:

- View resources.
- Upload PDFs.
- Edit resource details.
- Assign subjects.
- Assign topics.
- Update downloadable files.
- Delete outdated resources.

### Resource Fields

- Title.
- Slug.
- Description.
- Subject.
- Topic.
- Examination relevance.
- PDF file.
- Publication date.

## 5.5 Video Management

**Route:** `/admin/videos`

Features:

- Add video.
- Edit video.
- Delete video.
- Assign category.
- Feature selected videos.
- Manage video descriptions.

### Video Fields

- Title.
- YouTube URL or video ID.
- Slug.
- Description.
- Category.
- Thumbnail.
- Publication date.
- Featured status.

The system should validate supported YouTube URLs before saving.

## 5.6 Updates Management

**Route:** `/admin/updates`

Features:

- Create notification.
- Edit notification.
- Publish notification.
- Update important dates.
- Add official source link.
- Mark notification as expired.
- Delete notification.

## 5.7 Quiz Management

**Route:** `/admin/quizzes`

Features:

- Create quiz.
- Edit quiz.
- Delete quiz.
- Add questions.
- Add four answer options.
- Set correct answer.
- Add explanations.
- Assign subject.
- Set difficulty.
- Publish or unpublish quiz.

Quiz publishing must require valid questions and answer configurations.

## 5.8 Enquiry Management

**Route:** `/admin/enquiries`

Display submitted enquiries.

Each enquiry should contain:

- Name.
- Email.
- Phone number, if supplied.
- Subject.
- Message.
- Submission date.
- Status.

The administrator should be able to mark enquiries as:

- New.
- Read.
- Resolved.

---

# 6. Content Management Workflows

## 6.1 Current Affairs Publishing

Satender Sir:

1. Logs into the admin dashboard.
2. Opens Current Affairs.
3. Selects Create Article.
4. Enters the title.
5. Selects the relevant category.
6. Writes the article.
7. Adds examination relevance where applicable.
8. Adds a featured image.
9. Saves the draft.
10. Previews the article.
11. Publishes it.

The published article automatically appears in the public Current Affairs section.

## 6.2 Study Material Publishing

1. Opens Resource Management.
2. Selects Add Resource.
3. Uploads the PDF.
4. Enters resource details.
5. Assigns a subject and topic.
6. Saves and publishes.

The resource becomes available in the public resource repository.

## 6.3 Video Publishing

1. Opens Video Management.
2. Adds a YouTube URL.
3. Enters the video title.
4. Adds a description.
5. Selects a category.
6. Saves the entry.

The video becomes available in the public video library.

---

# 7. Search and Discovery

Search should help visitors find educational content without navigating through every section.

## Initial Search Scope

Search should support:

- Current affairs articles.
- Study resources.
- Video lectures.
- UPSC and PCS updates.

## Search Behaviour

- Search by title.
- Search by keywords.
- Display relevant results.
- Show content category.
- Link directly to the relevant content.

Advanced semantic search and AI-powered recommendations are outside the MVP.

---

# 8. Content States and System Behaviour

## 8.1 Article States

- Draft.
- Published.

## 8.2 Resource States

- Published.
- Unpublished.

## 8.3 Video States

- Published.
- Unpublished.

## 8.4 Notification States

- Upcoming.
- Active.
- Expired.

Status transitions should be manageable by the administrator.

## 8.5 General Error Handling

The system must handle:

- Invalid forms.
- Missing required fields.
- Failed uploads.
- Invalid YouTube links.
- Database errors.
- Missing article slugs.
- Unauthorized admin access.

Public-facing error messages should be understandable and should never expose database errors, credentials or internal implementation details.

---

# 9. Responsive Behaviour

The platform must support:

## Desktop

- Full navigation.
- Multi-column content grids.
- Expanded article layout.
- Full admin sidebar.

## Tablet

- Reduced content columns.
- Adapted navigation.
- Responsive article layout.
- Collapsible admin sidebar.

## Mobile

- Mobile navigation menu.
- Single-column content layout.
- Readable typography.
- Touch-friendly buttons.
- Optimized images.
- Mobile-friendly article reading.
- Responsive video player.

The admin dashboard must also be usable on mobile devices, although desktop will be the primary content management environment.

---

# 10. SEO and Content Sharing

Each public content page should support:

- Unique page title.
- Meta description.
- Search-friendly URL.
- Open Graph metadata.
- Social sharing image.
- Canonical URL where applicable.

Article URLs should use readable slugs.

Example:

`/current-affairs/india-critical-minerals-policy`

The platform should generate a sitemap containing published public content.

Draft and unpublished content must not be indexed.

---

# 11. Data and Content Ownership

The academy owns its original educational content.

The platform should store:

- Article information.
- Resource metadata.
- Uploaded educational files.
- Video metadata and YouTube references.
- Examination notifications.
- Quiz questions.
- Contact enquiries.

YouTube videos remain hosted on YouTube. The website stores references and embeds rather than copying video files.

Content backups should be maintained to reduce the risk of accidental data loss.

---

# 12. MVP Implementation Priority

## Priority 1 — Core Website

- Homepage.
- About page.
- Header and footer.
- Responsive layout.
- YouTube integration.

## Priority 2 — Educational Content

- Current Affairs Hub.
- Article detail pages.
- Study Resources.
- Resource downloads.
- Video library.
- UPSC and PCS Updates.

## Priority 3 — Content Management

- Admin authentication.
- Admin dashboard.
- Article management.
- Resource management.
- Video management.
- Update management.

## Priority 4 — Interactive Features

- Practice MCQs.
- Quiz evaluation.
- Contact form.
- Search and filtering.

## Priority 5 — Production Readiness

- SEO.
- Performance optimization.
- Security testing.
- Responsive testing.
- Deployment.

---

# 13. Out of Scope

The following functionality is not part of the initial product specification:

- Student account registration.
- Paid course enrolment.
- Payment gateway.
- Subscription management.
- Live classes.
- Independent video hosting.
- Student discussion forums.
- AI-powered tutoring.
- AI-generated educational articles.
- Advanced personalized analytics.
- Mobile applications.

These should only be introduced through future product iterations.

---

# 14. Open Decisions

The following details require confirmation before final implementation:

1. Whether the website content will be English, Hindi or bilingual.
2. Final academy logo and brand assets.
3. Official educator biography and verified credentials.
4. Official email and WhatsApp contact details.
5. Whether downloadable resources will be freely accessible without restrictions.
6. Final subject and category organization.
7. Whether current affairs articles will follow a fixed template or flexible content blocks.

These decisions should be documented before the relevant features are implemented.

---

# 15. Final Product Experience

A visitor should be able to:

1. Discover Kardashev SK Academy.
2. Understand what the academy offers.
3. Explore UPSC and PCS educational content.
4. Read current affairs analysis.
5. Download study materials.
6. Watch educational lectures.
7. Check important examination updates.
8. Practise MCQs.
9. Contact the academy.

Satender Sir should be able to manage educational content through a simple dashboard without requiring technical assistance for routine publishing.

Aryan should be able to maintain, improve and deploy the platform through the technical infrastructure.

**The goal is a content-driven educational platform that is simple for students to use and simple for the educator to maintain.**