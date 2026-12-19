import type { PracticeSet } from "@/types/content";

export const PRACTICE_SUBJECTS = [
  "Indian Polity",
  "Geography",
  "Environment",
  "Economy",
  "History",
  "Science & Technology",
  "Current Affairs",
  "General Studies",
] as const;

export const PLACEHOLDER_PRACTICE_SETS: PracticeSet[] = [
  {
    slug: "indian-polity-constitutional-foundations",
    title: "Constitutional Foundations & Federalism (Sample Set)",
    subject: "Indian Polity",
    topic: "Constitutional Framework",
    difficulty: "Foundation",
    description:
      "Illustrative sample MCQs covering constitutional provisions, schedules, and federal governance concepts.",
    questions: [
      {
        id: "pol-1",
        prompt:
          "Illustrative Sample: Which Article of the Constitution of India empowers Parliament to provide for the adjudication of disputes relating to waters of inter-state rivers?",
        options: [
          { id: "a", label: "Article 131" },
          { id: "b", label: "Article 262" },
          { id: "c", label: "Article 280" },
          { id: "d", label: "Article 312" },
        ],
        correctOptionId: "b",
        explanation:
          "Article 262 specifically empowers Parliament to enact laws for adjudicating inter-state river or river valley water disputes.",
      },
      {
        id: "pol-2",
        prompt:
          "Illustrative Sample: Which Schedule of the Constitution of India distributes legislative powers between the Union and the States?",
        options: [
          { id: "a", label: "Fourth Schedule" },
          { id: "b", label: "Fifth Schedule" },
          { id: "c", label: "Seventh Schedule" },
          { id: "d", label: "Ninth Schedule" },
        ],
        correctOptionId: "c",
        explanation:
          "The Seventh Schedule contains the Union List, State List, and Concurrent List defining legislative jurisdiction.",
      },
      {
        id: "pol-3",
        prompt:
          "Illustrative Sample: Which constitutional body is tasked with recommending the distribution of net tax proceeds between the Union and the States?",
        options: [
          { id: "a", label: "Finance Commission" },
          { id: "b", label: "Election Commission" },
          { id: "c", label: "Comptroller and Auditor General" },
          { id: "d", label: "Union Public Service Commission" },
        ],
        correctOptionId: "a",
        explanation:
          "Under Article 280, the Finance Commission makes recommendations regarding vertical and horizontal tax devolution.",
      },
      {
        id: "pol-4",
        prompt:
          "Illustrative Sample: In the parliamentary system, a Money Bill can be introduced in which House of Parliament?",
        options: [
          { id: "a", label: "Either House of Parliament" },
          { id: "b", label: "Rajya Sabha only" },
          { id: "c", label: "Lok Sabha only" },
          { id: "d", label: "Joint sitting of both Houses" },
        ],
        correctOptionId: "c",
        explanation:
          "Under Article 109, a Money Bill can only be introduced in the Lok Sabha with the prior recommendation of the President.",
      },
    ],
  },
  {
    slug: "geography-monsoon-plate-tectonics",
    title: "Geomorphology & Indian Monsoon Basics (Sample Set)",
    subject: "Geography",
    topic: "Physical Geography",
    difficulty: "Moderate",
    description:
      "Illustrative sample MCQs on plate boundaries, monsoon dynamics, and physical geography fundamentals.",
    questions: [
      {
        id: "geo-1",
        prompt:
          "Illustrative Sample: Fold mountains such as the Himalayas are primarily associated with which type of plate boundary?",
        options: [
          { id: "a", label: "Divergent oceanic boundary" },
          { id: "b", label: "Convergent continental-continental boundary" },
          { id: "c", label: "Transform fault boundary" },
          { id: "d", label: "Intraplate hot-spot" },
        ],
        correctOptionId: "b",
        explanation:
          "Continental-continental convergence compresses crustal strata upward, forming major fold mountain belts.",
      },
      {
        id: "geo-2",
        prompt:
          "Illustrative Sample: Which phenomenon refers to the periodic warming of sea surface temperatures in the central and eastern equatorial Pacific Ocean?",
        options: [
          { id: "a", label: "El Nino" },
          { id: "b", label: "La Nina" },
          { id: "c", label: "Coriolis deflection" },
          { id: "d", label: "Western Disturbance" },
        ],
        correctOptionId: "a",
        explanation:
          "El Nino involves anomalous warming of the central and eastern equatorial Pacific, often influencing global monsoon circulation.",
      },
      {
        id: "geo-3",
        prompt:
          "Illustrative Sample: The Inter-Tropical Convergence Zone (ITCZ) is best described as a belt of:",
        options: [
          { id: "a", label: "High atmospheric pressure near the poles" },
          { id: "b", label: "Converging trade winds and low pressure near the equator" },
          { id: "c", label: "Katabatic winds descending mountain slopes" },
          { id: "d", label: "Permanent subtropical anticyclones" },
        ],
        correctOptionId: "b",
        explanation:
          "The ITCZ is a low-pressure zone where northeast and southeast trade winds converge and air rises.",
      },
      {
        id: "geo-4",
        prompt:
          "Illustrative Sample: Which strait separates India and Sri Lanka?",
        options: [
          { id: "a", label: "Malacca Strait" },
          { id: "b", label: "Palk Strait" },
          { id: "c", label: "Hormuz Strait" },
          { id: "d", label: "Bab-el-Mandeb" },
        ],
        correctOptionId: "b",
        explanation:
          "The Palk Strait connects the Bay of Bengal with the Gulf of Mannar between Tamil Nadu and Sri Lanka.",
      },
    ],
  },
  {
    slug: "environment-conventions-biodiversity",
    title: "Environmental Conventions & Conservation (Sample Set)",
    subject: "Environment",
    topic: "Environmental Governance",
    difficulty: "Moderate",
    description:
      "Illustrative sample MCQs on international environmental frameworks and biodiversity conservation principles.",
    questions: [
      {
        id: "env-1",
        prompt:
          "Illustrative Sample: The Ramsar Convention is primarily dedicated to the conservation and wise use of:",
        options: [
          { id: "a", label: "Coral reefs only" },
          { id: "b", label: "Wetlands" },
          { id: "c", label: "Stratospheric ozone" },
          { id: "d", label: "Migratory marine mammals" },
        ],
        correctOptionId: "b",
        explanation:
          "Adopted in 1971, the Ramsar Convention provides the framework for the conservation and wise use of wetlands.",
      },
      {
        id: "env-2",
        prompt:
          "Illustrative Sample: Which international agreement focuses specifically on regulating international trade in endangered wild fauna and flora?",
        options: [
          { id: "a", label: "Basel Convention" },
          { id: "b", label: "Montreal Protocol" },
          { id: "c", label: "CITES" },
          { id: "d", label: "Stockholm Convention" },
        ],
        correctOptionId: "c",
        explanation:
          "CITES (Convention on International Trade in Endangered Species of Wild Fauna and Flora) regulates cross-border wildlife trade.",
      },
      {
        id: "env-3",
        prompt:
          "Illustrative Sample: Which term describes the gradual enrichment of a water body with nutrients, often leading to algal blooms?",
        options: [
          { id: "a", label: "Biomagnification" },
          { id: "b", label: "Eutrophication" },
          { id: "c", label: "Salinization" },
          { id: "d", label: "Carbon sequestration" },
        ],
        correctOptionId: "b",
        explanation:
          "Eutrophication occurs when excess nitrogen and phosphorus stimulate excessive aquatic plant and algal growth, depleting dissolved oxygen.",
      },
    ],
  },
  {
    slug: "economy-fiscal-monetary-concepts",
    title: "Fiscal Policy & Monetary Instruments (Sample Set)",
    subject: "Economy",
    topic: "Macroeconomics",
    difficulty: "Prelims-Level",
    description:
      "Illustrative sample MCQs covering public finance indicators, central banking tools, and macroeconomic terminology.",
    questions: [
      {
        id: "eco-1",
        prompt:
          "Illustrative Sample: Which indicator represents the difference between total government expenditure and total receipts excluding borrowings?",
        options: [
          { id: "a", label: "Revenue Deficit" },
          { id: "b", label: "Primary Deficit" },
          { id: "c", label: "Fiscal Deficit" },
          { id: "d", label: "Current Account Deficit" },
        ],
        correctOptionId: "c",
        explanation:
          "Fiscal deficit measures total borrowing requirements of the government (total expenditure minus non-debt receipts).",
      },
      {
        id: "eco-2",
        prompt:
          "Illustrative Sample: When the central bank raises the Repo Rate, what is the typical intended macroeconomic effect?",
        options: [
          { id: "a", label: "Increase money supply rapidly" },
          { id: "b", label: "Moderate inflation by making borrowing costlier" },
          { id: "c", label: "Eliminate reserve requirements for banks" },
          { id: "d", label: "Fix the fiscal deficit automatically" },
        ],
        correctOptionId: "b",
        explanation:
          "Raising the repo rate increases short-term borrowing costs for commercial banks, helping temper credit growth and inflation.",
      },
      {
        id: "eco-3",
        prompt:
          "Illustrative Sample: Which of the following is classified as Capital Expenditure rather than Revenue Expenditure?",
        options: [
          { id: "a", label: "Interest payments on past loans" },
          { id: "b", label: "Salaries of administrative staff" },
          { id: "c", label: "Construction of a national highway" },
          { id: "d", label: "Routine maintenance subsidies" },
        ],
        correctOptionId: "c",
        explanation:
          "Capital expenditure creates physical or financial assets or reduces liabilities, whereas salaries and interest payments are revenue expenditure.",
      },
    ],
  },
];

export function getPracticeSetBySlug(slug: string): PracticeSet | undefined {
  return PLACEHOLDER_PRACTICE_SETS.find((item) => item.slug === slug);
}
