import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";
import type { VideoLecture } from "@/types/content";

export const VIDEO_CATEGORIES = [
  "Current Affairs",
  "Science & Technology",
  "Environment",
  "International Relations",
  "Indian Polity",
  "Economy",
  "General Studies",
  "Motivation and Guidance",
] as const;

export const PLACEHOLDER_VIDEOS_LIBRARY: VideoLecture[] = [
  {
    slug: "geomorphology-plate-tectonics-foundation",
    title: "Plate Tectonics & Mountain Building — Conceptual Foundation",
    category: "General Studies",
    duration: "Sample • 42:15",
    publishedAt: "Sample Lecture 08 • Illustrative",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
    featured: true,
    description:
      "Illustrative placeholder lecture covering lithospheric plates, convergent boundaries, and fold mountain formation for UPSC Prelims and GS Paper I.",
    keyTakeaways: [
      "Divergent, convergent, and transform plate boundaries",
      "Orogeny and Himalayan tectonic evolution",
      "Linking static geomorphology with Prelims map questions",
    ],
  },
  {
    slug: "upsc-prelims-current-affairs-approach",
    title: "Integrating Current Affairs with Static General Studies",
    category: "Current Affairs",
    duration: "Sample • 28:40",
    publishedAt: "Sample Lecture 07 • Illustrative",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
    description:
      "Illustrative placeholder session on connecting daily news developments with constitutional, economic, and geographical fundamentals.",
    keyTakeaways: [
      "Filtering news for UPSC syllabus relevance",
      "Building concise revision notes by GS paper",
    ],
  },
  {
    slug: "indian-monsoon-mechanism-enso",
    title: "Indian Monsoon Mechanism, Jet Streams & ENSO Dynamics",
    category: "Environment",
    duration: "Sample • 36:50",
    publishedAt: "Sample Lecture 06 • Illustrative",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
    description:
      "Illustrative placeholder lecture explaining seasonal wind reversals, ITCZ shifts, Indian Ocean Dipole, and El Nino impacts.",
  },
  {
    slug: "constitutional-framework-parliamentary-committees",
    title: "Parliamentary Committees & Legislative Oversight",
    category: "Indian Polity",
    duration: "Sample • 31:10",
    publishedAt: "Sample Lecture 05 • Illustrative",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
    description:
      "Illustrative placeholder lecture examining standing committees, financial committees, and executive accountability.",
  },
  {
    slug: "fiscal-policy-budget-basics-upsc",
    title: "Fiscal Deficit, FRBM Framework & Capital Expenditure",
    category: "Economy",
    duration: "Sample • 34:20",
    publishedAt: "Sample Lecture 04 • Illustrative",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
    description:
      "Illustrative placeholder session breaking down revenue vs. capital expenditure and public debt indicators for GS Paper III.",
  },
  {
    slug: "space-technology-launch-vehicles-overview",
    title: "Launch Vehicle Architectures & Satellite Orbits",
    category: "Science & Technology",
    duration: "Sample • 29:05",
    publishedAt: "Sample Lecture 03 • Illustrative",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
    description:
      "Illustrative placeholder lecture comparing LEO, MEO, and geostationary orbits alongside multi-stage propulsion concepts.",
  },
  {
    slug: "multilateral-institutions-indias-foreign-policy",
    title: "Multilateral Groupings & India's Strategic Partnerships",
    category: "International Relations",
    duration: "Sample • 33:45",
    publishedAt: "Sample Lecture 02 • Illustrative",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
    description:
      "Illustrative placeholder overview of regional groupings, global governance reforms, and neighbourhood diplomacy.",
  },
  {
    slug: "upsc-cse-annual-study-plan-guidance",
    title: "Structuring a Sustainable UPSC & State PCS Study Routine",
    category: "Motivation and Guidance",
    duration: "Sample • 24:30",
    publishedAt: "Sample Lecture 01 • Illustrative",
    youtubeUrl: YOUTUBE_CHANNEL_URL,
    description:
      "Illustrative placeholder guidance session on balancing Prelims revision, Mains answer writing, and weekly mock practice.",
  },
];

export function getVideoBySlug(slug: string): VideoLecture | undefined {
  return PLACEHOLDER_VIDEOS_LIBRARY.find((video) => video.slug === slug);
}

export function getRelatedVideos(
  currentSlug: string,
  category: string,
  limit = 3
): VideoLecture[] {
  const sameCategory = PLACEHOLDER_VIDEOS_LIBRARY.filter(
    (item) => item.slug !== currentSlug && item.category === category
  );
  const others = PLACEHOLDER_VIDEOS_LIBRARY.filter(
    (item) => item.slug !== currentSlug && item.category !== category
  );
  return [...sameCategory, ...others].slice(0, limit);
}
