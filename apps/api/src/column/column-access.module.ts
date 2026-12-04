import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ColumnAccessService } from './column-access.service.js';
import { BoardAccessModule } from '../board/board-access.module.js';

@Module({
  imports: [PrismaModule, BoardAccessModule],
  providers: [ColumnAccessService],
  exports: [ColumnAccessService],
})
export class ColumnAccessModule {}
