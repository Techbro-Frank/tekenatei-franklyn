import { Controller, Get, Header, Inject, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { SessionGuard } from '../auth/session.guard.js';
import { DB, type Database } from '../db/database.module.js';
import * as t from '../db/schema.js';

/** A full backup of The Office as one JSON file (files themselves stay in Blob storage). */
@Controller('export')
@UseGuards(SessionGuard)
export class ExportController {
  constructor(@Inject(DB) private readonly db: Database) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async export(@Res({ passthrough: true }) res: Response) {
    const db = this.db;
    const [account, spaces, folders, resources, shopping, notes, people, tasks, taskCompletions, goals, milestones, days, logEntries, messages, expenseCategories, expenses, ventures, opportunities] = await Promise.all([
      db.select({ name: t.users.name, email: t.users.email, createdAt: t.users.createdAt }).from(t.users),
      db.select().from(t.spaces),
      db.select().from(t.folders),
      db.select().from(t.resources),
      db.select().from(t.shoppingItems),
      db.select().from(t.notes),
      db.select().from(t.people),
      db.select().from(t.tasks),
      db.select().from(t.taskCompletions),
      db.select().from(t.goals),
      db.select().from(t.milestones),
      db.select().from(t.days),
      db.select().from(t.logEntries),
      db.select().from(t.messages),
      db.select().from(t.expenseCategories),
      db.select().from(t.expenses),
      db.select().from(t.ventures),
      db.select().from(t.opportunities),
    ]);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="the-office-backup-${stamp}.json"`);
    return {
      app: 'The Office',
      version: 1,
      exportedAt: new Date().toISOString(),
      note: 'Uploaded files and pictures are referenced by path; they stay in the private Blob store.',
      data: { account, spaces, folders, resources, shopping, notes, people, tasks, taskCompletions, goals, milestones, days, logEntries, messages, expenseCategories, expenses, ventures, opportunities },
    };
  }
}
