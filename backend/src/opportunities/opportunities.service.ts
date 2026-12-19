import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { opportunities, type Opportunity } from '../db/schema.js';
import type { CreateOpportunityDto, UpdateOpportunityDto } from './opportunities.dto.js';

type Values = Partial<Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt'>>;

/** Only the fields the caller sent (Drizzle skips undefined). */
function values(dto: UpdateOpportunityDto): Values {
  return {
    code: dto.code,
    category: dto.category ?? undefined,
    name: dto.name,
    type: dto.type,
    organiser: dto.organiser,
    location: dto.location,
    startDate: dto.startDate,
    endDate: dto.endDate,
    deadline: dto.deadline,
    dateStatus: dto.dateStatus,
    description: dto.description,
    benefit: dto.benefit,
    cost: dto.cost,
    eligibility: dto.eligibility,
    students: dto.students,
    graduates: dto.graduates,
    region: dto.region,
    fit: dto.fit,
    fitNote: dto.fitNote,
    projectIdeas: dto.projectIdeas,
    nextAction: dto.nextAction,
    link: dto.link,
    status: dto.status,
    notes: dto.notes,
  };
}

/** Moves a YYYY-MM-DD date by whole years (29 Feb becomes 28 Feb). */
const plusYear = (d: string | null, n = 1) => {
  if (!d) return null;
  const y = Number(d.slice(0, 4)) + n;
  const md = d.slice(5) === '02-29' ? '02-28' : d.slice(5);
  return `${y}-${md}`;
};

@Injectable()
export class OpportunitiesService {
  constructor(@Inject(DB) private readonly db: Database) {}

  list() {
    return this.db.select().from(opportunities).orderBy(asc(opportunities.startDate), asc(opportunities.name)).limit(5000);
  }

  async create(dto: CreateOpportunityDto) {
    const [row] = await this.db
      .insert(opportunities)
      .values({ ...values(dto), name: dto.name })
      .returning();
    return row!;
  }

  async update(id: string, dto: UpdateOpportunityDto) {
    const [row] = await this.db
      .update(opportunities)
      .set({ ...values(dto), updatedAt: new Date() })
      .where(eq(opportunities.id, id))
      .returning();
    if (!row) throw new NotFoundException('Opportunity not found.');
    return row;
  }

  async remove(id: string) {
    const rows = await this.db.delete(opportunities).where(eq(opportunities.id, id)).returning({ id: opportunities.id });
    if (!rows.length) throw new NotFoundException('Opportunity not found.');
  }

  /**
   * Adds rows from a research sheet. A row that matches an existing one (same
   * code and name, or same name) updates it, but keeps your status and notes.
   */
  async import(rows: CreateOpportunityDto[]) {
    const existing = await this.list();
    const key = (code: string | null | undefined, name: string) => `${(code ?? '').toLowerCase()}|${name.trim().toLowerCase()}`;
    const byKey = new Map(existing.map((o) => [key(o.code, o.name), o]));
    const byName = new Map(existing.map((o) => [o.name.trim().toLowerCase(), o]));
    let added = 0;
    let updated = 0;
    for (const dto of rows) {
      const match = byKey.get(key(dto.code, dto.name)) ?? byName.get(dto.name.trim().toLowerCase());
      if (match) {
        const keep = match.status !== 'not_started';
        await this.db
          .update(opportunities)
          .set({ ...values(dto), status: keep ? undefined : dto.status, notes: undefined, updatedAt: new Date() })
          .where(eq(opportunities.id, match.id));
        updated++;
      } else {
        await this.create(dto);
        added++;
      }
    }
    return { added, updated };
  }

  /** A copy for next year's edition, with dates moved on a year and marked as expected. */
  async copyToNextYear(id: string) {
    const [o] = await this.db.select().from(opportunities).where(eq(opportunities.id, id));
    if (!o) throw new NotFoundException('Opportunity not found.');
    const nextName = o.name.replace(/\b(20\d{2})\b/g, (y) => String(Number(y) + 1));
    const [row] = await this.db
      .insert(opportunities)
      .values({
        ...o,
        id: undefined,
        name: nextName === o.name ? `${o.name} (next year)` : nextName,
        startDate: plusYear(o.startDate),
        endDate: plusYear(o.endDate),
        deadline: plusYear(o.deadline),
        dateStatus: o.dateStatus === 'rolling' ? 'rolling' : 'expected',
        status: 'not_started',
        notes: null,
        createdAt: undefined,
        updatedAt: undefined,
      })
      .returning();
    return row!;
  }
}
