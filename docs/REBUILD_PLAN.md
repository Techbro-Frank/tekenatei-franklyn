# Portfolio Rebuild — Implementation Plan

Project: personal brand site for **Tekenatei Franklyn — "The Digital Leader"**
Location: `~/Developer/tekenatei-franklyn` (moved out of iCloud `~/Documents`)
Stack kept: Next.js 16 · React 19 · Tailwind v4 · Framer Motion · next-themes

Work is done one phase at a time. After each phase: build passes, every page is
checked at phone / tablet / desktop widths in all themes, then we commit.

---

## 1. Brand direction

**Positioning:** Digital leader, product executive and builder. Corporate,
calm, authoritative, warm. The site shows who he is today (leading products and
operations across three companies) and who he is becoming (founder, CEO,
public leader).

**Tagline (draft):** *Building products, businesses and people for the digital age.*

**What changes**
- Remove: hacker/cyber visuals, neon glows, terminal/mono "SECURE ACCESS" styling,
  custom cursor, script font, `hero-bg.png` background, the blog.
- Cybersecurity stays, but only as one **interest** among several.
- Tighter spacing everywhere (About and Journey were too airy): consistent section
  rhythm of ~72–96px on desktop and 48–64px on mobile, and narrower text columns.

**Typography**
- Display / headings: **Fraunces** (refined serif, executive feel)
- Body / UI: **Inter**
- Numbers and labels: Inter with tabular figures (no monospace "code" look)

**Photography**
- Hero: `about_2.png` (seated, full body, blue chair) conveys authority.
- About: `about_1.png` (close portrait).
- Work: real screenshots (Anli dashboard saved at `public/images/work/anli-dashboard.png`;
  hero captures of AVAC Horizons, Caades Energies and The Corniche Hotel).

## 2. Theme system (5 modes, switcher in the navbar)

The palette comes from the hero photo: navy suit and chair, blue tie, gold watch.

| Mode | Feel | Background | Surface | Text | Accent |
|---|---|---|---|---|---|
| **Executive** (default, dark) | Navy boardroom | `#0A1424` | `#0F1C31` | `#E9EDF3` | Gold `#C9A44C` |
| **Ivory** (light) | Annual-report paper | `#F7F4EE` | `#FFFFFF` | `#14202F` | Deep gold `#A07C2C` |
| **Onyx** (true dark) | Black-tie | `#0A0A0B` | `#141416` | `#ECECEC` | Champagne `#D4B872` |
| **Emerald** (dark) | Old-money, Nigerian green nod | `#0B1A16` | `#10241E` | `#E8EFEA` | Gold `#C9A44C` |
| **Royal** (light) | Statesman | `#F4F5F9` | `#FFFFFF` | `#141A33` | Royal blue `#1F3A8A` |

- All tokens are CSS variables keyed off `data-theme`, managed with next-themes and saved per visitor.
- Every mode is checked for WCAG AA contrast on body text, muted text, buttons and focus rings.
- Respects `prefers-reduced-motion`.

## 3. Information architecture

| Route | Purpose |
|---|---|
| `/` Home | The full first impression (sections below) |
| `/about` | Who he is now: leadership philosophy, roles, skills, interests, values |
| `/journey` | Where he came from and where he's going: emotional, chapter-based story. **No overlap with About.** |
| `/work` | Case studies: Anli, AVAC Horizons, Caades Energies, The Corniche Hotel, HelloSauri (`/portfolios` redirects here) |
| ~~`/experience`~~ | Folded into About as an expandable timeline (decided in Phase 6) |
| `/services` | "Work with me": consulting offers and engagement types |
| `/contact` | Email, phone/WhatsApp, socials, enquiry form (mailto for now; no backend) |
| `/login` | Clean placeholder sign-in screen only (no auth yet) |
| ~~`/blog`~~ | Removed (and removed from nav and sitemap) |

**Content rule:** About = *present and philosophy*. Journey = *past and future story*.
Home = *headline version of everything, linking deeper*.

## 4. Home page sections

1. **Hero**: portrait (`about_2`) set against a quiet navy-to-gold gradient field. Name, an
   animated typed title rotating through *Digital Leader / Lead Product Manager /
   Software Engineer / Business Developer*, a one-line mission, and CTAs (*Work with me*, *View my work*).
