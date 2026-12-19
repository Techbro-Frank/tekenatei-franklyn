export type Fit = "very_high" | "high" | "medium" | "low";
export type DateStatus = "confirmed" | "expected" | "tbc" | "rolling";
export type OppStatus = "not_started" | "interested" | "preparing" | "applied" | "registered" | "attended" | "won" | "unsuccessful" | "skipped";

export interface Opportunity {
  id: string;
  code: string | null;
  category: string;
  name: string;
  type: string | null;
  organiser: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  deadline: string | null;
  dateStatus: DateStatus;
  description: string | null;
  benefit: string | null;
  cost: string | null;
  eligibility: string | null;
  students: string | null;
  graduates: string | null;
  region: string | null;
  fit: Fit;
  fitNote: string | null;
  projectIdeas: string | null;
  nextAction: string | null;
  link: string | null;
  status: OppStatus;
  notes: string | null;
}

/**
 * Categories fold into eight groups, each with a fixed chart colour (the
 * validated palette in lib/expenses), always shown with its name.
 */
export const groups = [
  { id: "tech", label: "Tech & fintech", color: "blue", match: /tech|fintech|digital media/ },
  { id: "energy", label: "Oil, gas & energy", color: "orange", match: /oil|gas|energy/ },
  { id: "scholarship", label: "Scholarships", color: "aqua", match: /scholarship/ },
  { id: "grant", label: "Grants & pitches", color: "yellow", match: /grant|pitch|prize/ },
  { id: "leadership", label: "Leadership & fellowships", color: "magenta", match: /fellowship|leadership|economy/ },
  { id: "property", label: "Real estate & hospitality", color: "green", match: /real estate|hospitality|property/ },
  { id: "hackathon", label: "Hackathons", color: "violet", match: /hackathon/ },
  { id: "strategic", label: "Legal, medical & security", color: "red", match: /legal|medical|defence|defense|security|health/ },
] as const;
export type GroupId = (typeof groups)[number]["id"] | "other";
export const groupOf = (category: string) => {
  const c = category.toLowerCase();
  return groups.find((g) => g.match.test(c)) ?? { id: "other" as const, label: "Other", color: "gray" };
};

export const fits: { id: Fit; label: string }[] = [
  { id: "very_high", label: "Very high" },
  { id: "high", label: "High" },
  { id: "medium", label: "Medium" },
  { id: "low", label: "Low" },
];
export const fitLabel = (f: Fit) => fits.find((x) => x.id === f)?.label ?? f;

export const statuses: { id: OppStatus; label: string; done?: boolean }[] = [
  { id: "not_started", label: "Not started" },
  { id: "interested", label: "Interested" },
  { id: "preparing", label: "Preparing" },
  { id: "applied", label: "Applied" },
  { id: "registered", label: "Registered / ticket bought" },
  { id: "attended", label: "Attended", done: true },
  { id: "won", label: "Won / accepted", done: true },
  { id: "unsuccessful", label: "Not successful", done: true },
  { id: "skipped", label: "Skipped (my choice)", done: true },
];
export const statusLabel = (s: OppStatus) => statuses.find((x) => x.id === s)?.label ?? s;
export const isClosed = (o: Opportunity) => !!statuses.find((x) => x.id === o.status)?.done;

export const dateStatusLabel: Record<DateStatus, string> = { confirmed: "Confirmed", expected: "Expected (last year's dates)", tbc: "To be confirmed", rolling: "Rolling" };

// ── Dates (YYYY-MM-DD strings, local calendar)

const pad = (n: number) => String(n).padStart(2, "0");
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => keyOf(new Date());
export const fromKey = (k: string) => new Date(`${k}T12:00:00`);
export const addDays = (k: string, n: number) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return keyOf(d);
};
export const daysUntil = (k: string) => Math.round((fromKey(k).getTime() - fromKey(todayKey()).getTime()) / 86_400_000);
export const fmtDay = (k: string, withYear = false) =>
  fromKey(k).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
