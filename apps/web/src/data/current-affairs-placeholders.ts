import type { CurrentAffairsArticle } from "@/types/content";

export const CURRENT_AFFAIRS_CATEGORIES = [
  "National Affairs",
  "International Relations",
  "Science & Technology",
  "Environment & Ecology",
  "Economy",
  "Polity & Governance",
  "Defence & Security",
  "Government Schemes",
  "Health & Biotechnology",
] as const;

export const PLACEHOLDER_CURRENT_AFFAIRS: CurrentAffairsArticle[] = [
  {
    slug: "india-energy-transition-critical-minerals",
    sortOrder: 9,
    title: "India's Critical Minerals Strategy & Clean Energy Supply Chains",
    category: "Economy",
    publishedAt: "Sample Issue 09 • Illustrative",
    excerpt:
      "An analytical overview of domestic exploration initiatives, strategic mineral partnerships, and industrial policy implications for Prelims and Mains.",
    introduction:
      "Illustrative placeholder article: Minerals such as lithium, cobalt, nickel, and rare earth elements underpin battery storage, grid modernization, and clean energy manufacturing. For UPSC preparation, this topic bridges economic policy, resource geography, and international supply-chain resilience.",
    sections: [
      {
        heading: "Context & Policy Direction",
        paragraphs: [
          "As India expands renewable power capacity and electric mobility, securing reliable access to upstream mineral inputs becomes a long-term industrial priority.",
          "Policy discussions typically focus on domestic geological mapping, auction frameworks for deep-seated minerals, and refining capacity.",
        ],
      },
      {
        heading: "Supply Chain & Geoeconomic Dimensions",
        paragraphs: [
          "Mineral processing is often geographically concentrated, creating strategic vulnerabilities for import-dependent economies.",
          "Diversified bilateral partnerships and recycling standards are frequently examined as complementary pillars of resource security.",
        ],
      },
    ],
    importantFacts: [
      "Critical minerals are inputs essential to clean-tech, electronics, and defence manufacturing.",
      "Supply-chain concentration makes mineral diplomacy an active part of International Relations and Economy.",
    ],
    whyItMatters:
      "Connects GS Paper III (Indian Economy, Infrastructure, Environment) with GS Paper II (Bilateral & Multilateral Groupings).",
    prelimsRelevance: [
      "Distinction between major, minor, and critical/strategic minerals in Indian mining frameworks.",
      "Key mineral-rich regions and global refining hubs.",
    ],
    mainsPerspective:
      "Evaluate how domestic exploration, processing incentives, and international mineral partnerships together reduce import dependence.",
    syllabusTopics: [
      "GS III: Indian Economy & Resource Mobilization",
      "GS III: Infrastructure & Energy",
      "GS I: Distribution of Key Natural Resources",
    ],
    practiceQuestion: {
      prompt:
        "Which of the following factors primarily motivates national critical mineral strategies?",
      options: [
        "Concentration of mineral processing in a small number of countries",
        "Elimination of all domestic environmental impact assessments",
        "Replacement of electricity grids with fossil-fuel generators",
        "Complete suspension of international trade agreements",
      ],
      answerNote:
        "Illustrative answer: Option A — supply-chain concentration and clean-energy demand drive strategic mineral planning.",
    },
  },
  {
    slug: "cooperative-federalism-inter-state-water-disputes",
    sortOrder: 8,
    title: "Cooperative Federalism and Inter-State River Water Governance",
    category: "Polity & Governance",
    publishedAt: "Sample Issue 08 • Illustrative",
    excerpt:
      "Examining constitutional provisions under Article 262, tribunal mechanisms, and recent institutional reforms in river basin management.",
    introduction:
      "Illustrative placeholder article: Inter-state river water sharing tests the balance between federal autonomy and national coordination. Understanding the constitutional architecture is essential for both Prelims and Mains.",
    sections: [
      {
        heading: "Constitutional Framework",
        paragraphs: [
          "Water is primarily a State subject under the Seventh Schedule, while Parliament holds power under Entry 56 of the Union List to regulate inter-state rivers.",
          "Article 262 empowers Parliament to provide for the adjudication of disputes relating to waters of inter-state rivers or river valleys.",
        ],
      },
      {
        heading: "Institutional Challenges",
        paragraphs: [
          "Tribunal proceedings can face delays in data verification, award implementation, and changing hydrological baselines.",
          "Basin-wide hydrological data sharing and cooperative river basin organizations are often proposed to complement adjudication.",
        ],
      },
    ],
    importantFacts: [
      "Article 262 deals specifically with adjudication of inter-state river water disputes.",
      "Parliament enacted the Inter-State River Water Disputes Act, 1956 under Article 262.",
    ],
    whyItMatters:
      "High-yield constitutional topic for GS Paper II (Indian Polity, Federalism, Dispute Resolution Mechanisms).",
    prelimsRelevance: [
      "Article 262 vs. Article 131 (Original Jurisdiction of the Supreme Court).",
      "Seventh Schedule entries related to water and inter-state rivers.",
    ],
    mainsPerspective:
      "Assess the shift from purely adversarial tribunal adjudication toward integrated basin-level water governance.",
    syllabusTopics: [
      "GS II: Functions and Responsibilities of the Union and the States",
      "GS II: Issues and Challenges Pertaining to the Federal Structure",
    ],
  },
  {
    slug: "semiconductor-ecosystem-digital-public-infrastructure",
    sortOrder: 7,
    title: "Semiconductor Mission & Digital Public Infrastructure",
    category: "Science & Technology",
    publishedAt: "Sample Issue 07 • Illustrative",
    excerpt:
      "Understanding fabrication incentives, design-linked support, and India's evolving technological self-reliance framework.",
    introduction:
      "Illustrative placeholder article: Semiconductor design and fabrication form the hardware backbone of modern digital economies, complementing software-layer Digital Public Infrastructure (DPI).",
    sections: [
      {
        heading: "From Chip Design to Fabrication",
        paragraphs: [
          "While India has a strong semiconductor design talent base, wafer fabrication and ATMP (Assembly, Testing, Marking, and Packaging) require capital-intensive ecosystems.",
          "Incentive frameworks aim to attract compound semiconductor fabs, silicon fabs, and OSAT/ATMP units.",
        ],
      },
    ],
    importantFacts: [
      "Semiconductor manufacturing spans design, wafer fabrication, and ATMP/OSAT stages.",
      "Ultra-pure water, uninterrupted power, and specialized supply chains are critical fab prerequisites.",
    ],
    whyItMatters:
      "Frequently tested in GS Paper III under Science & Technology, Indigenization of Technology, and Industrial Policy.",
    syllabusTopics: [
      "GS III: Science and Technology — Developments and Applications",
      "GS III: Indigenization of Technology",
    ],
  },
  {
    slug: "urban-heat-islands-climate-resilient-cities",
    sortOrder: 6,
    title: "Urban Heat Islands & Climate-Resilient City Planning",
    category: "Environment & Ecology",
    publishedAt: "Sample Issue 06 • Illustrative",
    excerpt:
      "Examining heat-action plans, permeable urban surfaces, and blue-green infrastructure for Indian metropolitan centres.",
    introduction:
      "Illustrative placeholder article: Rapid urbanization alters local microclimates through heat-retaining surfaces and reduced vegetation, intensifying summer heat stress.",
    sections: [
      {
        heading: "Drivers & Mitigation",
        paragraphs: [
          "Dense concrete cover, low albedo roofs, and waste heat from transport and cooling systems elevate urban night-time temperatures.",
          "Blue-green infrastructure, urban forestry, and cool-roof building codes are key adaptation measures.",
        ],
      },
    ],
    whyItMatters:
      "Links GS Paper I (Urbanization) with GS Paper III (Climate Change & Disaster Management).",
    syllabusTopics: [
      "GS I: Urbanization, Problems and Remedies",
      "GS III: Environmental Pollution and Degradation",
    ],
  },
  {
    slug: "indo-pacific-maritime-connectivity-framework",
    sortOrder: 5,
    title: "Maritime Connectivity & Supply Chain Resilience in the Indo-Pacific",
    category: "International Relations",
    publishedAt: "Sample Issue 05 • Illustrative",
    excerpt:
      "Analyzing port infrastructure, sea lanes of communication, and regional cooperation frameworks.",
    introduction:
      "Illustrative placeholder article: Sea lanes in the Indian Ocean and broader Indo-Pacific carry a substantial share of global energy and merchandise trade.",
    sections: [
      {
        heading: "Strategic & Economic Significance",
        paragraphs: [
          "Maritime domain awareness, port modernization, and humanitarian assistance/disaster relief (HADR) cooperation anchor regional partnerships.",
        ],
      },
    ],
    syllabusTopics: [
      "GS II: India and its Neighbourhood & Regional Groupings",
    ],
  },
  {
    slug: "digital-health-mission-primary-care-integration",
    sortOrder: 4,
    title: "Interoperable Digital Health Records & Primary Healthcare Delivery",
    category: "Health & Biotechnology",
    publishedAt: "Sample Issue 04 • Illustrative",
    excerpt:
      "Reviewing electronic health records, telemedicine adoption, and data privacy safeguards in public health.",
    introduction:
      "Illustrative placeholder article: Digital health architectures aim to connect primary health centres, diagnostic labs, and tertiary hospitals through standardized, consent-based records.",
    sections: [
      {
        heading: "Opportunities & Safeguards",
        paragraphs: [
          "Portability of patient history reduces duplicate testing, while strong consent and encryption standards remain essential for citizen trust.",
        ],
      },
    ],
    syllabusTopics: [
      "GS II: Issues Relating to Development and Management of Health",
    ],
  },
  {
    slug: "financial-inclusion-direct-benefit-architecture",
    sortOrder: 3,
    title: "Welfare Delivery Architecture & Last-Mile Financial Inclusion",
    category: "Government Schemes",
    publishedAt: "Sample Issue 03 • Illustrative",
    excerpt:
      "Assessing targeted welfare delivery, digital identity linkages, and rural banking reach.",
    introduction:
      "Illustrative placeholder article: Direct benefit transfer mechanisms rely on interoperable banking access, grievance redressal, and accurate beneficiary verification.",
    sections: [
      {
        heading: "Governance Outcomes",
        paragraphs: [
          "Reducing intermediary leakages must be paired with offline-friendly grievance mechanisms so vulnerable households are never excluded.",
        ],
      },
    ],
    syllabusTopics: [
      "GS II: Welfare Schemes for Vulnerable Sections",
    ],
  },
  {
    slug: "space-situational-awareness-orbital-debris",
    sortOrder: 2,
    title: "Space Situational Awareness & Orbital Debris Management",
    category: "Defence & Security",
    publishedAt: "Sample Issue 02 • Illustrative",
    excerpt:
      "Understanding satellite tracking, collision avoidance, and norms for sustainable outer-space operations.",
    introduction:
      "Illustrative placeholder article: Expanding low-Earth orbit constellations increase the importance of tracking debris and protecting critical space assets.",
    sections: [
      {
        heading: "Security & Sustainability",
        paragraphs: [
          "Space situational awareness combines ground-based radar, optical telescopes, and international data-sharing protocols.",
        ],
      },
    ],
    syllabusTopics: [
      "GS III: Awareness in the Fields of Space & Security Challenges",
    ],
  },
  {
    slug: "logistics-corridors-multimodal-infrastructure",
    sortOrder: 1,
    title: "Multimodal Logistics Corridors & Regional Economic Integration",
    category: "National Affairs",
    publishedAt: "Sample Issue 01 • Illustrative",
    excerpt:
      "Exploring how dedicated freight corridors, inland waterways, and industrial nodes lower logistics costs.",
    introduction:
      "Illustrative placeholder article: Integrated planning across rail, road, ports, and warehousing helps reduce turnaround times and improve manufacturing competitiveness.",
    sections: [
      {
        heading: "Coordinated Infrastructure Planning",
        paragraphs: [
          "Synchronizing land acquisition, environmental clearances, and multimodal terminals prevents bottlenecks between production clusters and ports.",
        ],
      },
    ],
    syllabusTopics: [
      "GS III: Infrastructure — Energy, Ports, Roads, Airports, Railways",
    ],
  },
];

export function getArticleBySlug(slug: string): CurrentAffairsArticle | undefined {
  return PLACEHOLDER_CURRENT_AFFAIRS.find((article) => article.slug === slug);
}

export function getRelatedArticles(
  currentSlug: string,
  category: string,
  limit = 3
): CurrentAffairsArticle[] {
  const sameCategory = PLACEHOLDER_CURRENT_AFFAIRS.filter(
    (item) => item.slug !== currentSlug && item.category === category
  );
  const others = PLACEHOLDER_CURRENT_AFFAIRS.filter(
    (item) => item.slug !== currentSlug && item.category !== category
  );
  return [...sameCategory, ...others].slice(0, limit);
}
