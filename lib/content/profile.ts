import type { SocialLink } from "./types";

export const profile = {
  name: "Tekenatei Franklyn",
  firstName: "Tekenatei",
  brand: "The Digital Leader",

  /** Rotating titles used by the typed headline in the hero. */
  titles: [
    "Digital Leader",
    "Lead Product Manager",
    { text: "Full Stack Software Engineer", fit: true },
    "The AI Guy",
    "Business Developer",
    "Operations Leader",
    // Long phrase: shrinks just enough to stay on one line (see TypedText `fit`).
    { text: "Cybersecurity & Ethical Hacker (for fun)", fit: true },
  ],

  tagline: "Building products, businesses and people for the digital age.",

  mission:
    "I lead products, operations and growth across hospitality technology, oil & gas and industrial procurement, from upstream supply to downstream distribution, turning complex business problems into systems that work.",

  /** Short intro used on the home page. */
  intro: [
    "I am a technical product leader, full stack software engineer and business developer working across three companies in Nigeria and the UAE, with partners and suppliers in China.",
    "I lead product at Anli, a hospitality management platform I helped build from the ground up. I manage procurement and operations at AVAC Horizons in Dubai, and I run IT and business development at CAADES Group, an oil & gas group in Lagos.",
    "My work sits where technology, business and people meet. I am building toward a life of enterprise, influence and service.",
  ],

  location: {
    base: "Lagos, Nigeria",
    origin: "Azuzuama, Southern Ijaw, Bayelsa State",
    worksAcross: ["Nigeria", "United Arab Emirates", "China"],
  },

  contact: {
    email: "tekenafranklyn@gmail.com",
    phone: "+234 812 802 2713",
    phoneHref: "tel:+2348128022713",
    whatsapp: "https://wa.me/2348128022713",
  },

  availability: {
    open: true,
    note: "Open to business opportunities, collaborations, consulting and select one-time projects.",
  },

  resume: "/resume.pdf",

  education: [
    {
      institution: "Niger Delta University",
      qualification: "B.Sc. Geography and Environmental Management",
      period: "2019 – 2024",
      honours: "Best Graduating Student, CGPA 4.25 / 5.00",
      activities: ["Secretary General, Faculty Students' Union Government"],
    },
  ],

  certificationsNote:
    "Professional certifications across software engineering, product and project management, IT support, digital marketing and entrepreneurship, with more in progress.",

  /** Add new certifications here as they're earned (most relevant first). */
  certifications: [
    { title: "Software Engineering Programme", issuer: "ALX Africa × Holberton School", year: "2023", area: "Engineering" },
    { title: "Project Management Professional Certificate", issuer: "Google", year: undefined, area: "Management" },
    { title: "Product Management Course", issuer: "Cholatrek Institute", year: undefined, area: "Product" },
    { title: "Technical Support for IT Specialists", issuer: "Piston & Fusion Business Academy", year: undefined, area: "IT" },
    { title: "Digital Marketing & E-commerce Professional Certificate", issuer: "Google", year: undefined, area: "Marketing" },
    { title: "Entrepreneurship Learning Pathway", issuer: "LinkedIn Learning", year: undefined, area: "Business" },
    { title: "Virtual Assistant Programme", issuer: "ALX Africa", year: undefined, area: "Operations" },
  ],

  /** Long-term aspirations, stated plainly on the site. */
  aspirations: [
    {
      title: "Founder & Group CEO",
      text: "Build The Franklyn Group, a group of companies spanning technology, consulting and consumer brands.",
    },
    {
      title: "Governor of Bayelsa State",
      text: "I aspire to serve as Governor of Bayelsa State, bringing the discipline of building products and businesses to public service and to the place I come from.",
    },
    {
      title: "A foundation for young people",
      text: "Establish a foundation that builds capacity in young people through purpose, career development and leadership.",
    },
    {
      title: "Thought leader & speaker",
      text: "Write, teach and speak on leadership, technology and building in Africa.",
    },
  ],

  socials: [
    {
      label: "LinkedIn",
      handle: "tekenateifranklyn",
      href: "https://www.linkedin.com/in/tekenateifranklyn/",
    },
    {
      label: "Instagram",
      handle: "@thedigitalleader1",
      href: "https://www.instagram.com/thedigitalleader1",
    },
    {
      label: "Facebook",
      handle: "tekenateifranklyn",
      href: "https://www.facebook.com/tekenateifranklyn/",
    },
  ] satisfies SocialLink[],

  images: {
    hero: {
      src: "/images/portrait/hero.webp",
      width: 1122,
      height: 1402,
      alt: "Tekenatei Franklyn in a dark suit and blue tie, seated in a blue velvet armchair",
    },
    portrait: {
      src: "/images/portrait/about.webp",
      width: 1254,
      height: 1254,
      alt: "Portrait of Tekenatei Franklyn in a dark suit, hands clasped",
    },
  },
} as const;

/** Headline numbers. Keep honest; update as they change. */
export const stats = [
  { value: "6+", label: "Years building and writing professionally" },
  { value: "6", label: "Companies worked with, 3 of them right now" },
  { value: "100+", label: "Writing projects delivered" },
  { value: "3", label: "Countries: Nigeria, the UAE and China" },
] as const;
