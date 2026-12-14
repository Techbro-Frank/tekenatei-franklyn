import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, gte, inArray, isNotNull, lt, or } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { DB, type Database } from '../db/database.module.js';
import { days, goals, logEntries, milestones, notes, resources, shoppingItems, taskCompletions } from '../db/schema.js';
import { OFFICE_TZ } from '../tasks/recurrence.js';

export interface Activity {
  type: 'task' | 'note' | 'note-edited' | 'resource' | 'resource-done' | 'bought' | 'milestone' | 'goal';
  title: string;
  at: Date;
  id?: string | null;
}

const DAY = 86400000;
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: OFFICE_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
/** The local date (YYYY-MM-DD) of a moment. */
export const dayKey = (d: Date) => fmt.format(d);
const addDays = (key: string, n: number) => new Date(Date.parse(`${key}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

export const isDayKey = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

@Injectable()
export class LogService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Everything that happened between two moments, as dated activity. */
  private async activity(from: Date, to: Date): Promise<Activity[]> {
    const inRange = (col: AnyPgColumn) => and(gte(col, from), lt(col, to));
    const [done, ns, rs, bought, ms, gs] = await Promise.all([
      this.db.select().from(taskCompletions).where(inRange(taskCompletions.completedAt)),
      this.db
        .select({ id: notes.id, title: notes.title, createdAt: notes.createdAt, updatedAt: notes.updatedAt })
        .from(notes)
        .where(and(eq(notes.kind, 'doc'), or(inRange(notes.createdAt), inRange(notes.updatedAt)))),
      this.db
        .select({ id: resources.id, title: resources.title, kind: resources.kind, createdAt: resources.createdAt, finishedAt: resources.finishedAt })
        .from(resources)
        .where(or(inRange(resources.createdAt), inRange(resources.finishedAt))),
      this.db.select({ id: shoppingItems.id, name: shoppingItems.name, boughtAt: shoppingItems.boughtAt }).from(shoppingItems).where(inRange(shoppingItems.boughtAt)),
      this.db
        .select({ id: milestones.id, title: milestones.title, goal: goals.title, doneAt: milestones.doneAt })
        .from(milestones)
        .innerJoin(goals, eq(goals.id, milestones.goalId))
        .where(and(isNotNull(milestones.doneAt), inRange(milestones.doneAt))),
      this.db.select({ id: goals.id, title: goals.title, achievedAt: goals.achievedAt }).from(goals).where(inRange(goals.achievedAt)),
    ]);
    const out: Activity[] = [];
    const within = (d: Date | null): d is Date => !!d && d >= from && d < to;
    for (const c of done) out.push({ type: 'task', title: c.title, at: c.completedAt, id: c.taskId });
    for (const n of ns) {
      const title = n.title.trim() || 'Untitled';
      if (within(n.createdAt)) out.push({ type: 'note', title, at: n.createdAt, id: n.id });
      if (within(n.updatedAt) && dayKey(n.updatedAt) !== dayKey(n.createdAt)) out.push({ type: 'note-edited', title, at: n.updatedAt, id: n.id });
    }
    for (const r of rs) {
      if (within(r.createdAt)) out.push({ type: 'resource', title: r.title, at: r.createdAt, id: r.id });
      if (within(r.finishedAt)) out.push({ type: 'resource-done', title: r.title, at: r.finishedAt, id: r.id });
    }
    for (const b of bought) if (b.boughtAt) out.push({ type: 'bought', title: b.name, at: b.boughtAt, id: b.id });
    for (const m of ms) if (m.doneAt) out.push({ type: 'milestone', title: `${m.title} · ${m.goal}`, at: m.doneAt, id: m.id });
    for (const g of gs) if (g.achievedAt) out.push({ type: 'goal', title: g.title, at: g.achievedAt, id: g.id });
    return out.sort((a, b) => a.at.getTime() - b.at.getTime());
  }

  /** Each day from `to` back to `from` (inclusive): activity, entries, reflection. */
  async range(fromKey: string, toKey: string) {
    if (!isDayKey(fromKey) || !isDayKey(toKey) || fromKey > toKey) throw new BadRequestException('Give a valid date range.');
    if (Date.parse(toKey) - Date.parse(fromKey) > 92 * DAY) throw new BadRequestException('That range is too long (93 days at most).');
    const keys: string[] = [];
    for (let k = toKey; k >= fromKey; k = addDays(k, -1)) keys.push(k);

    // Fetch a little wider in UTC, then sort by local date.
    const from = new Date(Date.parse(`${fromKey}T00:00:00Z`) - DAY);
    const to = new Date(Date.parse(`${toKey}T00:00:00Z`) + 2 * DAY);
    const [acts, dayRows, entries] = await Promise.all([
      this.activity(from, to),
      this.db.select().from(days).where(inArray(days.day, keys)),
      this.db.select().from(logEntries).where(inArray(logEntries.day, keys)).orderBy(logEntries.createdAt),
    ]);
    return keys.map((day) => {
      const d = dayRows.find((r) => r.day === day);
      return {
        day,
        reflection: d?.reflection ?? '',
        mood: d?.mood ?? null,
        entries: entries.filter((e) => e.day === day),
        activity: acts.filter((a) => dayKey(a.at) === day),
      };
    });
  }

  /** Activity per day for the last year, and the current and best streaks. */
  async summary() {
    const today = dayKey(new Date());
    const from = new Date(Date.parse(`${addDays(today, -370)}T00:00:00Z`));
    const [acts, dayRows, entries] = await Promise.all([
      this.activity(from, new Date(Date.now() + DAY)),
      this.db.select({ day: days.day, reflection: days.reflection, mood: days.mood }).from(days).where(gte(days.day, addDays(today, -370))),
      this.db.select({ day: logEntries.day }).from(logEntries).where(gte(logEntries.day, addDays(today, -370))),
    ]);
    const heat: Record<string, number> = {};
    const bump = (k: string) => (heat[k] = (heat[k] ?? 0) + 1);
    for (const a of acts) bump(dayKey(a.at));
    for (const e of entries) bump(e.day);
    for (const d of dayRows) if (d.reflection.trim() || d.mood) bump(d.day);

    // Current streak: ends today, or yesterday if today has nothing yet.
    let current = 0;
    let k = heat[today] ? today : addDays(today, -1);
    while (heat[k]) {
      current++;
      k = addDays(k, -1);
    }
    let best = 0;
    let run = 0;
    for (let i = 365; i >= 0; i--) {
      run = heat[addDays(today, -i)] ? run + 1 : 0;
      best = Math.max(best, run);
    }
    return { today, streak: { current, best: Math.max(best, current) }, heat };
  }

  async saveDay(day: string, reflection?: string, mood?: number | null) {
    if (!isDayKey(day)) throw new BadRequestException('Not a valid date.');
    const [row] = await this.db
      .insert(days)
      .values({ day, reflection: reflection ?? '', mood: mood ?? null })
      .onConflictDoUpdate({ target: days.day, set: { reflection, mood, updatedAt: new Date() } })
      .returning();
    return row;
  }

  async addEntry(day: string, text: string) {
    if (!isDayKey(day)) throw new BadRequestException('Not a valid date.');
    const [e] = await this.db.insert(logEntries).values({ day, text }).returning();
    return e;
  }

  async removeEntry(id: string) {
    const deleted = await this.db.delete(logEntries).where(eq(logEntries.id, id)).returning({ id: logEntries.id });
    if (!deleted.length) throw new NotFoundException('Entry not found.');
  }
}
