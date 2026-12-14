import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { ListNotesQuery, NoteDto, NotepadDto } from './notes.dto.js';
import { NotesService } from './notes.service.js';

const uuid = new ParseUUIDPipe();

/** Notes and the quick notepad. Owner only. */
@Controller('notes')
@UseGuards(SessionGuard)
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get()
  async list(@Query() q: ListNotesQuery) {
    return { notes: await this.notes.list(q) };
  }

  // The notepad routes come before :id so "notepad" isn't read as an id.
  @Get('notepad')
  async notepad() {
    return { notepad: await this.notes.notepad() };
  }

  @Put('notepad')
  async saveNotepad(@Body() dto: NotepadDto) {
    return { notepad: await this.notes.saveNotepad(dto.content) };
  }

  @Get(':id')
  async get(@Param('id', uuid) id: string) {
    return { note: await this.notes.get(id) };
  }

  @Post()
  async create(@Body() dto: NoteDto) {
    return { note: await this.notes.create(dto) };
  }

  @Patch(':id')
  async update(@Param('id', uuid) id: string, @Body() dto: NoteDto) {
    return { note: await this.notes.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', uuid) id: string) {
    await this.notes.remove(id);
    return { ok: true };
  }
}
