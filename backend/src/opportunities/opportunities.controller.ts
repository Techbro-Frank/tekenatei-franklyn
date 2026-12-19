import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateOpportunityDto, ImportOpportunitiesDto, UpdateOpportunityDto } from './opportunities.dto.js';
import { OpportunitiesService } from './opportunities.service.js';

const uuid = new ParseUUIDPipe();

/** Events, scholarships, grants and programmes to track. Owner only. */
@Controller('opportunities')
@UseGuards(SessionGuard)
export class OpportunitiesController {
  constructor(private readonly opportunities: OpportunitiesService) {}

  @Get()
  async list() {
    return { opportunities: await this.opportunities.list() };
  }

  @Post()
  async create(@Body() dto: CreateOpportunityDto) {
    return { opportunity: await this.opportunities.create(dto) };
  }

  @Post('import')
  import(@Body() dto: ImportOpportunitiesDto) {
    return this.opportunities.import(dto.rows);
  }

  @Post(':id/next-year')
  async copy(@Param('id', uuid) id: string) {
    return { opportunity: await this.opportunities.copyToNextYear(id) };
  }

  @Patch(':id')
  async update(@Param('id', uuid) id: string, @Body() dto: UpdateOpportunityDto) {
    return { opportunity: await this.opportunities.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', uuid) id: string) {
    await this.opportunities.remove(id);
    return { ok: true };
  }
}
