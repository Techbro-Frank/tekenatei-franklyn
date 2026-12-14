import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './db/database.module.js';
import { MessagesModule } from './messages/messages.module.js';
import { SpacesModule } from './spaces/spaces.module.js';
import { FilesModule } from './files/files.module.js';
import { ResourcesModule } from './resources/resources.module.js';
import { ShoppingModule } from './shopping/shopping.module.js';
import { NotesModule } from './notes/notes.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { GoalsModule } from './goals/goals.module.js';
import { LogModule } from './log/log.module.js';

@Module({
  imports: [DatabaseModule, AuthModule, MessagesModule, SpacesModule, FilesModule, ResourcesModule, ShoppingModule, NotesModule, TasksModule, GoalsModule, LogModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
