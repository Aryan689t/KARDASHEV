import type { StudyResource } from "@/types/content";

export const RESOURCE_SUBJECTS = [
  "History",
  "Indian Polity",
  "Geography",
  "Economy",
  "Environment",
  "Science & Technology",
  "International Relations",
  "General Studies",
] as const;

export const RESOURCE_TYPES = [
  "Notes",
  "Study Guide",
  "Reference Material",
] as const;

export const PLACEHOLDER_STUDY_RESOURCES: StudyResource[] = [
  {
    slug: "gs-geography-mapping-compendium",
    title: "India & World Physical Mapping Compendium",
    subject: "Geography",
    topic: "Physical & Location Mapping",
    resourceType: "Reference Material",
    format: "PDF",
    uploadedAt: "Sample Resource 08 • Illustrative",
    relevantExams: ["UPSC CSE Prelims", "UPSC Mains GS I", "State PCS"],
    description:
      "Illustrative placeholder compendium covering mountain passes, river basins, biosphere reserves, and strategic maritime straits.",
    highlights: [
      "River systems and major tributaries mapped region-wise",
      "Key straits, seas, and geopolitical chokepoints",
      "Biosphere reserves and national parks reference tables",
    ],
  },
  {
    slug: "polity-constitutional-bodies-revision-sheet",
    title: "Constitutional & Statutory Bodies Quick Revision",
    subject: "Indian Polity",
    topic: "Constitutional Framework",
    resourceType: "Notes",
    format: "PDF",
    uploadedAt: "Sample Resource 07 • Illustrative",
    relevantExams: ["UPSC CSE Prelims", "UPSC Mains GS II", "State PCS"],
    description:
      "Illustrative comparative reference sheet detailing constitutional articles, appointment, tenure, and removal mechanisms.",
    highlights: [
      "Side-by-side comparison of Constitutional vs. Statutory bodies",
      "Key constitutional articles and amendment references",
    ],
  },
  {
    slug: "environment-international-conventions-notes",
    title: "Environment Conventions, Protocols & Frameworks",
    subject: "Environment",
    topic: "Environmental Governance",
    resourceType: "Notes",
    format: "PDF",
    uploadedAt: "Sample Resource 06 • Illustrative",
    relevantExams: ["UPSC CSE Prelims", "UPSC Mains GS III", "State PCS"],
    description:
      "Illustrative summary of major global environmental agreements, national conservation laws, and protected area categories.",
    highlights: [
      "UNFCCC, CBD, Ramsar, and CITES foundational overview",
      "Indian statutory bodies under environmental legislation",
    ],
  },
  {
    slug: "modern-history-chronology-study-guide",
    title: "Modern Indian History Thematic Chronology",
    subject: "History",
    topic: "Freedom Struggle & Reforms",
    resourceType: "Study Guide",
    format: "PDF",
    uploadedAt: "Sample Resource 05 • Illustrative",
    relevantExams: ["UPSC CSE Prelims", "UPSC Mains GS I", "State PCS"],
    description:
      "Illustrative thematic timeline linking socio-religious reform movements, constitutional acts, and national movement milestones.",
  },
  {
    slug: "indian-economy-monetary-fiscal-primer",
    title: "Monetary Policy, Banking & Fiscal Architecture Primer",
    subject: "Economy",
    topic: "Macroeconomics & Banking",
    resourceType: "Study Guide",
    format: "PDF",
    uploadedAt: "Sample Resource 04 • Illustrative",
    relevantExams: ["UPSC CSE Prelims", "UPSC Mains GS III", "State PCS"],
    description:
      "Illustrative concept guide explaining liquidity tools, inflation targeting, fiscal deficit indicators, and public finance terms.",
  },
  {
    slug: "science-tech-space-biotech-notes",
    title: "Space Systems & Biotechnology Core Concepts",
    subject: "Science & Technology",
    topic: "Emerging Technologies",
    resourceType: "Notes",
    format: "PDF",
    uploadedAt: "Sample Resource 03 • Illustrative",
    relevantExams: ["UPSC CSE Prelims", "UPSC Mains GS III"],
    description:
      "Illustrative revision notes covering satellite orbits, launch vehicle stages, gene editing fundamentals, and vaccine platforms.",
  },
  {
    slug: "international-relations-global-groupings-reference",
    title: "International Organizations & Regional Groupings Reference",
    subject: "International Relations",
    topic: "Global Institutions",
    resourceType: "Reference Material",
    format: "PDF",
    uploadedAt: "Sample Resource 02 • Illustrative",
    relevantExams: ["UPSC CSE Prelims", "UPSC Mains GS II"],
    description:
      "Illustrative reference sheet summarizing founding mandates, headquarters, and India's participation across multilateral forums.",
  },
  {
    slug: "gs-mains-answer-structuring-guide",
    title: "General Studies Mains Answer Structuring Framework",
    subject: "General Studies",
    topic: "Mains Answer Writing",
    resourceType: "Study Guide",
    format: "PDF",
    uploadedAt: "Sample Resource 01 • Illustrative",
    relevantExams: ["UPSC Mains GS I–IV", "State PCS Mains"],
    description:
      "Illustrative study guide outlining directive-word interpretation, introduction-body-conclusion balance, and diagram usage.",
  },
];

export function getResourceBySlug(slug: string): StudyResource | undefined {
  return PLACEHOLDER_STUDY_RESOURCES.find((item) => item.slug === slug);
}

export function getRelatedResources(
  currentSlug: string,
  subject: string,
  limit = 3
): StudyResource[] {
  const sameSubject = PLACEHOLDER_STUDY_RESOURCES.filter(
    (item) => item.slug !== currentSlug && item.subject === subject
  );
  const others = PLACEHOLDER_STUDY_RESOURCES.filter(
    (item) => item.slug !== currentSlug && item.subject !== subject
  );
  return [...sameSubject, ...others].slice(0, limit);
}
