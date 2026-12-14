import { Module } from '@nestjs/common';
import { GoalsModule } from '../goals/goals.module.js';
import { LogModule } from '../log/log.module.js';
import { CronController, EmailController } from './digest.controller.js';
import { DigestService } from './digest.service.js';

@Module({ imports: [GoalsModule, LogModule], controllers: [CronController, EmailController], providers: [DigestService], exports: [DigestService] })
export class DigestModule {}
