import { dateInput } from "./tasks";

export type ActivityType = "task" | "note" | "note-edited" | "resource" | "resource-done" | "bought" | "milestone" | "goal";

export interface Activity {
  type: ActivityType;
  title: string;
  at: string;
  id?: string | null;
}

export interface LogDay {
  day: string;
  reflection: string;
  mood: number | null;
  entries: { id: string; day: string; text: string; createdAt: string }[];
  activity: Activity[];
}

export interface LogSummary {
  today: string;
  streak: { current: number; best: number };
  heat: Record<string, number>;
}

/** Local date key (YYYY-MM-DD). */
export const dayKey = (d: Date) => dateInput(d);
export const keyToDate = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};
