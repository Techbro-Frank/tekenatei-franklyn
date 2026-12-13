import { Inject, Injectable } from '@nestjs/common';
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
}
