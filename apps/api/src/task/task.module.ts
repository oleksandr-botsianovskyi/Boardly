import { Module } from '@nestjs/common';
import { TaskService } from './task.service.js';
import { TaskController } from './task.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ColumnAccessModule } from '../column/column-access.module.js';

@Module({
  controllers: [TaskController],
  providers: [TaskService],
  imports: [PrismaModule, ColumnAccessModule],
})
export class TaskModule {}
