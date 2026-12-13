import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { MessagesService } from './messages.service.js';

/** The controller receives requests on /messages and hands them to the service. */
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  // POST /messages  →  save a contact-form message
  @Post()
  @HttpCode(201)
  async create(@Body() dto: CreateMessageDto) {
    const saved = await this.messagesService.create(dto);
    return { ok: true, id: saved.id };
  }
}
