import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDate, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

class GoalFields {
  @IsOptional() @Transform(trim) @IsString() @MaxLength(5000) description?: string | null;
  @IsOptional() @IsUUID() spaceId?: string | null;
  @IsOptional() @IsIn(['high', 'medium', 'low']) priority?: string;
  @IsOptional() @IsIn(['active', 'achieved', 'dropped']) status?: string;
  @IsOptional() @IsInt() @Min(0) @Max(100) progress?: number;
  @IsOptional() @Type(() => Date) @IsDate() targetDate?: Date | null;
}

export class CreateGoalDto extends GoalFields {
  @Transform(trim) @IsString() @Length(1, 200) title!: string;
  @IsInt() @Min(2000) @Max(2200) year!: number;
}

export class UpdateGoalDto extends GoalFields {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 200) title?: string;
  @IsOptional() @IsInt() @Min(2000) @Max(2200) year?: number;
}

export class GoalsQuery {
  @IsOptional() @Type(() => Number) @IsInt() year?: number;
}

export class MilestoneDto {
  @Transform(trim) @IsString() @Length(1, 200) title!: string;
}

export class UpdateMilestoneDto {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 200) title?: string;
  @IsOptional() @IsBoolean() done?: boolean;
}
