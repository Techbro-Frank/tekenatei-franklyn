import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDate, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';
import { REPEATS } from './recurrence.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export const PERSON_COLORS = ['blue', 'emerald', 'amber', 'rose', 'violet', 'cyan', 'orange', 'slate'] as const;

class TaskFields {
  @IsOptional() @IsIn(['task', 'event']) kind?: string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(10000) description?: string | null;
  @IsOptional() @IsUUID() personId?: string | null;
  @IsOptional() @IsUUID() spaceId?: string | null;
  @IsOptional() @IsIn(['low', 'medium', 'high']) priority?: string;
  @IsOptional() @IsIn(['todo', 'active', 'done']) status?: string;
  @IsOptional() @Type(() => Date) @IsDate() startAt?: Date | null;
  @IsOptional() @Type(() => Date) @IsDate() endAt?: Date | null;
  @IsOptional() @IsBoolean() allDay?: boolean;
  @IsOptional() @IsIn(REPEATS) repeat?: string;
  @IsOptional() @Type(() => Date) @IsDate() repeatUntil?: Date | null;
  @IsOptional() @IsInt() @Min(0) @Max(60 * 24 * 7) remindMinutes?: number | null;
  @IsOptional() @IsUUID() goalId?: string | null;
}

export class CreateTaskDto extends TaskFields {
  @Transform(trim) @IsString() @Length(1, 300) title!: string;
}

export class UpdateTaskDto extends TaskFields {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 300) title?: string;
}

export class ListTasksQuery {
  /** Calendar range: items starting in [from, to), plus repeating items that reach into it. */
  @IsOptional() @Type(() => Date) @IsDate() from?: Date;
  @IsOptional() @Type(() => Date) @IsDate() to?: Date;
  @IsOptional() @IsUUID() spaceId?: string;
  @IsOptional() @IsUUID() goalId?: string;
}

export class PersonDto {
  @Transform(trim) @IsString() @Length(1, 60) name!: string;
  @IsOptional() @IsIn(PERSON_COLORS) color?: string;
}

export class UpdatePersonDto {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 60) name?: string;
  @IsOptional() @IsIn(PERSON_COLORS) color?: string;
}

