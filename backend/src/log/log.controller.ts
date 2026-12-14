import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';
import { SessionGuard } from '../auth/session.guard.js';
import { LogService } from './log.service.js';

class DayDto {
  @IsOptional() @IsString() @MaxLength(20000) reflection?: string;
  @IsOptional() @IsInt() @Min(1) @Max(5) mood?: number | null;
}

class EntryDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 2000)
  text!: string;
}

/** The daily log. Days are local dates: YYYY-MM-DD. Owner only. */
@Controller('log')
@UseGuards(SessionGuard)
export class LogController {
  constructor(private readonly log: LogService) {}

  // GET /log?from=2026-12-01&to=2026-12-14
  @Get()
  async range(@Query('from') from: string, @Query('to') to: string) {
    return { days: await this.log.range(from ?? '', to ?? '') };
  }

  // GET /log/summary  →  streaks and activity per day (heatmap)
  @Get('summary')
  summary() {
    return this.log.summary();
  }

  @Put('days/:day')
  async saveDay(@Param('day') day: string, @Body() dto: DayDto) {
    return { day: await this.log.saveDay(day, dto.reflection, dto.mood) };
  }

  @Post('days/:day/entries')
  async addEntry(@Param('day') day: string, @Body() dto: EntryDto) {
    return { entry: await this.log.addEntry(day, dto.text) };
  }

  @Delete('entries/:id')
  async removeEntry(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.log.removeEntry(id);
    return { ok: true };
  }
}
