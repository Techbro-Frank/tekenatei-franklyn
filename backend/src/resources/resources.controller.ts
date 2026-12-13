import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateResourceDto, ListResourcesQuery, UpdateResourceDto } from './dto/resource.dto.js';
import { linkPreview } from './preview.js';
import { ResourcesService } from './resources.service.js';

const uuid = new ParseUUIDPipe();

/** The Library. Owner only. */
@Controller('resources')
@UseGuards(SessionGuard)
export class ResourcesController {
  constructor(private readonly resources: ResourcesService) {}

  @Get()
  async list(@Query() q: ListResourcesQuery) {
    return { resources: await this.resources.list(q) };
  }

  // GET /resources/preview?url=...  →  title, description and picture for a link
  @Get('preview')
  async preview(@Query('url') url: string) {
    return { preview: await linkPreview(url ?? '') };
  }

  @Post()
  async create(@Body() dto: CreateResourceDto) {
    return { resource: await this.resources.create(dto) };
  }

  @Patch(':id')
  async update(@Param('id', uuid) id: string, @Body() dto: UpdateResourceDto) {
    return { resource: await this.resources.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', uuid) id: string) {
    await this.resources.remove(id);
    return { ok: true };
  }
}
