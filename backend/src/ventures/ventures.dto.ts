import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const trimList = ({ value }: { value: unknown }) => (Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? v.trim() : v)).filter(Boolean) : value);
export const KINDS = ['group', 'company', 'product', 'brand'] as const;
export const STAGES = ['idea', 'planning', 'building', 'launched'] as const;

class VentureFields {
  @IsOptional() @IsUUID() parentId?: string | null;
  @IsOptional() @IsBoolean() nameTbd?: boolean;
  @IsOptional() @IsIn(KINDS) kind?: string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(200) tagline?: string | null;
  @IsOptional() @IsString() @MaxLength(5000) description?: string | null;
  @IsOptional() @IsIn(STAGES) status?: string;
  @IsOptional() @IsString() @Length(1, 20) color?: string;
  @IsOptional() @IsString() @Length(1, 30) icon?: string;
  @IsOptional() @Transform(trimList) @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) @MaxLength(120, { each: true }) services?: string[];
  @IsOptional() @IsUUID() spaceId?: string | null;
  @IsOptional() @IsInt() @Min(0) @Max(1000) position?: number;
}

export class CreateVentureDto extends VentureFields {
  @Transform(trim) @IsString() @Length(1, 120) name!: string;
}

export class UpdateVentureDto extends VentureFields {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 120) name?: string;
}
