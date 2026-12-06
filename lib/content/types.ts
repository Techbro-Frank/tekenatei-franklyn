/** Year-month string, e.g. "2024-11". */
export type YearMonth = `${number}-${number}`;

export type SocialPlatform = "LinkedIn" | "Instagram" | "Facebook";

export interface SocialLink {
  label: SocialPlatform;
  handle: string;
  href: string;
}

export interface Company {
  name: string;
  /** Legal or parent name when it differs from the display name. */
  legalName?: string;
  url?: string;
  /** Link text when the URL belongs to a related entity (e.g. a group's operating company). */
  urlLabel?: string;
  location: string;
  /** Short "City, Country" for compact UI. */
  region?: string;
  industry: string;
  summary: string;
}

export interface Role {
  id: string;
  title: string;
  /** Compact title for tight spaces (hero, chips). */
  shortTitle?: string;
  company: Company;
  employment: "Full-time" | "Part-time" | "Freelance" | "Internship" | "Contract";
  workMode: "Remote" | "Hybrid" | "On-site";
  start: YearMonth;
  /** null = current role */
  end: YearMonth | null;
  summary: string;
  responsibilities: string[];
  highlights?: string[];
  skills: string[];
  /** Shown in the "Currently leading" strip on the home page. */
  featured?: boolean;
}

export interface Project {
  slug: string;
  name: string;
  tagline: string;
  /** What kind of work this was. */
  type: "SaaS Product" | "Corporate Website" | "Hospitality Web App" | "Consumer App";
  myRole: string;
  client: string;
  url?: string;
  /** Shown for products only; client websites omit it. */
  year?: string;
  image: { src: string; alt: string };
  /** "contain" for logos on white; screenshots default to "cover". */
  imageFit?: "cover" | "contain";
  /** Optional secondary image (e.g. product UI). */
  gallery?: { src: string; alt: string }[];
  challenge: string;
  solution: string;
  outcomes: string[];
  scope: string[];
  stack?: string[];
  featured?: boolean;
}

export interface Interest {
  id: string;
  title: string;
  stage: "Grounded" | "Exploring" | "Building toward" | "Lifelong";
  description: string;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  forWho: string;
  deliverables: string[];
}

export interface EngagementType {
  title: string;
  duration: string;
  description: string;
}
