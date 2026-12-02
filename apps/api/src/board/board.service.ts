import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBoardDto } from './dto/create-board.dto.js';
import { UpdateBoardDto } from './dto/update-board.dto.js';

@Injectable()
export class BoardService {
  constructor(private readonly prisma: PrismaService) {}

  async create(ownerId: string, dto: CreateBoardDto) {
    return this.prisma.client.board.create({
      data: {
        title: dto.title,
        ownerId,
      },
    });
  }

  async findAll(ownerId: string) {
    return this.prisma.client.board.findMany({
      where: { ownerId },
    });
  }

  async findOne(ownerId: string, boardId: string) {
    const board = await this.prisma.client.board.findFirst({
      where: { id: boardId, ownerId },
    });

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    return board;
  }

  async update(ownerId: string, boardId: string, dto: UpdateBoardDto) {
    await this.findOne(ownerId, boardId);

    return this.prisma.client.board.update({
      where: { id: boardId },
      data: dto,
    });
  }

  async remove(ownerId: string, boardId: string) {
    await this.findOne(ownerId, boardId);

    await this.prisma.client.board.delete({
      where: { id: boardId },
    });
  }
}
