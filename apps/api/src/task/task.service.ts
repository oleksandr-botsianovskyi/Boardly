import { Injectable } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ColumnAccessService } from '../column/column-access.service.js';

@Injectable()
export class TaskService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly columnAccessService: ColumnAccessService,
  ) {}

  async create(
    ownerId: string,
    boardId: string,
    columnId: string,
    dto: CreateTaskDto,
  ) {
    await this.columnAccessService.findAccessibleColumn(
      ownerId,
      boardId,
      columnId,
    );

    const lastTask = await this.prisma.client.task.findFirst({
      where: { columnId },
      orderBy: { position: 'desc' },
      select: { position: true },
    });

    return this.prisma.client.task.create({
      data: {
        createdById: ownerId,
        title: dto.title,
        description: dto.description,
        columnId,
        position: (lastTask?.position ?? -1) + 1,
      },
    });
  }
}
