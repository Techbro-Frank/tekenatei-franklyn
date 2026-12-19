import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, eq, max } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { ventures } from '../db/schema.js';
import type { CreateVentureDto, UpdateVentureDto } from './ventures.dto.js';

@Injectable()
export class VenturesService {
  constructor(@Inject(DB) private readonly db: Database) {}

  list() {
    return this.db.select().from(ventures).orderBy(asc(ventures.position), asc(ventures.createdAt));
  }

  async create(dto: CreateVentureDto) {
    const [{ last }] = await this.db.select({ last: max(ventures.position) }).from(ventures);
    const [row] = await this.db
      .insert(ventures)
      .values({
        name: dto.name,
        parentId: dto.parentId ?? null,
        nameTbd: dto.nameTbd ?? false,
        kind: dto.kind,
        tagline: dto.tagline || null,
        description: dto.description || null,
        status: dto.status,
        color: dto.color,
        icon: dto.icon,
        services: dto.services ?? [],
        spaceId: dto.spaceId ?? null,
        position: dto.position ?? (last ?? -1) + 1,
      })
      .returning();
    return row!;
  }

  async update(id: string, dto: UpdateVentureDto) {
    if (dto.parentId === id) throw new BadRequestException('A venture cannot sit under itself.');
    if (dto.parentId && (await this.isBelow(dto.parentId, id))) throw new BadRequestException('That would put it under one of its own companies.');
    const [row] = await this.db
      .update(ventures)
      .set({
        name: dto.name,
        parentId: dto.parentId,
        nameTbd: dto.nameTbd,
        kind: dto.kind,
        tagline: dto.tagline === undefined ? undefined : dto.tagline || null,
        description: dto.description === undefined ? undefined : dto.description || null,
        status: dto.status,
        color: dto.color,
        icon: dto.icon,
        services: dto.services,
        spaceId: dto.spaceId,
        position: dto.position,
        updatedAt: new Date(),
      })
      .where(eq(ventures.id, id))
      .returning();
    if (!row) throw new NotFoundException('Venture not found.');
    return row;
  }

  /** True if `candidate` is `id` or one of its descendants. */
  private async isBelow(candidate: string, id: string) {
    const all = await this.list();
    const parent = new Map(all.map((v) => [v.id, v.parentId]));
    for (let at: string | null | undefined = candidate, i = 0; at && i < 100; at = parent.get(at), i++) if (at === id) return true;
    return false;
  }

  async remove(id: string) {
    const rows = await this.db.delete(ventures).where(eq(ventures.id, id)).returning({ id: ventures.id });
    if (!rows.length) throw new NotFoundException('Venture not found.');
  }
}
