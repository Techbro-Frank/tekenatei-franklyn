import type { Project } from "./types";

export const projects: Project[] = [
  {
    slug: "anli",
    name: "Anli",
    tagline: "Hotel management software that runs the whole property.",
    type: "SaaS Product",
    myRole: "Lead Product Manager · built the product from the ground up",
    client: "Anli Solutions",
    url: "https://www.weareanli.com/",
    year: "2024 – Present",
    image: {
      src: "/images/work/anli-dashboard.webp",
      alt: "Anli dashboard showing modules: Front Office, Reservations, Housekeeping, Stock, Bar, Account, Restaurant, Kitchen, Back of House, People, Banquet and Membership",
    },
    gallery: [{ src: "/images/work/anli-site.webp", alt: "Anli marketing website hero" }],
    challenge:
      "African hotels typically run the front desk, restaurant and accounts on separate systems that disagree, so bills are wrong and books don't balance.",
    solution:
      "One platform built around a single guest folio. Every module (front office & PMS, restaurant POS, inventory, accounting, marketing, owner dashboard, channel sync and a guest discovery app) shares the same data, design and login.",
    outcomes: [
      "Live in hotels including The Corniche and Westbury, plus restaurants, clubs and shortlets across Nigeria.",
      "Twelve operational modules: Front Office, Reservations, Housekeeping, Stock, Bar, Accounts, Restaurant, Kitchen, Back of House, People, Banquet and Membership.",
      "Owner dashboard with live occupancy, ADR, RevPAR and revenue across properties.",
    ],
    scope: [
      "Product strategy",
      "Discovery & user research",
      "PRDs / FRDs",
      "Roadmap & sprints",
      "QA & UAT",
      "Client onboarding",
    ],
    featured: true,
  },
  {
    slug: "the-corniche-hotel",
    name: "The Corniche Hotel",
    tagline: "A luxury boutique hotel's digital front door in Lekki, Lagos.",
    type: "Hospitality Web App",
    myRole: "Designer & developer",
    client: "The Corniche Hotel, Lekki Phase 1",
    url: "https://www.thecornichehotel.com/",
    image: {
      src: "/images/work/corniche.webp",
      alt: "The Corniche Hotel website hero: Experience Refined Luxury in Lekki",
    },
    challenge:
      "A boutique hotel inspired by the 1970 Rolls-Royce Corniche needed a web presence that matched its refined guest experience and converted visitors into direct bookings.",
    solution:
      "An editorial, luxury-styled web app with availability search, rooms & suites, The Corniche Bistro, Ikoyi Apartments, a virtual tour, guest reviews and WhatsApp contact.",
    outcomes: [
      "Direct booking flow with check-in/check-out availability search.",
      "Showcases 28 luxury rooms, dining and amenities.",
      "The hotel also runs its operations on Anli.",
    ],
    scope: ["UX & visual design", "Front-end development", "Booking flow", "SEO"],
    stack: ["Next.js", "React 19", "TypeScript", "Tailwind CSS v4", "Framer Motion", "GSAP", "Lenis", "TanStack Query", "React Hook Form", "Zod", "Turso (libSQL)", "Vercel"],
    featured: true,
  },
  {
    slug: "avac-horizons",
    name: "AVAC Horizons",
    tagline: "Integrated procurement for global industries.",
    type: "Corporate Website",
    myRole: "Designer & developer, now Procurement & Operations Manager",
    client: "AVAC Horizons General Trading FZCO, Dubai",
    url: "https://www.avachorizons.com/",
    image: {
      src: "/images/work/avac.webp",
      alt: "AVAC Horizons website hero: Integrated Procurement for Global Industries",
    },
    challenge:
      "A Dubai trading company serving industrial projects across Africa and the Middle East needed a credible digital presence to win OEM partners and project clients.",
    solution:
      "A corporate website presenting services, product categories, quality & compliance, OEM partners, projects and regional presence, built to earn trust from procurement teams.",
    outcomes: [
      "Clear positioning across six industries: oil & gas, energy, construction, mining, marine and manufacturing.",
      "The project led directly to a full-time operations leadership role.",
    ],
    scope: ["Information architecture", "Copy & positioning", "Design", "Development"],
    stack: ["React 19", "TypeScript", "React Router", "Tailwind CSS", "shadcn/ui", "Radix UI", "D3 (d3-geo)", "react-simple-maps", "TopoJSON", "Vite", "GitHub Pages"],
    featured: true,
  },
  {
    slug: "caades-energies",
    name: "Caades Energies",
    tagline: "Powering Nigeria's energy future.",
    type: "Corporate Website",
    myRole: "Designer & developer · IT Administrator",
    client: "Caades Energies Ltd, Lagos",
    url: "https://www.caadesenergies.com/",
    image: {
      src: "/images/work/caades.webp",
      alt: "Caades Energies website hero: Powering Nigeria's Energy Future",
    },
    challenge:
      "An indigenous oil & gas services company needed to present its gas solutions, equipment supply, HSE standards and project record to international and local clients.",
    solution:
      "A full corporate site covering nine service lines, fourteen product categories, leadership, HSE policies, client partners and project portfolio, with integrated contact and WhatsApp.",
    outcomes: [
      "Showcases projects for clients such as SCDJV (Saipem–Daewoo), Nepal Energies and Westfield Energies.",
      "Maintained in-house as part of the Group's IT operations.",
    ],
    scope: ["Design", "Development", "Content structure", "Hosting & domains"],
    stack: ["React 19", "JavaScript (ES6+)", "Tailwind CSS v4", "Framer Motion", "Vite", "React Compiler", "ESLint"],
    featured: true,
  },
  {
    slug: "hellosauri",
    name: "Hello Sauri",
    tagline: "Flights, buses, car rentals and events, booked in one app.",
    type: "Consumer App",
    myRole: "Product Manager",
    client: "Qiit Technology",
    year: "2023 – 2024",
    image: {
      src: "/images/work/hellosauri.webp",
      alt: "Sauri logo, powered by Qiit Technologies",
    },
    imageFit: "contain",
    challenge:
      "Travellers in Nigeria juggle separate platforms to book flights, intercity buses, car rentals and event tickets.",
    solution:
      "A single travel and ticketing app. I defined the vision and roadmap, wrote requirements and led delivery from ideation to launch.",
    outcomes: [
      "Shipped core booking flows across four travel and event categories.",
      "Established the product practice: PRDs, sprint rituals and release QA.",
    ],
    scope: ["Product vision", "Roadmap", "PRDs", "Sprint planning", "QA"],
  },
];

export const featuredProjects = projects.filter((p) => p.featured);

/**
 * Some of the strongest work can't be shown. Rendered beside the case studies
 * on /work and under "Selected work" on the home page.
 */
export const confidentialWork = {
  title: "More work, under NDA",
  text: "Some of my best web projects and contracts were delivered under non-disclosure agreements, so they can't appear here. Happy to discuss the scope, my role and the results in a private conversation.",
  areas: ["Web platforms", "Corporate websites", "Product strategy", "Business consulting"],
  cta: { label: "Ask about private work", href: "/contact?topic=Consulting" },
} as const;
