import { profile } from "@/lib/content/profile";

export const siteConfig = {
  name: profile.name,
  title: `${profile.name} | The Digital Leader`,
  description:
    "Tekenatei Franklyn is a digital leader, Lead Product Manager, full stack software engineer and business developer building products, businesses and people across Nigeria, the UAE and China.",
  /** Canonical site URL (override with NEXT_PUBLIC_SITE_URL, e.g. for a preview domain). */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://tekenateifranklyn.tech",
  creator: profile.name,
} as const;

/** Main navigation. (Services live on the Contact page and the home page's "Work with me" section.) */
export const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Journey", href: "/journey" },
  { label: "Work", href: "/work" },
  { label: "Skills", href: "/skills" },
  { label: "Contact", href: "/contact" },
] as const;

/** The site-wide call to action. */
export const primaryCta = { label: "Work with me", href: "/contact" } as const;
