import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { BoardAccessService } from './board-access.service.js';

@Module({
  imports: [PrismaModule],
  providers: [BoardAccessService],
  exports: [BoardAccessService],
})
export class BoardAccessModule {}
