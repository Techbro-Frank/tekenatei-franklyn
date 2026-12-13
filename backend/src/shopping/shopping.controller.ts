import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { BuyDto, CreateItemDto, UpdateItemDto } from './dto/shopping.dto.js';
import { ShoppingService } from './shopping.service.js';

const uuid = new ParseUUIDPipe();

/** The shopping list. Owner only. */
@Controller('shopping')
@UseGuards(SessionGuard)
export class ShoppingController {
  constructor(private readonly shopping: ShoppingService) {}

  @Get()
  async list() {
    return { items: await this.shopping.list() };
  }

  @Post()
  async create(@Body() dto: CreateItemDto) {
    return { item: await this.shopping.create(dto) };
  }

  @Patch(':id')
  async update(@Param('id', uuid) id: string, @Body() dto: UpdateItemDto) {
    return { item: await this.shopping.update(id, dto) };
  }

  // POST /shopping/:id/buy {count: 1}  →  bought one more
  @Post(':id/buy')
  @HttpCode(200)
  async buy(@Param('id', uuid) id: string, @Body() dto: BuyDto) {
    return { item: await this.shopping.buy(id, dto.count) };
  }

  @Delete(':id')
  async remove(@Param('id', uuid) id: string) {
    await this.shopping.remove(id);
    return { ok: true };
  }
}
