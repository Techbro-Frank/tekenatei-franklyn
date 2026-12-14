import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateTaskDto, ListTasksQuery, PersonDto, UpdatePersonDto, UpdateTaskDto } from './tasks.dto.js';
import { TasksService } from './tasks.service.js';

const uuid = new ParseUUIDPipe();

/** Tasks, calendar events and the people they're for. Owner only. */
@Controller()
@UseGuards(SessionGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get('people')
  async people() {
    return { people: await this.tasks.people() };
  }

  @Post('people')
  async addPerson(@Body() dto: PersonDto) {
    return { person: await this.tasks.addPerson(dto) };
  }

  @Patch('people/:id')
  async updatePerson(@Param('id', uuid) id: string, @Body() dto: UpdatePersonDto) {
    return { person: await this.tasks.updatePerson(id, dto) };
  }

  @Delete('people/:id')
  async removePerson(@Param('id', uuid) id: string) {
    await this.tasks.removePerson(id);
    return { ok: true };
  }

  @Get('tasks')
  async list(@Query() q: ListTasksQuery) {
    return { tasks: await this.tasks.list(q) };
  }

  @Post('tasks')
  async create(@Body() dto: CreateTaskDto) {
    return { task: await this.tasks.create(dto) };
  }

  @Patch('tasks/:id')
  async update(@Param('id', uuid) id: string, @Body() dto: UpdateTaskDto) {
    return { task: await this.tasks.update(id, dto) };
  }

  @Delete('tasks/:id')
  async remove(@Param('id', uuid) id: string) {
    await this.tasks.remove(id);
    return { ok: true };
  }
}
