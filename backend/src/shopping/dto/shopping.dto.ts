import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Matches, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export const PRIORITIES = ['low', 'medium', 'high'] as const;

class ItemFields {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 60) category?: string;
  @IsOptional() @IsInt() @Min(1) @Max(999) quantity?: number;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(1e12) price?: number | null;
  @IsOptional() @IsString() @Matches(/^[A-Z]{3}$/) currency?: string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(40) size?: string | null;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(2000) @Matches(/^https?:\/\//, { message: 'Links must start with http:// or https://' }) url?: string | null;
  @IsOptional() @IsString() @MaxLength(300) @Matches(/^images\//) imagePath?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) @Matches(/^https:\/\//) imageUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) notes?: string | null;
  @IsOptional() @IsIn(PRIORITIES) priority?: string;
}

export class CreateItemDto extends ItemFields {
  @Transform(trim) @IsString() @Length(1, 160) name!: string;
}

export class UpdateItemDto extends ItemFields {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 160) name?: string;
}

export class BuyDto {
  /** +1 = bought one more, -1 = undo one. */
  @IsInt() @IsIn([1, -1]) count!: number;
}
