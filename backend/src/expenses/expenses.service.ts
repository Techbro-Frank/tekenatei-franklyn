import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, lte, max, sql, sum } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { expenseCategories, expenses } from '../db/schema.js';
import type { CategoryDto, CreateExpenseDto, ExpensesQuery, UpdateCategoryDto, UpdateExpenseDto } from './expenses.dto.js';

const COLOR_ORDER = ['blue', 'orange', 'aqua', 'yellow', 'magenta', 'green', 'violet', 'red'];
const DAY = 86_400_000;

/** Postgres' unique-violation error, as thrown by node-postgres or PGlite. */
const isDuplicate = (e: unknown) => (e as { code?: string; cause?: { code?: string } }).code === '23505' || (e as { cause?: { code?: string } }).cause?.code === '23505';

@Injectable()
export class ExpensesService {
  constructor(@Inject(DB) private readonly db: Database) {}

  // ── Expenses

  list(q: ExpensesQuery) {
    if (q.from > q.to) throw new BadRequestException('"from" must be on or before "to".');
    if (Date.parse(q.to) - Date.parse(q.from) > 400 * DAY) throw new BadRequestException('Ask for at most about a year at a time.');
    return this.db
      .select()
      .from(expenses)
      .where(and(gte(expenses.day, q.from), lte(expenses.day, q.to)))
      .orderBy(desc(expenses.day), desc(expenses.createdAt))
      .limit(20000);
  }

  /** Totals per month (and currency) for all time, for the year overview and history. */
  async summary() {
    const month = sql<string>`substr(${expenses.day}, 1, 7)`;
    const months = await this.db
      .select({ month, currency: expenses.currency, total: sum(expenses.amount).mapWith(Number), count: count() })
      .from(expenses)
      .groupBy(month, expenses.currency)
      .orderBy(month);
    return { months, years: [...new Set(months.map((m) => Number(m.month.slice(0, 4))))] };
  }

  async create(dto: CreateExpenseDto) {
    const [row] = await this.db
      .insert(expenses)
      .values({ item: dto.item, amount: dto.amount, day: dto.day, currency: dto.currency, categoryId: dto.categoryId ?? null, personId: dto.personId ?? null, note: dto.note || null })
      .returning();
    return row!;
  }

  async update(id: string, dto: UpdateExpenseDto) {
    const [row] = await this.db
      .update(expenses)
      .set({
        item: dto.item,
        amount: dto.amount,
        day: dto.day,
        currency: dto.currency,
        categoryId: dto.categoryId,
        personId: dto.personId,
        note: dto.note === undefined ? undefined : dto.note || null,
        updatedAt: new Date(),
      })
      .where(eq(expenses.id, id))
      .returning();
    if (!row) throw new NotFoundException('Expense not found.');
    return row;
  }

  async remove(id: string) {
    const rows = await this.db.delete(expenses).where(eq(expenses.id, id)).returning({ id: expenses.id });
    if (!rows.length) throw new NotFoundException('Expense not found.');
  }

  // ── Categories

  categories() {
    return this.db.select().from(expenseCategories).orderBy(asc(expenseCategories.position), asc(expenseCategories.name));
  }

  async addCategory(dto: CategoryDto) {
    const existing = await this.categories();
    const [{ last }] = await this.db.select({ last: max(expenseCategories.position) }).from(expenseCategories);
    // New categories take the next chart colour in a fixed order.
    const color = dto.color ?? COLOR_ORDER[existing.length % COLOR_ORDER.length]!;
    try {
      const [row] = await this.db.insert(expenseCategories).values({ name: dto.name, color, position: (last ?? -1) + 1 }).returning();
      return row!;
    } catch (e) {
      if (isDuplicate(e)) throw new ConflictException('You already have a category with that name.');
      throw e;
    }
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    try {
      const [row] = await this.db
        .update(expenseCategories)
        .set({ name: dto.name, color: dto.color, position: dto.position })
        .where(eq(expenseCategories.id, id))
        .returning();
      if (!row) throw new NotFoundException('Category not found.');
      return row;
    } catch (e) {
      if (isDuplicate(e)) throw new ConflictException('You already have a category with that name.');
      throw e;
    }
  }

  /** Deleting a category keeps its expenses; they become uncategorised. */
  async removeCategory(id: string) {
    const rows = await this.db.delete(expenseCategories).where(eq(expenseCategories.id, id)).returning({ id: expenseCategories.id });
    if (!rows.length) throw new NotFoundException('Category not found.');
  }
}
