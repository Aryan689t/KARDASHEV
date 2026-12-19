# KARDASHEV — UI/UX GUIDELINES

**Project:** Kardashev SK Academy UPSC
**Document status:** Initial guidelines — subject to refinement

## 1. Overall Design Philosophy

The website should feel like a modern educational publication, not a traditional coaching institute website.

The experience should be:

- Modern and visually distinctive.
- Minimal without feeling empty.
- Experimental in visual composition, but simple to navigate.
- Professional and trustworthy.
- Content-focused and easy to read.
- Fast and responsive across devices.

**Core principle:** Visual creativity should never compromise usability.

## 2. Visual Identity

### Primary palette

- Near Black: `#090909`
- White: `#FFFFFF`
- Off-white: `#F2F2F0`
- Neutral Grey: `#777777`

## 3. Design Inspiration

Reference: VS/Goods — experimental editorial website.

Visual characteristics to explore:

- Floating or minimal navigation.
- Large typography.
- Asymmetrical grids.
- Unconventional image positioning.
- Overlapping visual elements.
- Generous whitespace.
- Editorial-style content presentation.
- Subtle transitions and interactions.
- Alternating light and dark sections.

Do not directly reproduce the reference website. Adapt its visual language to an educational platform.

## 4. Typography

Use a combination of:

- A modern sans-serif for navigation, body text and interface elements.
- An expressive display typeface for major headings.
- An optional serif typeface for editorial content headings.

Typography should establish a clear hierarchy.

Avoid excessive font variations and unnecessarily small text.

## 5. Navigation

Use a consistent top navigation across public pages.

Primary navigation:

- Home
- Learn
- About
- Videos
- Updates
- Contact

The Learn menu should provide access to:

- Current Affairs
- Study Resources
- Practice

Requirements:

- Responsive navigation.
- Clear active-page indication.
- Keyboard accessibility.
- Consistent placement.
- Mobile navigation that is easy to operate.

## 6. Layout and Components

Build reusable components rather than designing every page independently.

Initial component library:

- Navbar
- Footer
- Page heading
- Section heading
- Content card
- Article card
- Video card
- Resource card
- Update card
- Search bar
- Category filters
- Buttons
- Pagination
- Loading states
- Empty states
- Error states

Use consistent spacing, typography, borders and interaction patterns.

## 7. Page Experience

### Home

- Introduce the academy and Satender Sir.
- Highlight current affairs and featured lectures.
- Promote study resources and practice.
- Provide clear navigation to important sections.

### About

- Introduce the educator and academy.
- Explain the academy's educational philosophy.
- Display verified educator information.

### Current Affairs

- Prioritize reading experience.
- Provide search and category filters.
- Use clear article typography and structured content.

### Study Resources

- Make resources easy to discover.
- Provide subject and topic filters.
- Clearly identify downloadable materials.

### Videos

- Prioritize video discovery.
- Display useful video metadata.
- Use YouTube embeds without unnecessarily loading every player.

### Updates

- Make examination announcements easy to scan.
- Highlight important dates and deadlines.
- Link to official sources.

### Practice

- Keep quiz interfaces distraction-free.
- Clearly display questions, options and results.
- Make navigation between questions intuitive.

### Admin Dashboard

- Prioritize usability over visual experimentation.
- Provide clear content-management workflows.
- Make publishing possible without writing code.

## 8. Interaction Design

Use animations only when they improve the experience.

Potential interactions:

- Subtle hover effects.
- Smooth menu transitions.
- Lightweight scroll animations.
- Image reveal effects.
- Button feedback.
- Clear loading indicators.

Avoid:

- Excessive parallax.
- Constant movement.
- Long entrance animations.
- Animations that delay content access.

Respect reduced-motion preferences.

## 9. Responsive Design

The website must support:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Mobile is not simply a compressed desktop layout. Navigation, typography, image placement and content grids should adapt intentionally.

## 10. Accessibility

- Semantic HTML.
- Proper heading hierarchy.
- Keyboard navigation.
- Visible focus states.
- Sufficient colour contrast.
- Descriptive image alt text.
- Accessible forms and validation messages.
- Appropriate button and link labels.

## 11. Performance

Visual design must not undermine performance.

- Optimize images.
- Lazy-load below-the-fold content.
- Avoid unnecessary client-side JavaScript.
- Keep animations lightweight.
- Avoid loading all YouTube players immediately.
- Use appropriate caching and pagination.

## 12. Development Strategy

Follow three stages:

**Stage 1 — Functional foundation**

- Implement all required pages.
- Establish routing and navigation.
- Build reusable components.
- Connect APIs and content.
- Ensure responsive layouts.
- Implement loading, empty and error states.

**Stage 2 — Visual refinement**

- Refine typography.
- Improve layouts and spacing.
- Introduce experimental compositions.
- Improve image presentation.
- Add subtle animations.
- Refine the colour system.

**Stage 3 — Quality and polish**

- Test mobile and desktop.
- Check accessibility.
- Optimize performance.
- Review consistency across pages.
- Conduct usability testing.

## 13. Final Design Principle

Kardashev should be recognizable without looking like a generic coaching website.

However, students should never have to struggle to find an article, watch a lecture or download a resource.

**Build functionality first. Establish consistency second. Experiment visually third.**
