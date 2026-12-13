import { Module } from '@nestjs/common';
import { SpacesController } from './spaces.controller.js';
import { SpacesService } from './spaces.service.js';

/** Spaces (the big areas) and the folders inside them. */
@Module({
  controllers: [SpacesController],
  providers: [SpacesService],
})
export class SpacesModule {}
