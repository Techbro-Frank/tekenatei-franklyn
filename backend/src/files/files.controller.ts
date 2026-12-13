import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsInt, IsString, Length, Min } from 'class-validator';
import { SessionGuard } from '../auth/session.guard.js';
import { FILE_KINDS, type FileKind, FilesService } from './files.service.js';

class UploadRequestDto {
  @IsIn(Object.keys(FILE_KINDS))
  kind!: FileKind;

  @IsString()
  @Length(1, 200)
  name!: string;

  @IsString()
  @Length(1, 120)
  type!: string;

  @IsInt()
  @Min(1)
  size!: number;
}

@Controller('files')
@UseGuards(SessionGuard)
export class FilesController {
  constructor(private readonly files: FilesService) {}

  // POST /files/upload  →  a one-time link the browser uploads the file to
  @Post('upload')
  upload(@Body() dto: UploadRequestDto) {
    return this.files.uploadUrl(dto.kind, dto.name, dto.type, dto.size);
  }
}
