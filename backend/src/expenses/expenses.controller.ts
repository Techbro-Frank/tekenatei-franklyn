import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { CategoryDto, CreateExpenseDto, ExpensesQuery, UpdateCategoryDto, UpdateExpenseDto } from './expenses.dto.js';
import { ExpensesService } from './expenses.service.js';

const uuid = new ParseUUIDPipe();

/** Expense tracking. Owner only. */
@Controller()
@UseGuards(SessionGuard)
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get('expenses')
  async list(@Query() q: ExpensesQuery) {
    return { expenses: await this.expenses.list(q) };
  }

  @Get('expenses/summary')
  summary() {
    return this.expenses.summary();
  }

  @Post('expenses')
  async create(@Body() dto: CreateExpenseDto) {
    return { expense: await this.expenses.create(dto) };
  }

  @Patch('expenses/:id')
  async update(@Param('id', uuid) id: string, @Body() dto: UpdateExpenseDto) {
    return { expense: await this.expenses.update(id, dto) };
  }

  @Delete('expenses/:id')
  async remove(@Param('id', uuid) id: string) {
    await this.expenses.remove(id);
    return { ok: true };
  }

  @Get('expense-categories')
  async categories() {
    return { categories: await this.expenses.categories() };
  }

  @Post('expense-categories')
  async addCategory(@Body() dto: CategoryDto) {
    return { category: await this.expenses.addCategory(dto) };
  }

  @Patch('expense-categories/:id')
  async updateCategory(@Param('id', uuid) id: string, @Body() dto: UpdateCategoryDto) {
    return { category: await this.expenses.updateCategory(id, dto) };
  }

  @Delete('expense-categories/:id')
  async removeCategory(@Param('id', uuid) id: string) {
    await this.expenses.removeCategory(id);
    return { ok: true };
  }
}
