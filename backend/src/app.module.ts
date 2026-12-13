import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './db/database.module.js';
import { MessagesModule } from './messages/messages.module.js';

@Module({
  imports: [DatabaseModule, MessagesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
