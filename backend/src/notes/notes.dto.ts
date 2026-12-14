import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class NoteDto {
  @IsOptional() @Transform(trim) @IsString() @MaxLength(300) title?: string;
  /** Editor HTML. */
  @IsOptional() @IsString() @MaxLength(1_500_000) content?: string;
  /** Plain text of the content, for search and previews. */
  @IsOptional() @IsString() @MaxLength(500_000) text?: string;
  @IsOptional() @IsBoolean() pinned?: boolean;
  @IsOptional() @IsUUID() spaceId?: string | null;
  @IsOptional() @IsUUID() folderId?: string | null;
}

export class NotepadDto {
  @IsString() @MaxLength(500_000) content!: string;
}

export class ListNotesQuery {
  @IsOptional() @IsUUID() spaceId?: string;
}
