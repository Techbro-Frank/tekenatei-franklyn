import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, Length, Matches, MaxLength, ValidateNested } from 'class-validator';

const clean = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const v = value.trim();
  return v === '' || v === '—' || v === '-' ? null : v;
};
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const DATE_STATUSES = ['confirmed', 'expected', 'tbc', 'rolling'] as const;
export const FITS = ['very_high', 'high', 'medium', 'low'] as const;
export const STATUSES = ['not_started', 'interested', 'preparing', 'applied', 'registered', 'attended', 'won', 'unsuccessful', 'skipped'] as const;

class Fields {
  @IsOptional() @Transform(clean) @IsString() @MaxLength(20) code?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(80) category?: string;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(120) type?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(300) organiser?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(300) location?: string | null;
  @IsOptional() @Transform(clean) @IsString() @Matches(DAY) startDate?: string | null;
  @IsOptional() @Transform(clean) @IsString() @Matches(DAY) endDate?: string | null;
  @IsOptional() @Transform(clean) @IsString() @Matches(DAY) deadline?: string | null;
  @IsOptional() @IsIn(DATE_STATUSES) dateStatus?: string;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(5000) description?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(2000) benefit?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(1000) cost?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(5000) eligibility?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(100) students?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(100) graduates?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(100) region?: string | null;
  @IsOptional() @IsIn(FITS) fit?: string;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(5000) fitNote?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(5000) projectIdeas?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(5000) nextAction?: string | null;
  @IsOptional() @Transform(clean) @IsString() @MaxLength(2000) @Matches(/^https?:\/\//, { message: 'Links must start with http:// or https://' }) link?: string | null;
  @IsOptional() @IsIn(STATUSES) status?: string;
  @IsOptional() @IsString() @MaxLength(20000) notes?: string | null;
}

export class CreateOpportunityDto extends Fields {
  @Transform(clean) @IsString() @Length(1, 300) name!: string;
}

export class UpdateOpportunityDto extends Fields {
  @IsOptional() @Transform(clean) @IsString() @Length(1, 300) name?: string;
}

export class ImportOpportunitiesDto {
  @IsArray() @ArrayMaxSize(1000) @ValidateNested({ each: true }) @Type(() => CreateOpportunityDto) rows!: CreateOpportunityDto[];
}
