import {
  BookMarked,
  CalendarDays,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  ScrollText,
  Settings,
  ShoppingBag,
  Target,
  Wallet,
  Network,
  Compass,
  type LucideIcon,
} from "lucide-react";

export interface OfficeModule {
  id: string;
  label: string;
  href: string;
  Icon: LucideIcon;
  description: string;
}

export const officeModules: Record<string, OfficeModule> = {
  dashboard: { id: "dashboard", label: "Dashboard", href: "/office", Icon: LayoutDashboard, description: "Your day at a glance." },
  ventures: {
    id: "ventures",
    label: "Ventures",
    href: "/office/ventures",
    Icon: Network,
    description: "Franklyn Group and the companies you are building under it.",
  },
  inbox: { id: "inbox", label: "Inbox", href: "/office/inbox", Icon: Inbox, description: "Messages sent through the website's contact form." },
  tasks: {
    id: "tasks",
    label: "Tasks",
    href: "/office/tasks",
    Icon: ListChecks,
    description: "Plan the work and see it through, for yourself or for the people you support.",
  },
  opportunities: {
    id: "opportunities",
    label: "Opportunities",
    href: "/office/opportunities",
    Icon: Compass,
    description: "Events, scholarships, grants and fellowships, with every deadline on a calendar.",
  },
  calendar: {
    id: "calendar",
    label: "Calendar",
    href: "/office/calendar",
    Icon: CalendarDays,
    description: "Every task and event on one calendar: what's planned, what's due and what's done.",
  },
  goals: {
    id: "goals",
    label: "Goals",
    href: "/office/goals",
    Icon: Target,
    description: "Set the year's goals and priorities, and watch them move.",
  },
  spaces: {
    id: "spaces",
    label: "Spaces",
    href: "/office/spaces",
    Icon: FolderKanban,
    description: "One home for each area of your life and ambition, with folders inside.",
  },
  library: {
    id: "library",
    label: "Library",
    href: "/office/library",
    Icon: BookMarked,
    description: "Articles, videos, courses, books and documents, with a preview for every link.",
  },
  notes: {
    id: "notes",
    label: "Notes",
    href: "/office/notes",
    Icon: NotebookPen,
    description: "Your private notebook: documents for every space, and a quick notepad.",
  },
  log: {
    id: "log",
    label: "Daily log",
    href: "/office/log",
    Icon: ScrollText,
    description: "A record of every day: what was done, learned and decided.",
  },
  expenses: {
    id: "expenses",
    label: "Expenses",
    href: "/office/expenses",
    Icon: Wallet,
    description: "Every naira you spend, by month and year, with an analysis of where it goes.",
  },
  shopping: {
    id: "shopping",
    label: "Shopping list",
    href: "/office/shopping",
    Icon: ShoppingBag,
    description: "Things you want to buy, ticked off one at a time.",
  },
  settings: { id: "settings", label: "Settings", href: "/office/settings", Icon: Settings, description: "Your account and password." },
};

export const officeNav: { title: string; items: OfficeModule[] }[] = [
  { title: "Overview", items: [officeModules.dashboard, officeModules.ventures, officeModules.inbox] },
  { title: "Plan", items: [officeModules.tasks, officeModules.calendar, officeModules.opportunities, officeModules.goals] },
  { title: "Knowledge", items: [officeModules.spaces, officeModules.library, officeModules.notes] },
  { title: "Track", items: [officeModules.log] },
  { title: "Personal", items: [officeModules.expenses, officeModules.shopping] },
];

/** The module for a pathname (for the top bar title). */
export const moduleForPath = (path: string) =>
  (path.startsWith("/office/connect") ? officeModules.settings : undefined) ??
  Object.values(officeModules).find((m) => (m.href === "/office" ? path === "/office" : path.startsWith(m.href))) ??
  officeModules.dashboard;
