import { Module } from '@nestjs/common';
import { ColumnService } from './column.service.js';
import { ColumnController } from './column.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { BoardAccessModule } from '../board/board-access.module.js';

@Module({
  controllers: [ColumnController],
  providers: [ColumnService],
  imports: [PrismaModule, BoardAccessModule],
})
export class ColumnModule {}
