import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';
import { SPACE_COLORS, SPACE_ICONS } from '../spaces.constants.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateSpaceDto {
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  name!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsIn(SPACE_ICONS)
  icon?: string;

  @IsOptional()
  @IsIn(SPACE_COLORS)
  color?: string;
}

export class UpdateSpaceDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  name?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsIn(SPACE_ICONS)
  icon?: string;

  @IsOptional()
  @IsIn(SPACE_COLORS)
  color?: string;
}

export class ReorderSpacesDto {
  @IsUUID('all', { each: true })
  ids!: string[];
}

export class CreateFolderDto {
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  name!: string;

  /** Leave out (or null) for a top-level folder. */
  @IsOptional()
  @IsUUID()
  parentId?: string | null;
}

export class UpdateFolderDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  name?: string;

  /** Move the folder: another folder's id in the same space, or null for top level. */
  @IsOptional()
  @IsUUID()
  parentId?: string | null;
}
