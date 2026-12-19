import { Module } from '@nestjs/common';
import { VenturesController } from './ventures.controller.js';
import { VenturesService } from './ventures.service.js';

@Module({ controllers: [VenturesController], providers: [VenturesService] })
export class VenturesModule {}
