import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, ilike, or, type SQL } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { DB, type Database } from '../db/database.module.js';
import { expenses, folders, opportunities, goals, messages, milestones, notes, resources, shoppingItems, spaces, tasks } from '../db/schema.js';

export type ResultType = 'space' | 'folder' | 'note' | 'resource' | 'shopping' | 'task' | 'event' | 'goal' | 'message' | 'expense' | 'opportunity';

export interface SearchResult {
  type: ResultType;
  id: string;
  title: string;
  detail?: string;
  href: string;
}

const PER_TYPE = 6;

/** The part of a long text around the first match, so you can see why it matched. */
export function snippet(text: string | null | undefined, q: string, size = 110) {
  if (!text) return undefined;
  const flat = text.replace(/\s+/g, ' ').trim();
  const at = flat.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return flat.length > size ? `${flat.slice(0, size)}…` : flat || undefined;
  const start = Math.max(0, at - 40);
  const end = Math.min(flat.length, start + size);
  return `${start > 0 ? '…' : ''}${flat.slice(start, end)}${end < flat.length ? '…' : ''}`;
}

/** One search box for everything in The Office. */
@Injectable()
export class SearchService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async search(raw: string): Promise<SearchResult[]> {
    const q = raw.trim();
    // Treat % and _ as plain characters, not wildcards.
    const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const any = (...cols: PgColumn[]): SQL => or(...cols.map((c) => ilike(c, pattern)))!;

    const [spaceRows, folderRows, noteRows, resourceRows, shoppingRows, taskRows, goalRows, milestoneRows, messageRows, expenseRows, oppRows] = await Promise.all([
      this.db.select().from(spaces).where(any(spaces.name, spaces.description)).limit(PER_TYPE),
      this.db.select().from(folders).where(any(folders.name)).limit(PER_TYPE),
      this.db.select({ id: notes.id, kind: notes.kind, title: notes.title, text: notes.text }).from(notes).where(any(notes.title, notes.text)).orderBy(desc(notes.updatedAt)).limit(PER_TYPE),
      this.db.select().from(resources).where(any(resources.title, resources.description, resources.author, resources.notes, resources.siteName)).orderBy(desc(resources.updatedAt)).limit(PER_TYPE),
      this.db.select().from(shoppingItems).where(any(shoppingItems.name, shoppingItems.notes, shoppingItems.category)).limit(PER_TYPE),
      this.db.select().from(tasks).where(any(tasks.title, tasks.description)).orderBy(desc(tasks.updatedAt)).limit(PER_TYPE * 2),
      this.db.select().from(goals).where(any(goals.title, goals.description)).orderBy(desc(goals.year)).limit(PER_TYPE),
      this.db
        .select({ id: milestones.id, title: milestones.title, goalId: goals.id, goal: goals.title, year: goals.year })
        .from(milestones)
        .innerJoin(goals, eq(goals.id, milestones.goalId))
        .where(and(any(milestones.title)))
        .limit(PER_TYPE),
      this.db.select().from(messages).where(any(messages.name, messages.email, messages.organisation, messages.topic, messages.body)).orderBy(desc(messages.createdAt)).limit(PER_TYPE),
      this.db.select().from(expenses).where(any(expenses.item, expenses.note)).orderBy(desc(expenses.day)).limit(PER_TYPE),
      this.db.select().from(opportunities).where(any(opportunities.name, opportunities.organiser, opportunities.category, opportunities.description, opportunities.location)).limit(PER_TYPE),
    ]);

    const out: SearchResult[] = [];
    for (const s of spaceRows) out.push({ type: 'space', id: s.id, title: s.name, detail: snippet(s.description, q), href: `/office/spaces/${s.id}` });
    for (const f of folderRows) out.push({ type: 'folder', id: f.id, title: f.name, href: `/office/spaces/${f.spaceId}?f=${f.id}` });
    for (const n of noteRows)
      out.push(
        n.kind === 'notepad'
          ? { type: 'note', id: n.id, title: 'Notepad', detail: snippet(n.text, q), href: '/office/notes' }
          : { type: 'note', id: n.id, title: n.title || 'Untitled note', detail: snippet(n.text, q), href: `/office/notes?n=${n.id}` },
      );
    for (const r of resourceRows) out.push({ type: 'resource', id: r.id, title: r.title, detail: snippet(r.description ?? r.author ?? r.siteName, q), href: `/office/library?open=${r.id}` });
    for (const s of shoppingRows) out.push({ type: 'shopping', id: s.id, title: s.name, detail: s.category, href: `/office/shopping?open=${s.id}` });
    for (const t of taskRows.slice(0, PER_TYPE * 2))
      out.push({ type: t.kind === 'event' ? 'event' : 'task', id: t.id, title: t.title, detail: snippet(t.description, q), href: `/office/tasks?open=${t.id}` });
    const seen = new Set<string>();
    for (const g of goalRows) {
      seen.add(g.id);
      out.push({ type: 'goal', id: g.id, title: g.title, detail: `${g.year}${g.description ? ` · ${snippet(g.description, q)}` : ''}`, href: `/office/goals?year=${g.year}&open=${g.id}` });
    }
    for (const m of milestoneRows)
      if (!seen.has(m.goalId)) out.push({ type: 'goal', id: m.goalId, title: m.goal, detail: `Milestone: ${m.title}`, href: `/office/goals?year=${m.year}&open=${m.goalId}` });
    for (const m of messageRows) out.push({ type: 'message', id: m.id, title: `${m.name}: ${m.topic}`, detail: snippet(m.body, q), href: `/office/inbox?m=${m.id}` });
    for (const e of expenseRows)
      out.push({ type: 'expense', id: e.id, title: e.item, detail: `${e.currency} ${e.amount.toLocaleString('en-NG')} · ${e.day}`, href: `/office/expenses?month=${e.day.slice(0, 7)}&open=${e.id}` });
    for (const o of oppRows)
      out.push({ type: 'opportunity', id: o.id, title: o.name, detail: [o.category, o.deadline ? `deadline ${o.deadline}` : o.startDate].filter(Boolean).join(' · '), href: `/office/opportunities?open=${o.id}` });
    return out;
  }
}