export const fmtRange = (a: string | null, b: string | null) => {
  if (!a) return null;
  if (!b || b === a) return fmtDay(a, true);
  return a.slice(0, 7) === b.slice(0, 7) ? `${fromKey(a).getDate()}–${fmtDay(b, true)}` : `${fmtDay(a)} – ${fmtDay(b, true)}`;
};
export const countdown = (k: string) => {
  const n = daysUntil(k);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
};

/** The next date that matters: an upcoming deadline, else the start, else the deadline. */
export const keyDate = (o: Opportunity, today = todayKey()) =>
  o.deadline && o.deadline >= today ? o.deadline : (o.startDate ?? o.deadline ?? null);

/** True if the event runs on that day. */
export const runsOn = (o: Opportunity, day: string) => !!o.startDate && o.startDate <= day && (o.endDate ?? o.startDate) >= day;

/** Yes / No / Check answers, read loosely. */
export const yes = (v: string | null) => !!v && /^yes/i.test(v.trim());

// ── Importing a research sheet (CSV)

/** Parses CSV text, handling quotes, commas and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** "13 Oct 2026", "1 Sept 2027", "2027-03-01" or "13/10/2026" → "2026-10-13"; anything else → null. */
export function parseDate(v: string): string | null {
  const s = v.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  let m = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?\s+(\d{4})$/.exec(s);
  if (m) {
    const mon = MONTHS.indexOf(m[2]!.slice(0, 3).toLowerCase());
    if (mon >= 0) return `${m[3]}-${pad(mon + 1)}-${pad(Number(m[1]))}`;
  }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${pad(Number(m[2]))}-${pad(Number(m[1]))}`;
  return null;
}

const FIELDS: Record<string, keyof Opportunity> = {
  id: "code",
  code: "code",
  category: "category",
  name: "name",
  type: "type",
  organiser: "organiser",
  organizer: "organiser",
  location: "location",
  startdate: "startDate",
  enddate: "endDate",
  applicationdeadline: "deadline",
  deadline: "deadline",
  datestatus: "dateStatus",
  whatitis: "description",
  description: "description",
  prizefundingbenefit: "benefit",
  benefit: "benefit",
  costtoattend: "cost",
  cost: "cost",
  eligibilitykeyrules: "eligibility",
  eligibility: "eligibility",
  studentscanapply: "students",
  graduatesnysccanapply: "graduates",
  nigerianigerdeltaspecific: "region",
  fitforme: "fit",
  fit: "fit",
  whyitfitswatchouts: "fitNote",
  projectideastobring: "projectIdeas",
  nextaction: "nextAction",
  officiallink: "link",
  link: "link",
  mystatus: "status",
  status: "status",
};

/** Turns a research sheet into rows for POST /opportunities/import. */
export function rowsFromCsv(text: string) {
  const [header, ...body] = parseCsv(text);
  if (!header) return { rows: [], unknown: [] as string[] };
  const keys = header.map((h) => FIELDS[h.toLowerCase().replace(/[^a-z]/g, "")]);
  const unknown = header.filter((_, i) => !keys[i]);
  const rows = body
    .map((cells) => {
      const r: Record<string, string | null> = {};
      keys.forEach((k, i) => {
        if (!k) return;
        const raw = (cells[i] ?? "").trim();
        r[k] = raw && raw !== "—" && raw !== "-" ? raw : null;
      });
      for (const k of ["startDate", "endDate", "deadline"]) r[k] = r[k] ? parseDate(r[k]!) : null;
      const fit = r.fit?.toLowerCase().replace(/\s+/g, "_");
      r.fit = fits.some((f) => f.id === fit) ? fit! : "medium";
      const ds = r.dateStatus?.toLowerCase();
      r.dateStatus = ds && ["confirmed", "expected", "tbc", "rolling"].includes(ds) ? ds : r.startDate || r.deadline ? "expected" : "tbc";
      const st = r.status?.toLowerCase().replace(/[^a-z]+/g, "_").replace(/^_|_$/g, "");
      r.status = statuses.some((s) => s.id === st) ? st! : "not_started";
      if (r.link && !/^https?:\/\//.test(r.link)) r.link = null;
      r.category = r.category ?? "Other";
      return r;
    })
    .filter((r) => r.name);
  return { rows, unknown };
}
