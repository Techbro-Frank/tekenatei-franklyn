import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/** The topics the website's contact form offers. Keep in sync with lib/content/services.ts. */
export const TOPICS = [
  'Business opportunity',
  'Collaboration',
  'Consulting',
  'One-time project',
  'Speaking / media',
  'Something else',
] as const;

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/**
 * A DTO (Data Transfer Object) describes the shape of data a request must send.
 * The ValidationPipe in main.ts checks every request against these rules and
 * rejects it with a 400 error before it ever reaches the controller.
 */
export class CreateMessageDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @Transform(trim)
  @IsEmail()
  @MaxLength(200)
  email!: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(160)
  organisation?: string;

  @IsIn(TOPICS)
  topic!: (typeof TOPICS)[number];

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  body!: string;
}
