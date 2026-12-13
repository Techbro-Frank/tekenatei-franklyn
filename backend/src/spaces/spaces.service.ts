import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, count, eq, max } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { folders, spaces } from '../db/schema.js';
import type { CreateFolderDto, CreateSpaceDto, UpdateFolderDto, UpdateSpaceDto } from './dto/space.dto.js';
import { STARTER_SPACES } from './spaces.constants.js';

@Injectable()
export class SpacesService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** All spaces in order, each with how many folders it holds. */
  async list() {
    const [rows, counts] = await Promise.all([
      this.db.select().from(spaces).orderBy(asc(spaces.position), asc(spaces.createdAt)),
      this.db.select({ spaceId: folders.spaceId, n: count() }).from(folders).groupBy(folders.spaceId),
    ]);
    const byId = new Map(counts.map((c) => [c.spaceId, Number(c.n)]));
    return rows.map((s) => ({ ...s, folderCount: byId.get(s.id) ?? 0 }));
  }

  async get(id: string) {
    const [space] = await this.db.select().from(spaces).where(eq(spaces.id, id));
    if (!space) throw new NotFoundException('Space not found.');
    const list = await this.db
      .select()
      .from(folders)
      .where(eq(folders.spaceId, id))
      .orderBy(asc(folders.position), asc(folders.createdAt));
    return { space, folders: list };
  }

  async create(dto: CreateSpaceDto) {
    const [{ top }] = await this.db.select({ top: max(spaces.position) }).from(spaces);
    const [space] = await this.db
      .insert(spaces)
      .values({ name: dto.name, description: dto.description || null, icon: dto.icon, color: dto.color, position: (top ?? -1) + 1 })
      .returning();
    return space;
  }

  /** Adds the suggested spaces (with a few folders each), only when there are none yet. */
  async addStarter() {
    const [{ n }] = await this.db.select({ n: count() }).from(spaces);
    if (Number(n) > 0) throw new ConflictException('You already have spaces.');
    // Two inserts in one transaction: all spaces, then all their folders.
    await this.db.transaction(async (tx) => {
      const made = await tx
        .insert(spaces)
        .values(STARTER_SPACES.map((s, i) => ({ name: s.name, description: s.description, icon: s.icon, color: s.color, position: i })))
        .returning({ id: spaces.id, position: spaces.position });
      await tx
        .insert(folders)
        .values(made.flatMap((m) => STARTER_SPACES[m.position].folders.map((name, j) => ({ spaceId: m.id, name, position: j }))));
    });
    return this.list();
  }

  async update(id: string, dto: UpdateSpaceDto) {
    const [space] = await this.db
      .update(spaces)
      .set({
        name: dto.name,
        description: dto.description === undefined ? undefined : dto.description || null,
        icon: dto.icon,
        color: dto.color,
        updatedAt: new Date(),
      })
      .where(eq(spaces.id, id))
      .returning();
    if (!space) throw new NotFoundException('Space not found.');
    return space;
  }

  async reorder(ids: string[]) {
    await this.db.transaction(async (tx) => {
      for (const [i, id] of ids.entries()) await tx.update(spaces).set({ position: i }).where(eq(spaces.id, id));
    });
  }

  async remove(id: string) {
    const deleted = await this.db.delete(spaces).where(eq(spaces.id, id)).returning({ id: spaces.id });
    if (!deleted.length) throw new NotFoundException('Space not found.');
  }

  // ── Folders ──────────────────────────────────────────────────────────────

  async createFolder(spaceId: string, dto: CreateFolderDto) {
    const { folders: existing } = await this.get(spaceId);
    const parentId = dto.parentId ?? null;
    if (parentId && !existing.some((f) => f.id === parentId))
      throw new BadRequestException('That parent folder is not in this space.');
    const siblings = existing.filter((f) => f.parentId === parentId);
    const [folder] = await this.db
      .insert(folders)
      .values({ spaceId, parentId, name: dto.name, position: Math.max(-1, ...siblings.map((f) => f.position)) + 1 })
      .returning();
    return folder;
  }

  async updateFolder(id: string, dto: UpdateFolderDto) {
    const [folder] = await this.db.select().from(folders).where(eq(folders.id, id));
    if (!folder) throw new NotFoundException('Folder not found.');

    const set: Partial<typeof folders.$inferInsert> = { updatedAt: new Date() };
    if (dto.name !== undefined) set.name = dto.name;
    if (dto.parentId !== undefined) {
      const parentId = dto.parentId ?? null;
      if (parentId) {
        const all = await this.db.select().from(folders).where(eq(folders.spaceId, folder.spaceId));
        const byId = new Map(all.map((f) => [f.id, f]));
        if (!byId.has(parentId)) throw new BadRequestException('That folder is not in this space.');
        // Walk up from the new parent: reaching this folder means it would sit inside itself.
        for (let at: string | null = parentId; at; at = byId.get(at)?.parentId ?? null)
          if (at === id) throw new BadRequestException("A folder can't go inside itself.");
      }
      set.parentId = parentId;
    }
    const [updated] = await this.db.update(folders).set(set).where(eq(folders.id, id)).returning();
    return updated;
  }

  async removeFolder(id: string) {
    const deleted = await this.db.delete(folders).where(eq(folders.id, id)).returning({ id: folders.id });
    if (!deleted.length) throw new NotFoundException('Folder not found.');
  }
}
