import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateFolderDto, CreateSpaceDto, ReorderSpacesDto, UpdateFolderDto, UpdateSpaceDto } from './dto/space.dto.js';
import { SpacesService } from './spaces.service.js';

const uuid = new ParseUUIDPipe();

/** Spaces and their folders. Everything here is owner only. */
@Controller()
@UseGuards(SessionGuard)
export class SpacesController {
  constructor(private readonly spaces: SpacesService) {}

  @Get('spaces')
  async list() {
    return { spaces: await this.spaces.list() };
  }

  @Post('spaces')
  async create(@Body() dto: CreateSpaceDto) {
    return { space: await this.spaces.create(dto) };
  }

  // POST /spaces/starter  →  add the suggested spaces (only when there are none)
  @Post('spaces/starter')
  async starter() {
    return { spaces: await this.spaces.addStarter() };
  }

  @Post('spaces/reorder')
  @HttpCode(200)
  async reorder(@Body() dto: ReorderSpacesDto) {
    await this.spaces.reorder(dto.ids);
    return { ok: true };
  }

  @Get('spaces/:id')
  get(@Param('id', uuid) id: string) {
    return this.spaces.get(id);
  }

  @Patch('spaces/:id')
  async update(@Param('id', uuid) id: string, @Body() dto: UpdateSpaceDto) {
    return { space: await this.spaces.update(id, dto) };
  }

  @Delete('spaces/:id')
  async remove(@Param('id', uuid) id: string) {
    await this.spaces.remove(id);
    return { ok: true };
  }

  @Post('spaces/:id/folders')
  async createFolder(@Param('id', uuid) id: string, @Body() dto: CreateFolderDto) {
    return { folder: await this.spaces.createFolder(id, dto) };
  }

  @Patch('folders/:id')
  async updateFolder(@Param('id', uuid) id: string, @Body() dto: UpdateFolderDto) {
    return { folder: await this.spaces.updateFolder(id, dto) };
  }

  @Delete('folders/:id')
  async removeFolder(@Param('id', uuid) id: string) {
    await this.spaces.removeFolder(id);
    return { ok: true };
  }
}