2. **Currently leading** (credibility strip): Anli (Lead Product Manager) · AVAC Horizons (Procurement &
   Operations Manager, Dubai) · CAADES Group (IT Administrator & BD Analyst, Lagos).
3. **Who I am**: a short intro and a link to About.
4. **What I do**: four pillars: Product Leadership · Technology & Engineering ·
   Business Development & Strategy · Operations & Procurement.
5. **Selected work**: three or four featured case-study cards with real screenshots.
6. **By the numbers**: years building, products shipped, 100+ writing projects, countries/markets.
7. **Explorations & interests**: AI engineering (grounded, building) · Cybersecurity & ethical
   hacking · Military technology · Foundation & youth capacity building · Politics & public
   service (aspiring Governor of Bayelsa State, stated plainly) · Speed-cubing.
8. **Vision**: *The Franklyn Group* founder ambition (careful, forward-looking wording).
9. **Work with me CTA**: business development, personal development, IT solutions advisory,
   one-time projects, open to collaborations and opportunities.
10. **Footer**: contact details, socials (LinkedIn, Instagram @thedigitalleader1, Facebook), nav.

## 5. Phases

| # | Phase | Output |
|---|---|---|
| **1** ✅ | **Foundations**: content data file for all roles, dates, projects, links and interests; gather company details from the AVAC, Caades, Anli and Corniche sites; capture site screenshots; optimise photos (WebP, sizes) | `lib/content/*.ts`, `public/images/*` |
| **2** ✅ | **Design system**: fonts, 5-theme tokens, theme switcher, buttons, cards, section headings, motion presets; remove cursor, script font and neon styles | `globals.css`, `components/ui/*` |
| **3** ✅ | **Layout shell**: new navbar (desktop + mobile sheet, theme switcher), footer; remove blog; redirects | `components/layout/*` |
| **4** ✅ | **Hero**: new hero with photo, typing effect and CTAs, fully responsive | `components/home/hero.tsx` |
| **5** ✅ | **Rest of Home**: sections 2–10 above | `components/home/*` |
| **6** ✅ | **About**: rewritten and compact, uses `about_1`, includes experience summary and skills | `/about` |
| **7** ✅ | **Journey**: rewritten and compact, kept emotional, no overlap with About | `/journey` |
| **8** ✅ | **Work**: case-study grid and detail views for each project | `/work` |
| **9** ✅ | **Services + Contact + Login placeholder** (Experience now lives on About as an expandable timeline) | routes above |
| **10** ✅ | **Polish & QA**: SEO/OG image, metadata, sitemap, accessibility, Lighthouse, all themes × all breakpoints, final cleanup of unused files | — |

## 6. Content facts (source of truth, from LinkedIn and the brief)

- **Anli**: Lead Product Manager (technical PM), Nov 2024 – present, remote (Lagos).
  Hospitality management SaaS/PMS: front office, reservations, housekeeping, stock, bar,
  account, restaurant, kitchen, back of house, people, banquet, membership.
  Built the product from scratch.
- **AVAC Horizons** (Dubai, UAE): Procurement & Operations Manager, Jul 2026 – present.
  Built the company website first, then joined. Company details come from avachorizons.com.
- **CAADES Group / Caades Energies** (Lagos): IT Administrator & Business Development
  Analyst, Feb 2026 – present, hybrid. Energy, construction, hospitality, real estate, trading.
  Also built the website (caadesenergies.com).
- **The Corniche Hotel**: web app built by Tekenatei (thecornichehotel.com).
- **HelloSauri (Qiit Technology)**: Product Manager, Jun 2023 – Nov 2024.
- **Freelance Writer / Content Strategist**: Mar 2020 – present, 100+ projects.
- **ALX Africa**: Virtual Assistant (internship), Jul 2022 – Feb 2023.
- Contact: tekenafranklyn@gmail.com · +234 812 802 2713
- Socials: linkedin.com/in/tekenateifranklyn · instagram.com/thedigitalleader1 ·
  facebook.com/tekenateifranklyn

## 7. Out of scope for now (to revisit)

- **2027 blueprint** (six-month build period, reading list, content plan, Franklyn Group,
  TK Shoes, Tekena IT Consulting, MBA prep, billionaire business-models ebook). This is a
  separate document after the site is done.
- **Reminder:** build the Lagos Island hotel/bar/lounge visit tracking template after the blueprint.
- Admin dashboard and auth behind `/login`.
- Blog / writing section (may return later, linked to Medium).
