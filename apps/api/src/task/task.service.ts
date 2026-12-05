import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ColumnAccessService } from '../column/column-access.service.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';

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

  async findAll(ownerId: string, boardId: string, columnId: string) {
    await this.columnAccessService.findAccessibleColumn(
      ownerId,
      boardId,
      columnId,
    );

    return this.prisma.client.task.findMany({
      where: { columnId },
      orderBy: { position: 'asc' },
    });
  }

  async findOne(
    ownerId: string,
    boardId: string,
    columnId: string,
    taskId: string,
  ) {
    await this.columnAccessService.findAccessibleColumn(
      ownerId,
      boardId,
      columnId,
    );

    const task = await this.prisma.client.task.findFirst({
      where: { id: taskId, columnId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  async update(
    ownerId: string,
    boardId: string,
    columnId: string,
    taskId: string,
    dto: UpdateTaskDto,
  ) {
    await this.findOne(ownerId, boardId, columnId, taskId);

    return this.prisma.client.task.update({
      where: { id: taskId },
      data: { title: dto.title, description: dto.description },
    });
  }

  async remove(
    ownerId: string,
    boardId: string,
    columnId: string,
    taskId: string,
  ) {
    await this.findOne(ownerId, boardId, columnId, taskId);

    await this.prisma.client.task.delete({
      where: { id: taskId },
    });
  }
}
