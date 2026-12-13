import { Inject, Injectable } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { messages } from '../db/schema.js';
import type { CreateMessageDto } from './dto/create-message.dto.js';

/** The service does the real work: here, saving messages to the database. */
@Injectable()
export class MessagesService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(dto: CreateMessageDto) {
    const [saved] = await this.db
      .insert(messages)
      .values({
        name: dto.name,
        email: dto.email,
        organisation: dto.organisation || null,
        topic: dto.topic,
        body: dto.body,
      })
      .returning({ id: messages.id, createdAt: messages.createdAt });
    return saved;
  }

  list() {
    return this.db.select().from(messages).orderBy(desc(messages.createdAt)).limit(500);
  }

  async setRead(id: string, read: boolean) {
    await this.db.update(messages).set({ read }).where(eq(messages.id, id));
  }

  async remove(id: string) {
    await this.db.delete(messages).where(eq(messages.id, id));
  }
}
