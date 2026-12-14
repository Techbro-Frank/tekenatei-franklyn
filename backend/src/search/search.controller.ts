import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { SessionGuard } from '../auth/session.guard.js';
import { SearchService } from './search.service.js';

class SearchQuery {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  q!: string;
}

@Controller('search')
@UseGuards(SessionGuard)
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  async search(@Query() query: SearchQuery) {
    return { results: await this.searchService.search(query.q) };
  }
}
