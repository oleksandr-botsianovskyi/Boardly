import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { BoardAccessService } from '../board/board-access.service.js';

@Injectable()
export class ColumnAccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly board: BoardAccessService,
  ) {}

  async findAccessibleColumn(
    userId: string,
    boardId: string,
    columnId: string,
  ) {
    await this.board.findAccessibleBoard(userId, boardId);

    const column = await this.prisma.client.column.findFirst({
      where: { id: columnId, boardId },
    });

    if (!column) {
      throw new NotFoundException('Column not found');
    }

    return column;
  }
}
