import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';
import { MessagesService } from './messages.service.js';
import { DigestService } from '../digest/digest.service.js';

/** The controller receives requests on /messages and hands them to the service. */
@Controller('messages')
export class MessagesController {
  constructor(
    private readonly messagesService: MessagesService,
    private readonly digest: DigestService,
  ) {}

  // POST /messages  →  save a contact-form message (public)
  @Post()
  @HttpCode(201)
  async create(@Body() dto: CreateMessageDto) {
    const saved = await this.messagesService.create(dto);
    // Email the owner too (if email is set up). A failure never loses the message.
    await this.digest.newMessage({ name: dto.name, email: dto.email, topic: dto.topic, body: dto.body, organisation: dto.organisation });
    return { ok: true, id: saved.id };
  }

  // GET /messages  →  the Office inbox, newest first (owner only)
  @Get()
  @UseGuards(SessionGuard)
  async list() {
    return { messages: await this.messagesService.list() };
  }

  // PATCH /messages/:id  →  mark read or unread (owner only)
  @Patch(':id')
  @UseGuards(SessionGuard)
  async update(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateMessageDto) {
    await this.messagesService.setRead(id, dto.read);
    return { ok: true };
  }

  // DELETE /messages/:id  (owner only)
  @Delete(':id')
  @UseGuards(SessionGuard)
  async remove(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.messagesService.remove(id);
    return { ok: true };
  }
}
