import { Module } from '@nestjs/common';
import { MessagesController } from './messages.controller.js';
import { MessagesService } from './messages.service.js';
import { DigestModule } from '../digest/digest.module.js';

/** Groups everything about contact messages into one feature. */
@Module({
  imports: [DigestModule],
  controllers: [MessagesController],
  providers: [MessagesService],
})
export class MessagesModule {}
