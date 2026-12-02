import { Injectable } from '@nestjs/common';
import { BoardAccessService } from './board-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBoardDto } from './dto/create-board.dto.js';
import { UpdateBoardDto } from './dto/update-board.dto.js';

@Injectable()
export class BoardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boardAccessService: BoardAccessService,
  ) {}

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
    return this.boardAccessService.findAccessibleBoard(ownerId, boardId);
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
