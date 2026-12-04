import { Injectable, NotFoundException } from '@nestjs/common';
import { BoardAccessService } from '../board/board-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateColumnDto } from './dto/create-column.dto.js';
import { UpdateColumnDto } from './dto/update-column.dto.js';

@Injectable()
export class ColumnService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boardAccessService: BoardAccessService,
  ) {}

  async create(ownerId: string, boardId: string, dto: CreateColumnDto) {
    await this.boardAccessService.findAccessibleBoard(ownerId, boardId);

    const lastColumn = await this.prisma.client.column.findFirst({
      where: { boardId },
      orderBy: { position: 'desc' },
      select: { position: true },
    });

    return this.prisma.client.column.create({
      data: {
        createdById: ownerId,
        title: dto.title,
        boardId,
        position: (lastColumn?.position ?? -1) + 1,
      },
    });
  }

  async findAll(ownerId: string, boardId: string) {
    await this.boardAccessService.findAccessibleBoard(ownerId, boardId);

    return this.prisma.client.column.findMany({
      where: { boardId },
      orderBy: { position: 'asc' },
    });
  }

  async findOne(ownerId: string, boardId: string, columnId: string) {
    await this.boardAccessService.findAccessibleBoard(ownerId, boardId);

    const column = await this.prisma.client.column.findFirst({
      where: { id: columnId, boardId },
    });

    if (!column) {
      throw new NotFoundException('Column not found');
    }

    return column;
  }

  async update(
    ownerId: string,
    boardId: string,
    columnId: string,
    dto: UpdateColumnDto,
  ) {
    await this.findOne(ownerId, boardId, columnId);

    return this.prisma.client.column.update({
      where: { id: columnId },
      data: { title: dto.title },
    });
  }

  async remove(ownerId: string, boardId: string, columnId: string) {
    await this.findOne(ownerId, boardId, columnId);

    await this.prisma.client.column.delete({
      where: { id: columnId },
    });
  }
}
