import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateGoalDto, GoalsQuery, MilestoneDto, UpdateGoalDto, UpdateMilestoneDto } from './goals.dto.js';
import { GoalsService } from './goals.service.js';

const uuid = new ParseUUIDPipe();

/** Yearly goals and their milestones. Owner only. */
@Controller()
@UseGuards(SessionGuard)
export class GoalsController {
  constructor(private readonly goals: GoalsService) {}

  @Get('goals')
  async list(@Query() q: GoalsQuery) {
    const [goals, years] = await Promise.all([this.goals.list(q.year), this.goals.years()]);
    return { goals, years };
  }

  @Get('goals/:id')
  async get(@Param('id', uuid) id: string) {
    return { goal: await this.goals.get(id) };
  }

  @Post('goals')
  async create(@Body() dto: CreateGoalDto) {
    return { goal: await this.goals.create(dto) };
  }

  @Patch('goals/:id')
  async update(@Param('id', uuid) id: string, @Body() dto: UpdateGoalDto) {
    return { goal: await this.goals.update(id, dto) };
  }

  @Delete('goals/:id')
  async remove(@Param('id', uuid) id: string) {
    await this.goals.remove(id);
    return { ok: true };
  }

  @Post('goals/:id/milestones')
  async addMilestone(@Param('id', uuid) id: string, @Body() dto: MilestoneDto) {
    return { goal: await this.goals.addMilestone(id, dto) };
  }

  @Patch('milestones/:id')
  async updateMilestone(@Param('id', uuid) id: string, @Body() dto: UpdateMilestoneDto) {
    return { goal: await this.goals.updateMilestone(id, dto) };
  }

  @Delete('milestones/:id')
  async removeMilestone(@Param('id', uuid) id: string) {
    return { goal: await this.goals.removeMilestone(id) };
  }
}
