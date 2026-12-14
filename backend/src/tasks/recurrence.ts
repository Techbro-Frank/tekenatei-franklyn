/** The Office runs on Nigerian time unless OFFICE_TZ says otherwise. */
export const OFFICE_TZ = process.env.OFFICE_TZ ?? 'Africa/Lagos';

export const REPEATS = ['none', 'daily', 'weekdays', 'weekly', 'monthly'] as const;
export type Repeat = (typeof REPEATS)[number];

/** Minutes the time zone is ahead of UTC at a moment (e.g. 60 for Lagos). */
export function offsetMinutes(at: Date, tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(at)
      .map((p) => [p.type, Number(p.value)]),
  ) as Record<string, number>;
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

/**
 * The next date for a repeating item, keeping the same local time of day.
 * Works in "local wall-clock" by shifting into the time zone, stepping, and
 * shifting back.
 */
export function nextOccurrence(start: Date, repeat: Repeat, tz = OFFICE_TZ): Date | null {
  if (repeat === 'none') return null;
  const local = new Date(start.getTime() + offsetMinutes(start, tz) * 60000); // UTC fields = local wall clock
  const step = new Date(local);
  if (repeat === 'daily') step.setUTCDate(step.getUTCDate() + 1);
  else if (repeat === 'weekly') step.setUTCDate(step.getUTCDate() + 7);
  else if (repeat === 'weekdays') {
    do step.setUTCDate(step.getUTCDate() + 1);
    while (step.getUTCDay() === 0 || step.getUTCDay() === 6);
  } else if (repeat === 'monthly') {
    const day = local.getUTCDate();
    step.setUTCDate(1);
    step.setUTCMonth(step.getUTCMonth() + 1);
    const lastDay = new Date(Date.UTC(step.getUTCFullYear(), step.getUTCMonth() + 1, 0)).getUTCDate();
    step.setUTCDate(Math.min(day, lastDay)); // the 31st becomes the 30th/28th in shorter months
  }
  // Back to a real instant (use the offset at the new date, in case it differs).
  const guess = new Date(step.getTime() - offsetMinutes(start, tz) * 60000);
  return new Date(step.getTime() - offsetMinutes(guess, tz) * 60000);
}

/** The moment local midnight starts on a day (YYYY-MM-DD) in the time zone. */
export function startOfLocalDay(day: string, tz = OFFICE_TZ): Date {
  const guess = new Date(`${day}T00:00:00Z`);
  return new Date(guess.getTime() - offsetMinutes(guess, tz) * 60000);
}

/** Every date a task falls on between from and to (repeating tasks give several). */
export function occurrencesBetween<T extends { startAt: Date | null; endAt: Date | null; repeat: string; repeatUntil: Date | null }>(
  items: T[],
  from: Date,
  to: Date,
): { item: T; start: Date }[] {
  const out: { item: T; start: Date }[] = [];
  for (const item of items) {
    if (!item.startAt) continue;
    const length = item.endAt ? item.endAt.getTime() - item.startAt.getTime() : 0;
    let start: Date | null = item.startAt;
    for (let i = 0; start && i < 400 && start < to; i++) {
      if (item.repeatUntil && start > item.repeatUntil) break;
      if (start.getTime() + length >= from.getTime()) out.push({ item, start });
      start = nextOccurrence(start, item.repeat as Repeat);
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}
