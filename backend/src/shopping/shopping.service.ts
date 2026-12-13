import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, desc, eq } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { shoppingItems, type ShoppingItem } from '../db/schema.js';
import { FilesService } from '../files/files.service.js';
import type { CreateItemDto, UpdateItemDto } from './dto/shopping.dto.js';

@Injectable()
export class ShoppingService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly files: FilesService,
  ) {}

  /** The picture to show: an uploaded one (signed link) or one from the web. */
  private async withImage(i: ShoppingItem) {
    return { ...i, imageSrc: (await this.files.readUrl(i.imagePath)) ?? i.imageUrl };
  }

  private async find(id: string) {
    const [item] = await this.db.select().from(shoppingItems).where(eq(shoppingItems.id, id));
    if (!item) throw new NotFoundException('Item not found.');
    return item;
  }

  async list() {
    const rows = await this.db.select().from(shoppingItems).orderBy(asc(shoppingItems.boughtAt), desc(shoppingItems.createdAt)).limit(2000);
    return Promise.all(rows.map((i) => this.withImage(i)));
  }

  async create(dto: CreateItemDto) {
    const [item] = await this.db
      .insert(shoppingItems)
      .values({ ...this.fields(dto), name: dto.name })
      .returning();
    return this.withImage(item);
  }

  async update(id: string, dto: UpdateItemDto) {
    const current = await this.find(id);
    if (dto.imagePath !== undefined && dto.imagePath !== current.imagePath) await this.files.remove(current.imagePath);
    // Lowering the quantity below what's bought caps "bought" to match.
    const quantity = dto.quantity ?? current.quantity;
    const bought = Math.min(current.bought, quantity);
    const [item] = await this.db
      .update(shoppingItems)
      .set({
        ...this.fields(dto),
        name: dto.name,
        bought,
        boughtAt: bought >= quantity ? (current.boughtAt ?? new Date()) : null,
        updatedAt: new Date(),
      })
      .where(eq(shoppingItems.id, id))
      .returning();
    return this.withImage(item);
  }

  /** Buy one more (or undo one). Fully bought items get a bought date. */
  async buy(id: string, count: number) {
    const current = await this.find(id);
    const bought = Math.max(0, Math.min(current.quantity, current.bought + count));
    const [item] = await this.db
      .update(shoppingItems)
      .set({ bought, boughtAt: bought >= current.quantity ? (current.boughtAt ?? new Date()) : null, updatedAt: new Date() })
      .where(eq(shoppingItems.id, id))
      .returning();
    return this.withImage(item);
  }

  async remove(id: string) {
    const [item] = await this.db.delete(shoppingItems).where(eq(shoppingItems.id, id)).returning();
    if (!item) throw new NotFoundException('Item not found.');
    await this.files.remove(item.imagePath);
  }

  private fields(d: CreateItemDto | UpdateItemDto) {
    return {
      category: d.category,
      quantity: d.quantity,
      price: d.price,
      currency: d.currency,
      size: d.size,
      url: d.url,
      imagePath: d.imagePath,
      imageUrl: d.imageUrl,
      notes: d.notes,
      priority: d.priority,
    };
  }
}
