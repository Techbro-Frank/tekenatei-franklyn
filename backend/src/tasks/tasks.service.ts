import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, gte, isNull, lt, lte, ne, or, type SQL } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { people, taskCompletions, tasks, type Task } from '../db/schema.js';
import { nextOccurrence, type Repeat } from './recurrence.js';
import type { CreateTaskDto, ListTasksQuery, PersonDto, UpdatePersonDto, UpdateTaskDto } from './tasks.dto.js';

const WEEK = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class TasksService {
  constructor(@Inject(DB) private readonly db: Database) {}

  // ── People ───────────────────────────────────────────────────────────────

  /** Everyone tasks can be for. The first time, adds you and the Chairman. */
  async people() {
    const rows = await this.db.select().from(people).orderBy(asc(people.position), asc(people.createdAt));
    if (rows.length) return rows;
    await this.db.insert(people).values([
      { name: 'Me', color: 'amber', isSelf: true, position: 0 },
      { name: 'The Chairman', color: 'violet', position: 1 },
    ]);
    return this.db.select().from(people).orderBy(asc(people.position));
  }

  async addPerson(dto: PersonDto) {
    const all = await this.people();
    const [p] = await this.db
      .insert(people)
      .values({ name: dto.name, color: dto.color ?? 'blue', position: all.length })
      .returning();
    return p;
  }

  async updatePerson(id: string, dto: UpdatePersonDto) {
    const [p] = await this.db.update(people).set({ name: dto.name, color: dto.color }).where(eq(people.id, id)).returning();
    if (!p) throw new NotFoundException('Person not found.');
    return p;
  }

  async removePerson(id: string) {
    const [p] = await this.db.select().from(people).where(eq(people.id, id));
    if (!p) throw new NotFoundException('Person not found.');
    if (p.isSelf) throw new BadRequestException("You can't remove yourself.");
    await this.db.delete(people).where(eq(people.id, id));
  }

  // ── Tasks ────────────────────────────────────────────────────────────────

  /**
   * With from/to: everything on the calendar in that range, plus repeating
   * items that started earlier (the website works out their dates).
   * Without: all open tasks, and tasks finished in the last week.
   */
  list(q: ListTasksQuery) {
    const where: SQL[] = [];
    if (q.spaceId) where.push(eq(tasks.spaceId, q.spaceId));
    if (q.goalId) where.push(eq(tasks.goalId, q.goalId));
    if (q.from && q.to) {
      where.push(
        or(
          and(gte(tasks.startAt, q.from), lt(tasks.startAt, q.to)),
          and(lt(tasks.startAt, q.from), gte(tasks.endAt, q.from)), // events spanning into the range
          and(ne(tasks.repeat, 'none'), lt(tasks.startAt, q.to), or(isNull(tasks.repeatUntil), gte(tasks.repeatUntil, q.from))),
        )!,
      );
    } else {
      where.push(or(ne(tasks.status, 'done'), gte(tasks.completedAt, new Date(Date.now() - WEEK)))!);
    }
    return this.db
      .select()
      .from(tasks)
      .where(and(...where))
      .orderBy(asc(tasks.startAt), asc(tasks.createdAt))
      .limit(3000);
  }

  private async find(id: string) {
    const [t] = await this.db.select().from(tasks).where(eq(tasks.id, id));
    if (!t) throw new NotFoundException('Task not found.');
    return t;
  }

  private check(t: { startAt?: Date | null; endAt?: Date | null; repeat?: string }) {
    if (t.endAt && t.startAt && t.endAt < t.startAt) throw new BadRequestException('The end must be after the start.');
    if (t.repeat && t.repeat !== 'none' && !t.startAt) throw new BadRequestException('A repeating item needs a date.');
  }

  private async defaultPerson() {
    return (await this.people()).find((p) => p.isSelf)?.id ?? null;
  }

  async create(dto: CreateTaskDto) {
    this.check(dto);
    const done = dto.status === 'done';
    const [t] = await this.db
      .insert(tasks)
      .values({
        ...this.fields(dto),
        title: dto.title,
        personId: dto.personId === undefined ? await this.defaultPerson() : dto.personId,
        completedAt: done ? new Date() : null,
      })
      .returning();
    if (done) await this.logCompletion(t);
    return t;
  }

  async update(id: string, dto: UpdateTaskDto) {
    const current = await this.find(id);
    const merged = { ...current, ...this.defined(dto) };
    this.check(merged);
    const finishing = dto.status === 'done' && current.status !== 'done';
    const reopening = dto.status !== undefined && dto.status !== 'done' && current.status === 'done';

    // A repeating task that's finished moves on to its next date and stays open.
    if (finishing && merged.repeat !== 'none' && merged.startAt && merged.kind === 'task') {
      await this.logCompletion(merged);
      const next = nextOccurrence(merged.startAt, merged.repeat as Repeat);
      const pastEnd = !next || (merged.repeatUntil && next > merged.repeatUntil);
      const shift = next && merged.endAt ? next.getTime() - merged.startAt.getTime() : 0;
      const [t] = await this.db
        .update(tasks)
        .set({
          ...this.fields(dto),
          title: dto.title,
          ...(pastEnd
            ? { status: 'done', completedAt: new Date() }
            : { status: 'todo', startAt: next, endAt: merged.endAt ? new Date(merged.endAt.getTime() + shift) : null, completedAt: null }),
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, id))
        .returning();
      return t;
    }

    if (finishing) await this.logCompletion(merged);
    if (reopening) await this.unlogCompletion(current);
    const [t] = await this.db
      .update(tasks)
      .set({
        ...this.fields(dto),
        title: dto.title,
        completedAt: finishing ? new Date() : reopening ? null : undefined,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, id))
      .returning();
    return t;
  }

  async remove(id: string) {
    const deleted = await this.db.delete(tasks).where(eq(tasks.id, id)).returning({ id: tasks.id });
    if (!deleted.length) throw new NotFoundException('Task not found.');
  }

  /** Finished tasks in a time range (for the daily log). */
  completions(from: Date, to: Date) {
    return this.db
      .select()
      .from(taskCompletions)
      .where(and(gte(taskCompletions.completedAt, from), lte(taskCompletions.completedAt, to)))
      .orderBy(asc(taskCompletions.completedAt));
  }

  private async logCompletion(t: Pick<Task, 'id' | 'title' | 'personId' | 'spaceId' | 'startAt'>) {
    await this.db.insert(taskCompletions).values({ taskId: t.id, title: t.title, personId: t.personId, spaceId: t.spaceId, dueAt: t.startAt });
  }

  /** Reopening a one-off task removes its latest completion record. */
  private async unlogCompletion(t: Task) {
    const [last] = await this.db
      .select({ id: taskCompletions.id })
      .from(taskCompletions)
      .where(eq(taskCompletions.taskId, t.id))
      .orderBy(desc(taskCompletions.completedAt))
      .limit(1);
    if (last) await this.db.delete(taskCompletions).where(eq(taskCompletions.id, last.id));
  }

  private defined(d: UpdateTaskDto) {
    return Object.fromEntries(Object.entries(this.fields(d)).filter(([, v]) => v !== undefined)) as Partial<Task>;
  }

  private fields(d: CreateTaskDto | UpdateTaskDto) {
    return {
      kind: d.kind,
      description: d.description,
      personId: d.personId,
      spaceId: d.spaceId,
      priority: d.priority,
      status: d.status,
      startAt: d.startAt,
      endAt: d.endAt,
      allDay: d.allDay,
      repeat: d.repeat,
      repeatUntil: d.repeatUntil,
      remindMinutes: d.remindMinutes,
      goalId: d.goalId,
    };
  }
}
