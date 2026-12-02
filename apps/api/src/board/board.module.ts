import { Module } from '@nestjs/common';
import { BoardService } from './board.service.js';
import { BoardController } from './board.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { BoardAccessModule } from './board-access.module.js';

@Module({
  controllers: [BoardController],
  providers: [BoardService],
  imports: [PrismaModule, AuthModule, BoardAccessModule],
})
export class BoardModule {}
