import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateVentureDto, UpdateVentureDto } from './ventures.dto.js';
import { VenturesService } from './ventures.service.js';

const uuid = new ParseUUIDPipe();

/** Franklyn Group and its companies. Owner only. */
@Controller('ventures')
@UseGuards(SessionGuard)
export class VenturesController {
  constructor(private readonly ventures: VenturesService) {}

  @Get()
  async list() {
    return { ventures: await this.ventures.list() };
  }

  @Post()
  async create(@Body() dto: CreateVentureDto) {
    return { venture: await this.ventures.create(dto) };
  }

  @Patch(':id')
  async update(@Param('id', uuid) id: string, @Body() dto: UpdateVentureDto) {
    return { venture: await this.ventures.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', uuid) id: string) {
    await this.ventures.remove(id);
    return { ok: true };
  }
}
