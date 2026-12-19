import type {
  ArticlePreview,
  ExamUpdatePreview,
  ResourcePreview,
  VideoPreview,
} from "@/types/content";

export const YOUTUBE_CHANNEL_URL =
  "https://www.youtube.com/@SATENDERGEOTECHUPSC";

export const PLACEHOLDER_ARTICLES: ArticlePreview[] = [
  {
    slug: "india-energy-transition-critical-minerals",
    title: "India's Critical Minerals Strategy & Clean Energy Supply Chains",
    category: "Economy & Environment",
    publishedAt: "Sample Issue • GS III",
    excerpt:
      "An analytical overview of domestic exploration initiatives, strategic mineral partnerships, and industrial policy implications for Prelims and Mains.",
  },
  {
    slug: "cooperative-federalism-inter-state-water-disputes",
    title: "Cooperative Federalism and Inter-State River Water Governance",
    category: "Indian Polity",
    publishedAt: "Sample Issue • GS II",
    excerpt:
      "Examining constitutional provisions under Article 262, tribunal mechanisms, and recent institutional reforms in river basin management.",
  },
  {
    slug: "semiconductor-ecosystem-digital-public-infrastructure",
    title: "Semiconductor Mission & Digital Public Infrastructure",
    category: "Science & Technology",
    publishedAt: "Sample Issue • GS III",
    excerpt:
      "Understanding fabrication incentives, design-linked support, and India's evolving technological self-reliance framework.",
  },
];

export const PLACEHOLDER_VIDEOS: VideoPreview[] = [
  {
    slug: "geomorphology-plate-tectonics-foundation",
    title: "Plate Tectonics & Mountain Building — Conceptual Foundation",
    category: "Geography",
    duration: "42:15",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
  },
  {
    slug: "upsc-prelims-current-affairs-approach",
    title: "Integrating Current Affairs with Static General Studies",
    category: "Strategy & GS",
    duration: "28:40",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
  },
  {
    slug: "indian-monsoon-mechanism-enso",
    title: "Indian Monsoon Mechanism, Jet Streams & ENSO Dynamics",
    category: "Geography & Environment",
    duration: "36:50",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
  },
];

export const PLACEHOLDER_RESOURCES: ResourcePreview[] = [
  {
    slug: "gs-geography-mapping-compendium",
    title: "India & World Physical Mapping Compendium",
    subject: "Geography",
    description:
      "Structured map-work notes covering mountain passes, river systems, biosphere reserves, and strategic straits.",
    format: "PDF",
  },
  {
    slug: "polity-constitutional-bodies-revision-sheet",
    title: "Constitutional & Statutory Bodies Quick Revision",
    subject: "Indian Polity",
    description:
      "Comparative reference sheet detailing composition, tenure, removal, and mandate for Prelims revision.",
    format: "PDF",
  },
  {
    slug: "environment-international-conventions-notes",
    title: "Environment Conventions, Protocols & COP Outcomes",
    subject: "Environment & Ecology",
    description:
      "Concise summary of global environmental frameworks, national legislation, and protected area categories.",
    format: "PDF",
  },
];

export const PLACEHOLDER_UPDATES: ExamUpdatePreview[] = [
  {
    slug: "upsc-cse-examination-calendar-notice",
    title: "Sample UPSC Civil Services Examination Notification Placeholder",
    organization: "UPSC",
    publishedAt: "Placeholder Notice",
    deadline: "To be updated from official UPSC release",
    officialUrl: "https://upsc.gov.in",
  },
  {
    slug: "state-pcs-preliminary-schedule-update",
    title: "Sample State PCS Preliminary Examination Schedule Placeholder",
    organization: "State PCS",
    publishedAt: "Placeholder Notice",
    deadline: "To be updated from official commission notice",
  },
  {
    slug: "upsc-mains-daf-guidelines-update",
    title: "Sample Detailed Application Form (DAF) Guidelines Placeholder",
    organization: "UPSC",
    publishedAt: "Placeholder Notice",
    officialUrl: "https://upsc.gov.in",
  },
];
