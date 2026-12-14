import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const CURRENCIES = ['NGN', 'AED', 'USD', 'CNY', 'EUR', 'GBP'] as const;
export const COLORS = ['blue', 'orange', 'aqua', 'yellow', 'magenta', 'green', 'violet', 'red', 'gray'] as const;

class ExpenseFields {
  @IsOptional() @IsIn(CURRENCIES) currency?: string;
  @IsOptional() @IsUUID() categoryId?: string | null;
  @IsOptional() @IsUUID() personId?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) note?: string | null;
}

export class CreateExpenseDto extends ExpenseFields {
  @Transform(trim) @IsString() @Length(1, 160) item!: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(1e11) amount!: number;
  @IsString() @Matches(DAY) day!: string;
}

export class UpdateExpenseDto extends ExpenseFields {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 160) item?: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(1e11) amount?: number;
  @IsOptional() @IsString() @Matches(DAY) day?: string;
}

export class ExpensesQuery {
  @IsString() @Matches(DAY) from!: string;
  @IsString() @Matches(DAY) to!: string;
}

export class CategoryDto {
  @Transform(trim) @IsString() @Length(1, 40) name!: string;
  @IsOptional() @IsIn(COLORS) color?: string;
}

export class UpdateCategoryDto {
  @IsOptional() @Transform(trim) @IsString() @Length(1, 40) name?: string;
  @IsOptional() @IsIn(COLORS) color?: string;
  @IsOptional() @IsInt() @Min(0) @Max(1000) position?: number;
}
