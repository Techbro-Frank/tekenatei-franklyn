import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, sql } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { folders, notes } from '../db/schema.js';
import type { ListNotesQuery, NoteDto } from './notes.dto.js';

/** List rows leave out the full content (only a short preview). */
const summary = {
  id: notes.id,
  spaceId: notes.spaceId,
  folderId: notes.folderId,
  title: notes.title,
  preview: sql<string>`left(${notes.text}, 240)`,
  pinned: notes.pinned,
  createdAt: notes.createdAt,
  updatedAt: notes.updatedAt,
};

@Injectable()
export class NotesService {
  constructor(@Inject(DB) private readonly db: Database) {}

  list(q: ListNotesQuery) {
    const where = [eq(notes.kind, 'doc')];
    if (q.spaceId) where.push(eq(notes.spaceId, q.spaceId));
    return this.db
      .select(summary)
      .from(notes)
      .where(and(...where))
      .orderBy(desc(notes.pinned), desc(notes.updatedAt))
      .limit(2000);
  }

  async get(id: string) {
    const [n] = await this.db.select().from(notes).where(and(eq(notes.id, id), eq(notes.kind, 'doc')));
    if (!n) throw new NotFoundException('Note not found.');
    return n;
  }

  /** A folder implies its space; a folder must belong to the given space. */
  private async place(spaceId: string | null | undefined, folderId: string | null | undefined) {
    if (!folderId) return { spaceId, folderId };
    const [f] = await this.db.select({ spaceId: folders.spaceId }).from(folders).where(eq(folders.id, folderId));
    if (!f) throw new BadRequestException('That folder no longer exists.');
    if (spaceId && spaceId !== f.spaceId) throw new BadRequestException('That folder is in a different space.');
    return { spaceId: f.spaceId, folderId };
  }

  async create(dto: NoteDto) {
    const place = await this.place(dto.spaceId, dto.folderId);
    const [n] = await this.db
      .insert(notes)
      .values({ kind: 'doc', title: dto.title ?? '', content: dto.content ?? '', text: dto.text ?? '', pinned: dto.pinned ?? false, ...place })
      .returning();
    return n;
  }

  async update(id: string, dto: NoteDto) {
    const current = await this.get(id);
    const moving = dto.spaceId !== undefined || dto.folderId !== undefined;
    const place = moving
      ? await this.place(
          dto.spaceId !== undefined ? dto.spaceId : current.spaceId,
          dto.folderId !== undefined ? dto.folderId : dto.spaceId !== undefined && dto.spaceId !== current.spaceId ? null : current.folderId,
        )
      : {};
    const [n] = await this.db
      .update(notes)
      .set({ title: dto.title, content: dto.content, text: dto.text, pinned: dto.pinned, ...place, updatedAt: new Date() })
      .where(eq(notes.id, id))
      .returning();
    return n;
  }

  async remove(id: string) {
    const deleted = await this.db.delete(notes).where(and(eq(notes.id, id), eq(notes.kind, 'doc'))).returning({ id: notes.id });
    if (!deleted.length) throw new NotFoundException('Note not found.');
  }

  /** The single quick notepad, created on first use. */
  async notepad() {
    const [n] = await this.db.select().from(notes).where(eq(notes.kind, 'notepad')).limit(1);
    if (n) return { content: n.content, updatedAt: n.updatedAt };
    const [made] = await this.db.insert(notes).values({ kind: 'notepad', title: 'Notepad' }).returning();
    return { content: made.content, updatedAt: made.updatedAt };
  }

  async saveNotepad(content: string) {
    await this.notepad();
    const [n] = await this.db
      .update(notes)
      .set({ content, text: content, updatedAt: new Date() })
      .where(eq(notes.kind, 'notepad'))
      .returning({ content: notes.content, updatedAt: notes.updatedAt });
    return n;
  }
}
