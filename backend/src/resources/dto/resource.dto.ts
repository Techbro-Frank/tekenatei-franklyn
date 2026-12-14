import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export const RESOURCE_KINDS = ['article', 'video', 'course', 'book', 'document', 'link'] as const;
export const RESOURCE_STATUSES = ['want', 'active', 'done'] as const;

/** Fields shared by create and update. All optional here; create requires a title. */
class ResourceFields {
  @IsOptional() @IsUUID() spaceId?: string | null;
  @IsOptional() @IsUUID() folderId?: string | null;
  @IsOptional() @IsIn(RESOURCE_KINDS) kind?: string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(2000) @Matches(/^https?:\/\//, { message: 'Links must start with http:// or https://' }) url?: string | null;
  @IsOptional() @IsString() @MaxLength(300) @Matches(/^(images|documents)\//) filePath?: string | null;
  @IsOptional() @IsString() @MaxLength(200) fileName?: string | null;
  @IsOptional() @IsInt() @Min(0) fileSize?: number | null;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(1000) description?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) @Matches(/^https:\/\//) image?: string | null;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(120) siteName?: string | null;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(200) author?: string | null;
  @IsOptional() @IsIn(RESOURCE_STATUSES) status?: string;
  @IsOptional() @IsInt() @Min(0) @Max(100) progress?: number;
  @IsOptional() @IsString() @MaxLength(20000) notes?: string | null;
  @IsOptional() @IsUUID() goalId?: string | null;
}

export class CreateResourceDto extends ResourceFields {
  @Transform(trim) @IsString() @Length(1, 300) title!: string;
}

export class UpdateResourceDto extends ResourceFields {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 300) title?: string;
}

export class ListResourcesQuery {
  @IsOptional() @IsUUID() spaceId?: string;
  @IsOptional() @IsUUID() folderId?: string;
}
