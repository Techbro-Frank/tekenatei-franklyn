/** The Office runs on Nigerian time unless OFFICE_TZ says otherwise. */
export const OFFICE_TZ = process.env.OFFICE_TZ ?? 'Africa/Lagos';

export const REPEATS = ['none', 'daily', 'weekdays', 'weekly', 'monthly'] as const;
export type Repeat = (typeof REPEATS)[number];

/** Minutes the time zone is ahead of UTC at a moment (e.g. 60 for Lagos). */
function offsetMinutes(at: Date, tz: string) {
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
