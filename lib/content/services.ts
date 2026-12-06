import type { EngagementType, Service } from "./types";

export const services: Service[] = [
  {
    id: "business-development",
    title: "Business Development & Strategy",
    description:
      "Market research, feasibility studies, market-entry strategy and growth planning, from someone who does it daily for an energy group.",
    forWho: "Startups, SMEs and established businesses exploring new markets or products.",
    deliverables: ["Market & feasibility studies", "Go-to-market plans", "Investor & board presentations", "Partnership strategy"],
  },
  {
    id: "it-advisory",
    title: "IT Solutions & Digital Transformation",
    description:
      "Choosing, implementing and running the right technology, with particular depth in hotels and hospitality.",
    forWho: "Hotels, restaurants and businesses modernising their operations.",
    deliverables: ["Software selection & recommendations", "Systems & infrastructure setup", "Process digitisation", "Ongoing IT management"],
  },
  {
    id: "product-build",
    title: "Product & Web Builds",
    description:
      "From product strategy to a shipped website, web app or platform: requirements, design, development and launch.",
    forWho: "Founders and companies who need a product or digital presence built properly.",
    deliverables: ["Corporate websites", "Web applications", "Product requirements (PRDs)", "MVP planning"],
  },
  {
    id: "personal-development",
    title: "Career & Personal Development",
    description:
      "Mentoring and coaching for young professionals and graduates on career direction, positioning and growth.",
    forWho: "Graduates, early-career professionals and career changers.",
    deliverables: ["Career strategy sessions", "CV & LinkedIn positioning", "Interview preparation", "Growth plans"],
  },
];

export const engagementTypes: EngagementType[] = [
  {
    title: "Discovery Call",
    duration: "15 minutes · free",
    description: "A short conversation to understand your goals and see if we're a good fit.",
  },
  {
    title: "Strategy Session",
    duration: "60–90 minutes",
    description: "A focused working session on one problem: a decision, a plan or a review.",
  },
  {
    title: "Project Engagement",
    duration: "Fixed scope",
    description: "A one-time project with clear deliverables, such as a website, study or product plan.",
  },
  {
    title: "Advisory Retainer",
    duration: "Monthly",
    description: "Ongoing access for businesses that want a technology and growth partner.",
  },
];

/** Reasons people reach out: used by the contact form's topic picker. */
export const enquiryTopics = [
  "Business opportunity",
  "Collaboration",
  "Consulting",
  "One-time project",
  "Speaking / media",
  "Something else",
] as const;
