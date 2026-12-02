import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BoardAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async findAccessibleBoard(userId: string, boardId: string) {
    const board = await this.prisma.client.board.findFirst({
      where: { id: boardId, ownerId: userId },
    });

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    return board;
  }
}
