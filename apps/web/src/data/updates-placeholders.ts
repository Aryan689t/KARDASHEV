import type { ExamUpdate } from "@/types/content";

export const UPDATE_CATEGORIES = [
  "UPSC Notifications",
  "State PCS Notifications",
  "Examination Dates",
  "Admit Cards",
  "Results",
  "Government Recruitment",
] as const;

export const PLACEHOLDER_UPDATES_LIST: ExamUpdate[] = [
  {
    slug: "upsc-cse-examination-calendar-notice",
    sortOrder: 6,
    title: "Sample UPSC Civil Services Examination Notification Placeholder",
    organization: "UPSC",
    category: "UPSC Notifications",
    examName: "UPSC Civil Services Examination (Illustrative)",
    publishedAt: "Sample Notice 06 • Illustrative",
    lastUpdatedAt: "Illustrative — Pending Verification",
    summary:
      "Illustrative placeholder for an official UPSC Civil Services Examination notification summary and schedule.",
    details: [
      "This is an illustrative placeholder entry demonstrating how official UPSC CSE notifications will be structured.",
      "Verified examination dates, eligibility criteria, application links, and official notification PDFs will only be published after verification against upsc.gov.in.",
    ],
  },
  {
    slug: "state-pcs-preliminary-schedule-update",
    sortOrder: 5,
    title: "Sample State PCS Preliminary Examination Schedule Placeholder",
    organization: "State PCS",
    category: "Examination Dates",
    examName: "State Public Service Commission Prelims (Illustrative)",
    publishedAt: "Sample Notice 05 • Illustrative",
    lastUpdatedAt: "Illustrative — Pending Verification",
    summary:
      "Illustrative placeholder for State PCS examination calendar and stage-wise schedule announcements.",
    details: [
      "This placeholder illustrates how State PCS schedule updates are organized by commission and examination stage.",
      "No real exam dates or deadlines are listed here; verified dates will be added from official state commission notices.",
    ],
  },
  {
    slug: "upsc-mains-daf-guidelines-update",
    sortOrder: 4,
    title: "Sample Detailed Application Form (DAF) Guidelines Placeholder",
    organization: "UPSC",
    category: "State PCS Notifications",
    examName: "Civil Services Mains / State PCS DAF (Illustrative)",
    publishedAt: "Sample Notice 04 • Illustrative",
    lastUpdatedAt: "Illustrative — Pending Verification",
    summary:
      "Illustrative placeholder for Detailed Application Form (DAF) submission instructions and document checklists.",
    details: [
      "Demonstrates how post-prelims application instructions and official portal references will appear once verified.",
    ],
  },
  {
    slug: "prelims-admit-card-release-placeholder",
    sortOrder: 3,
    title: "Sample Examination Admit Card Release Placeholder",
    organization: "UPSC",
    category: "Admit Cards",
    examName: "UPSC / State PCS Admit Card (Illustrative)",
    publishedAt: "Sample Notice 03 • Illustrative",
    lastUpdatedAt: "Illustrative — Pending Verification",
    summary:
      "Illustrative placeholder for e-Admit Card release announcements and exam-day instructions.",
    details: [
      "Admit card download links will only be displayed when verified against the official commission portal.",
    ],
  },
  {
    slug: "civil-services-result-announcement-placeholder",
    sortOrder: 2,
    title: "Sample Examination Result Announcement Placeholder",
    organization: "State PCS",
    category: "Results",
    examName: "State PCS Examination Result (Illustrative)",
    publishedAt: "Sample Notice 02 • Illustrative",
    lastUpdatedAt: "Illustrative — Pending Verification",
    summary:
      "Illustrative placeholder for official merit list and result publication notices.",
    details: [
      "Official result PDFs and roll-number verification links will be attached only after official publication.",
    ],
  },
  {
    slug: "government-recruitment-historical-placeholder",
    sortOrder: 1,
    title: "Sample Government Recruitment Notice (Expired Placeholder)",
    organization: "Public Commission",
    category: "Government Recruitment",
    examName: "Combined Recruitment Examination (Illustrative)",
    publishedAt: "Sample Notice 01 • Illustrative",
    lastUpdatedAt: "Illustrative — Historical Reference",
    isExpired: true,
    summary:
      "Illustrative placeholder showing how closed or expired notifications remain accessible as clearly marked historical records.",
    details: [
      "Per product guidelines, expired notifications remain readable for reference while displaying an explicit expired status indicator.",
    ],
  },
];

export function getUpdateBySlug(slug: string): ExamUpdate | undefined {
  return PLACEHOLDER_UPDATES_LIST.find((item) => item.slug === slug);
}

export function getRelatedUpdates(
  currentSlug: string,
  category: string,
  limit = 3
): ExamUpdate[] {
  const sameCategory = PLACEHOLDER_UPDATES_LIST.filter(
    (item) => item.slug !== currentSlug && item.category === category
  );
  const others = PLACEHOLDER_UPDATES_LIST.filter(
    (item) => item.slug !== currentSlug && item.category !== category
  );
  return [...sameCategory, ...others].slice(0, limit);
}
