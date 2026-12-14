import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray, type SQL } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { folders, resources, type Resource } from '../db/schema.js';
import { FilesService } from '../files/files.service.js';
import type { CreateResourceDto, ListResourcesQuery, UpdateResourceDto } from './dto/resource.dto.js';

@Injectable()
export class ResourcesService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly files: FilesService,
  ) {}

  /** Adds a short-lived read link for an uploaded file. */
  private async withFile(r: Resource) {
    return { ...r, fileUrl: await this.files.readUrl(r.filePath) };
  }

  /** A folder implies its space; a folder must belong to the given space. */
  private async place(spaceId: string | null | undefined, folderId: string | null | undefined) {
    if (!folderId) return { spaceId, folderId };
    const [f] = await this.db.select({ spaceId: folders.spaceId }).from(folders).where(eq(folders.id, folderId));
    if (!f) throw new BadRequestException('That folder no longer exists.');
    if (spaceId && spaceId !== f.spaceId) throw new BadRequestException('That folder is in a different space.');
    return { spaceId: f.spaceId, folderId };
  }

  async list(q: ListResourcesQuery) {
    const where: SQL[] = [];
    if (q.spaceId) where.push(eq(resources.spaceId, q.spaceId));
    if (q.folderId) {
      // A folder shows what's in it and in every folder inside it.
      const all = await this.db.select({ id: folders.id, parentId: folders.parentId }).from(folders);
      const ids = new Set([q.folderId]);
      for (let grew = true; grew; ) {
        grew = false;
        for (const f of all)
          if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
            ids.add(f.id);
            grew = true;
          }
      }
      where.push(inArray(resources.folderId, [...ids]));
    }
    const rows = await this.db
      .select()
      .from(resources)
      .where(where.length ? and(...where) : undefined)
      .orderBy(desc(resources.createdAt))
      .limit(1000);
    return Promise.all(rows.map((r) => this.withFile(r)));
  }

  async create(dto: CreateResourceDto) {
    if (!dto.url && !dto.filePath) throw new BadRequestException('Add a link or upload a file.');
    const place = await this.place(dto.spaceId, dto.folderId);
    const status = dto.status ?? 'want';
    const [r] = await this.db
      .insert(resources)
      .values({
        ...this.fields(dto),
        title: dto.title,
        ...place,
        status,
        progress: status === 'done' ? 100 : (dto.progress ?? 0),
        finishedAt: status === 'done' ? new Date() : null,
      })
      .returning();
    return this.withFile(r);
  }

  async update(id: string, dto: UpdateResourceDto) {
    const [current] = await this.db.select().from(resources).where(eq(resources.id, id));
    if (!current) throw new NotFoundException('Resource not found.');
    const moving = dto.spaceId !== undefined || dto.folderId !== undefined;
    const place = moving
      ? await this.place(
          dto.spaceId !== undefined ? dto.spaceId : current.spaceId,
          dto.folderId !== undefined ? dto.folderId : dto.spaceId !== undefined && dto.spaceId !== current.spaceId ? null : current.folderId,
        )
      : {};
    // Finishing sets progress to 100 and stamps the date; reopening clears the date.
    const status = dto.status;
    const extra =
      status === 'done' && current.status !== 'done'
        ? { finishedAt: new Date(), progress: 100 }
        : status && status !== 'done'
          ? { finishedAt: null }
          : {};
    if (dto.filePath !== undefined && dto.filePath !== current.filePath) await this.files.remove(current.filePath);
    const [r] = await this.db
      .update(resources)
      .set({ ...this.fields(dto), title: dto.title, status, progress: dto.progress, ...place, ...extra, updatedAt: new Date() })
      .where(eq(resources.id, id))
      .returning();
    return this.withFile(r);
  }

  async remove(id: string) {
    const [r] = await this.db.delete(resources).where(eq(resources.id, id)).returning();
    if (!r) throw new NotFoundException('Resource not found.');
    await this.files.remove(r.filePath);
  }

  /** The plain columns, copied explicitly (undefined = leave unchanged). */
  private fields(d: CreateResourceDto | UpdateResourceDto) {
    return {
      kind: d.kind,
      url: d.url,
      filePath: d.filePath,
      fileName: d.fileName,
      fileSize: d.fileSize,
      description: d.description,
      image: d.image,
      siteName: d.siteName,
      author: d.author,
      notes: d.notes,
      goalId: d.goalId,
    };
  }
}
