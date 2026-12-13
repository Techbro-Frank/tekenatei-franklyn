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
  Target,
  type LucideIcon,
} from "lucide-react";

export interface OfficeModule {
  id: string;
  label: string;
  href: string;
  Icon: LucideIcon;
  /** Build phase in docs/OFFICE_PLAN.md; undefined = live now. */
  phase?: number;
  description: string;
  features?: string[];
}

export const officeModules: Record<string, OfficeModule> = {
  dashboard: { id: "dashboard", label: "Dashboard", href: "/office", Icon: LayoutDashboard, description: "Your day at a glance." },
  inbox: { id: "inbox", label: "Inbox", href: "/office/inbox", Icon: Inbox, description: "Messages sent through the website's contact form." },
  tasks: {
    id: "tasks",
    label: "Tasks",
    href: "/office/tasks",
    Icon: ListChecks,
    phase: 6,
    description: "Plan the work and see it through, for yourself or for the people you support.",
    features: [
      "Create tasks with a time, duration, priority and what they're about",
      "Assign them to yourself or to someone you support, like the Chairman",
      "Track status: to do, in progress, done",
      "Recurring tasks and reminders while the site is open",
    ],
  },
  calendar: {
    id: "calendar",
    label: "Calendar",
    href: "/office/calendar",
    Icon: CalendarDays,
    phase: 6,
    description: "Every task and event on one calendar: what's planned, what's due and what's done.",
    features: ["Month, week, day and agenda views", "Click any day to add a task or event", "Drag to reschedule", "Colour by person and by space"],
  },
  goals: {
    id: "goals",
    label: "Goals",
    href: "/office/goals",
    Icon: Target,
    phase: 7,
    description: "Set the year's goals and priorities, and watch them move.",
    features: ["A board for each year, starting with 2027", "Milestones linked to tasks", "Progress that fills itself as work gets done"],
  },
  spaces: {
    id: "spaces",
    label: "Spaces",
    href: "/office/spaces",
    Icon: FolderKanban,
    phase: 3,
    description: "One home for each area of your life and ambition, with folders inside.",
    features: [
      "Spaces like Franklyn Group, Governor of Bayelsa State, Military Technology, AI Engineering",
      "Folders inside folders to structure each space",
      "Resources, notes and tasks for a space, all in one view",
    ],
  },
  library: {
    id: "library",
    label: "Library",
    href: "/office/library",
    Icon: BookMarked,
    phase: 4,
    description: "Articles, videos, courses, books and documents you're gathering, with a preview for every link.",
    features: [
      "Paste a link and get a preview card automatically",
      "YouTube videos play inside the card",
      "Upload PDFs and documents",
      "Track courses and books: want to read, reading, finished",
    ],
  },
  notes: {
    id: "notes",
    label: "Notes",
    href: "/office/notes",
    Icon: NotebookPen,
    phase: 5,
    description: "Your private notebook: documents for every space, and a quick notepad.",
    features: ["A clean editor with headings, checklists and code", "Autosave as you type", "Documents in any space or folder", "Quick scratch notes"],
  },
  log: {
    id: "log",
    label: "Daily log",
    href: "/office/log",
    Icon: ScrollText,
    phase: 7,
    description: "A record of every day: what was done, learned and decided.",
    features: ["Automatic entries as tasks are completed", "Manual entries and a short daily reflection", "Streaks and history"],
  },
  settings: { id: "settings", label: "Settings", href: "/office/settings", Icon: Settings, description: "Your account and password." },
};

export const officeNav: { title: string; items: OfficeModule[] }[] = [
  { title: "Overview", items: [officeModules.dashboard, officeModules.inbox] },
  { title: "Plan", items: [officeModules.tasks, officeModules.calendar, officeModules.goals] },
  { title: "Knowledge", items: [officeModules.spaces, officeModules.library, officeModules.notes] },
  { title: "Track", items: [officeModules.log] },
];

/** The module for a pathname (for the top bar title). */
export const moduleForPath = (path: string) =>
  Object.values(officeModules).find((m) => (m.href === "/office" ? path === "/office" : path.startsWith(m.href))) ??
  officeModules.dashboard;
