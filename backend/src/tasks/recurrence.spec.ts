import { nextOccurrence } from './recurrence.js';

// 09:00 in Lagos is 08:00 UTC.
const at = (iso: string) => new Date(iso);

describe('nextOccurrence', () => {
  it('keeps the local time of day', () => {
    expect(nextOccurrence(at('2026-12-14T08:00:00Z'), 'daily')?.toISOString()).toBe('2026-12-15T08:00:00.000Z');
    expect(nextOccurrence(at('2026-12-14T08:00:00Z'), 'weekly')?.toISOString()).toBe('2026-12-21T08:00:00.000Z');
  });

  it('skips weekends for weekdays, using the local day', () => {
    // Friday 18 Dec 2026, 23:30 in Lagos (22:30 UTC) → Monday 21st, 23:30 Lagos.
    expect(nextOccurrence(at('2026-12-18T22:30:00Z'), 'weekdays')?.toISOString()).toBe('2026-12-21T22:30:00.000Z');
    // Sunday 00:30 Lagos is still Saturday in UTC; the next weekday is Monday.
    expect(nextOccurrence(at('2026-12-19T23:30:00Z'), 'weekdays')?.toISOString()).toBe('2026-12-20T23:30:00.000Z');
  });

  it('handles month ends', () => {
    expect(nextOccurrence(at('2027-01-31T08:00:00Z'), 'monthly')?.toISOString()).toBe('2027-02-28T08:00:00.000Z');
    expect(nextOccurrence(at('2026-12-21T08:00:00Z'), 'monthly')?.toISOString()).toBe('2027-01-21T08:00:00.000Z');
  });

  it('returns null for one-off items', () => {
    expect(nextOccurrence(new Date(), 'none')).toBeNull();
  });
});
