import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, inArray, isNotNull, max } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { goals, milestones, resources, tasks, type Goal } from '../db/schema.js';
import type { CreateGoalDto, MilestoneDto, UpdateGoalDto, UpdateMilestoneDto } from './goals.dto.js';

@Injectable()
export class GoalsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /**
   * Goals with their milestones, linked tasks and linked learning, and a
   * progress figure worked out from them:
   *   each milestone and one-off task counts as one step (done or not),
   *   each linked course/book counts by its own progress.
   * A goal with none of these uses its manual progress. Achieved = 100%.
   */
  async list(year?: number) {
    const rows = await this.db
      .select()
      .from(goals)
      .where(year ? eq(goals.year, year) : undefined)
      .orderBy(asc(goals.position), asc(goals.createdAt));
    return this.withProgress(rows);
  }

  async get(id: string) {
    const [g] = await this.db.select().from(goals).where(eq(goals.id, id));
    if (!g) throw new NotFoundException('Goal not found.');
    return (await this.withProgress([g]))[0];
  }

  /** Years that have goals (for the year tabs). */
  async years() {
    const rows = await this.db.selectDistinct({ year: goals.year }).from(goals).orderBy(asc(goals.year));
    return rows.map((r) => r.year);
  }

  private async withProgress(rows: Goal[]) {
    if (!rows.length) return [];
    const ids = rows.map((g) => g.id);
    const [ms, ts, rs] = await Promise.all([
      this.db.select().from(milestones).where(inArray(milestones.goalId, ids)).orderBy(asc(milestones.position), asc(milestones.createdAt)),
      this.db
        .select({ id: tasks.id, goalId: tasks.goalId, title: tasks.title, status: tasks.status, repeat: tasks.repeat, startAt: tasks.startAt, kind: tasks.kind })
        .from(tasks)
        .where(and(isNotNull(tasks.goalId), inArray(tasks.goalId, ids))),
      this.db
        .select({ id: resources.id, goalId: resources.goalId, title: resources.title, kind: resources.kind, status: resources.status, progress: resources.progress })
        .from(resources)
        .where(and(isNotNull(resources.goalId), inArray(resources.goalId, ids))),
    ]);
    return rows.map((g) => {
      const gm = ms.filter((m) => m.goalId === g.id);
      const gt = ts.filter((t) => t.goalId === g.id);
      const gr = rs.filter((r) => r.goalId === g.id);
      const steps = [
        ...gm.map((m) => (m.done ? 1 : 0)),
        ...gt.filter((t) => t.repeat === 'none' && t.kind === 'task').map((t) => (t.status === 'done' ? 1 : 0)),
        ...gr.map((r) => (r.status === 'done' ? 1 : r.progress / 100)),
      ];
      const auto = steps.length ? Math.round((steps.reduce((a, b) => a + b, 0) / steps.length) * 100) : null;
      const progress = g.status === 'achieved' ? 100 : (auto ?? g.progress);
      return { ...g, progress, manual: auto === null, milestones: gm, tasks: gt, resources: gr };
    });
  }

  async create(dto: CreateGoalDto) {
    const [{ top }] = await this.db.select({ top: max(goals.position) }).from(goals).where(eq(goals.year, dto.year));
    const [g] = await this.db
      .insert(goals)
      .values({
        year: dto.year,
        title: dto.title,
        description: dto.description || null,
        spaceId: dto.spaceId ?? null,
        priority: dto.priority ?? 'medium',
        targetDate: dto.targetDate ?? null,
        position: (top ?? -1) + 1,
      })
      .returning();
    return this.get(g.id);
  }

  async update(id: string, dto: UpdateGoalDto) {
    const [current] = await this.db.select().from(goals).where(eq(goals.id, id));
    if (!current) throw new NotFoundException('Goal not found.');
    const achieving = dto.status === 'achieved' && current.status !== 'achieved';
    const leaving = dto.status !== undefined && dto.status !== 'achieved';
    await this.db
      .update(goals)
      .set({
        year: dto.year,
        title: dto.title,
        description: dto.description === undefined ? undefined : dto.description || null,
        spaceId: dto.spaceId,
        priority: dto.priority,
        status: dto.status,
        progress: dto.progress,
        targetDate: dto.targetDate,
        achievedAt: achieving ? new Date() : leaving ? null : undefined,
        updatedAt: new Date(),
      })
      .where(eq(goals.id, id));
    return this.get(id);
  }

  async remove(id: string) {
    const deleted = await this.db.delete(goals).where(eq(goals.id, id)).returning({ id: goals.id });
    if (!deleted.length) throw new NotFoundException('Goal not found.');
  }

  async addMilestone(goalId: string, dto: MilestoneDto) {
    await this.get(goalId);
    const [{ top }] = await this.db.select({ top: max(milestones.position) }).from(milestones).where(eq(milestones.goalId, goalId));
    await this.db.insert(milestones).values({ goalId, title: dto.title, position: (top ?? -1) + 1 });
    return this.get(goalId);
  }

  async updateMilestone(id: string, dto: UpdateMilestoneDto) {
    const [m] = await this.db
      .update(milestones)
      .set({ title: dto.title, done: dto.done, doneAt: dto.done === undefined ? undefined : dto.done ? new Date() : null })
      .where(eq(milestones.id, id))
      .returning();
    if (!m) throw new NotFoundException('Milestone not found.');
    return this.get(m.goalId);
  }

  async removeMilestone(id: string) {
    const [m] = await this.db.delete(milestones).where(eq(milestones.id, id)).returning();
    if (!m) throw new NotFoundException('Milestone not found.');
    return this.get(m.goalId);
  }
}
