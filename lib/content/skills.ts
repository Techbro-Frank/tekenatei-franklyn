/**
 * Skills, grouped by field. Powers the /skills page and the home "Toolkit" strip.
 * Evidence links point to real work (case studies on /work or GitHub repos).
 */

export type SkillFieldId = "engineering" | "ai-security" | "product" | "business" | "operations" | "leadership";

export interface SkillCategory {
  title: string;
  skills: string[];
}

export interface SkillEvidence {
  label: string;
  href: string;
}

export interface SkillField {
  id: SkillFieldId;
  title: string;
  /** Short label for the tab switcher. */
  tab: string;
  summary: string;
  categories: SkillCategory[];
  evidence: SkillEvidence[];
}

const gh = (repo: string) => `https://github.com/Techbro-Frank/${repo}`;

export const skillFields: SkillField[] = [
  {
    id: "engineering",
    title: "Full Stack Engineering",
    tab: "Engineering",
    summary:
      "From C and the Linux command line at ALX to production websites and APIs today: I design, build and ship the whole stack, front end to database to deployment.",
    categories: [
      {
        title: "Frontend",
        skills: [
          "React 19",
          "Next.js (App Router)",
          "TypeScript",
          "JavaScript (ES6+)",
          "HTML5 & CSS3",
          "Tailwind CSS (v3 & v4)",
          "shadcn/ui & Radix UI",
          "Framer Motion",
          "GSAP & Lenis",
          "React Router",
          "React Hook Form & Zod",
          "TanStack Query",
          "D3 & interactive SVG maps",
          "Responsive design",
          "Accessibility (a11y)",
          "Figma to code",
        ],
      },
      {
        title: "Backend & databases",
        skills: [
          "Node.js",
          "NestJS",
          "REST API design",
          "Python (Flask)",
          "PostgreSQL",
          "MySQL",
          "SQLite / Turso (libSQL)",
          "Drizzle ORM",
          "SQLAlchemy",
          "Authentication & validation",
        ],
      },
      {
        title: "Infrastructure & DevOps",
        skills: [
          "Linux (Ubuntu)",
          "Shell / Bash scripting",
          "Command line",
          "Git & GitHub",
          "Docker",
          "Vercel",
          "GitHub Pages",
          "Domains, DNS & hosting",
          "Vite & build tooling",
          "ESLint & code quality",
          "Testing (Vitest)",
        ],
      },
      {
        title: "Languages",
        skills: ["TypeScript", "JavaScript", "Python", "C", "Shell / Bash", "SQL", "HTML & CSS"],
      },
      {
        title: "Computer science (C)",
        skills: [
          "Data structures",
          "Stacks & queues",
          "Binary trees",
          "Sorting algorithms & Big O",
          "Memory management",
          "Interpreters (Monty bytecode)",
          "Raycasting game (The Maze)",
        ],
      },
    ],
    evidence: [
      { label: "The Corniche Hotel", href: "/work#the-corniche-hotel" },
      { label: "AVAC Horizons", href: "/work#avac-horizons" },
      { label: "Caades Energies", href: "/work#caades-energies" },
      { label: "AirBnB clone (Python, REST API)", href: gh("AirBnB_clone_v3") },
      { label: "Low-level programming (C)", href: gh("alx-low_level_programming") },
      { label: "System engineering & DevOps", href: gh("alx-system_engineering-devops") },
    ],
  },
  {
    id: "ai-security",
    title: "AI & Cybersecurity",
    tab: "AI & Cyber",
    summary:
      "Python is my language for AI. I build assistants and experiments, use AI to ship faster, and keep a security mindset from my time in cybersecurity and ethical hacking.",
    categories: [
      {
        title: "AI & data",
        skills: [
          "Python for AI",
          "PyTorch",
          "AI assistants & chatbots",
          "LLM APIs",
          "Prompt engineering",
          "AI-assisted development",
          "Jupyter & PyCharm",
          "Data analysis",
        ],
      },
      {
        title: "Cybersecurity",
        skills: [
          "Linux security & hardening",
          "Networking fundamentals",
          "Ethical hacking (for fun)",
          "Cryptography basics (RSA)",
          "Secure authentication",
          "Security-minded development",
        ],
      },
    ],
    evidence: [
      { label: "genius.ai (Python assistant)", href: gh("genius.ai") },
      { label: "RSA factoring challenge", href: gh("RSA-Factoring-Challenge") },
      { label: "Higher-level programming (Python)", href: gh("alx-higher_level_programming") },
    ],
  },
  {
    id: "product",
    title: "Product & Project Management",
    tab: "Product",
    summary:
      "I lead products from idea to launch and keep projects moving: discovery, roadmaps, specs, sprints, QA and release, with the engineering depth to talk to developers in their own language.",
    categories: [
      {
        title: "Product management",
        skills: [
          "Product strategy & vision",
          "Roadmapping",
          "Discovery & user research",
          "PRDs & FRDs",
          "Prioritisation",
          "User stories & acceptance criteria",
          "QA, UAT & release",
          "Product analytics",
          "Hospitality SaaS",
        ],
      },
      {
        title: "Project management",
        skills: [
          "Agile / Scrum",
          "Waterfall",
          "Sprint planning",
          "Scheduling & milestones",
          "Stakeholder management",
          "Risk management",
          "Reporting",
          "Cross-functional delivery",
        ],
      },
      {
        title: "Tools",
        skills: ["Jira", "Confluence", "Notion", "Trello", "Slack", "Microsoft Teams", "Figma", "Google Workspace"],
      },
    ],
    evidence: [
      { label: "Anli (hospitality SaaS)", href: "/work#anli" },
      { label: "Hello Sauri", href: "/work#hellosauri" },
    ],
  },
  {
    id: "business",
    title: "Business Development & Strategy",
    tab: "Business",
    summary:
      "I find opportunities and turn them into revenue and partnerships, backed by research, clear positioning and presentations that win rooms.",
    categories: [
      {
        title: "Business development",
        skills: [
          "Market research",
          "Feasibility studies",
          "Lead generation",
          "Strategic partnerships",
          "Proposals & pitching",
          "Negotiation",
          "Client relationships",
        ],
      },
      {
        title: "Strategy & marketing",
        skills: [
          "Market-entry strategy",
          "Investment presentations",
          "Positioning & messaging",
          "Copywriting & content strategy",
          "Digital marketing",
          "Brand building",
        ],
      },
    ],
    evidence: [
      { label: "CAADES Group", href: "/about#experience" },
      { label: "Work with me", href: "/contact" },
    ],
  },
  {
    id: "operations",
    title: "Operations & Procurement",
    tab: "Operations",
    summary:
      "I run procurement and operations for EPC supply in Dubai and oil & gas in Lagos, from upstream supply to downstream distribution.",
    categories: [
      {
        title: "Procurement",
        skills: [
          "EPC procurement",
          "Strategic sourcing & RFQs",
          "OEM & supplier management",
          "Vendor evaluation",
          "Cost control",
          "Quality inspection (SGS)",
        ],
      },
      {
        title: "Operations & logistics",
        skills: [
          "Shipping & freight forwarding",
          "Export documentation",
          "Supply chain (oil & gas)",
          "Process design",
          "HSE practice",
          "IT administration (Microsoft 365)",
        ],
      },
    ],
    evidence: [
      { label: "AVAC Horizons", href: "/work#avac-horizons" },
      { label: "Caades Energies", href: "/work#caades-energies" },
    ],
  },
  {
    id: "leadership",
    title: "Leadership & Communication",
    tab: "Leadership",
    summary:
      "I lead teams, support executives and communicate clearly in writing and on stage. I have been writing professionally since 2020.",
    categories: [
      {
        title: "Leadership",
        skills: [
          "Team leadership",
          "Executive support",
          "Decision making",
          "Mentoring",
          "Student leadership (Secretary General)",
        ],
      },
      {
        title: "Communication",
        skills: [
          "Professional writing (since 2020)",
          "Public speaking",
          "Documentation",
          "Presentations",
          "Cross-cultural collaboration (Nigeria, UAE & China)",
        ],
      },
    ],
    evidence: [
      { label: "My journey", href: "/journey" },
      { label: "About me", href: "/about" },
    ],
  },
];

/** Headline skills for the home "Toolkit" strip (two rows). */
export const toolkitRows: string[][] = [
  [
    "React 19",
    "Next.js",
    "TypeScript",
    "Tailwind CSS",
    "Node.js",
    "NestJS",
    "PostgreSQL",
    "Python",
    "C",
    "Linux",
    "Shell / Bash",
    "Docker",
    "Git & GitHub",
    "Vercel",
  ],
  [
    "Product strategy",
    "Roadmapping",
    "Agile / Scrum",
    "Business development",
    "Market research",
    "EPC procurement",
    "Supplier management",
    "PyTorch",
    "LLM APIs",
    "Ethical hacking",
    "Framer Motion",
    "Public speaking",
    "Writing",
  ],
];
