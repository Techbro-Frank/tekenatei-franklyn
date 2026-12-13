import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './db/database.module.js';
import { MessagesModule } from './messages/messages.module.js';
import { SpacesModule } from './spaces/spaces.module.js';

@Module({
  imports: [DatabaseModule, AuthModule, MessagesModule, SpacesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
