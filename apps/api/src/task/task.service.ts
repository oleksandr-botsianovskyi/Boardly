import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ColumnAccessService } from '../column/column-access.service.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { MoveTaskDto } from './dto/move-task.dto.js';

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

  async move(
    ownerId: string,
    boardId: string,
    columnId: string,
    taskId: string,
    dto: MoveTaskDto,
  ) {
    const task = await this.findOne(ownerId, boardId, columnId, taskId);

    if (dto.targetColumnId !== columnId) {
      await this.columnAccessService.findAccessibleColumn(
        ownerId,
        boardId,
        dto.targetColumnId,
      );
    }

    return this.prisma.client.$transaction(async (tx) => {
      const sourceTasks = await tx.task.findMany({
        where: { columnId },
        orderBy: {
          position: 'asc',
        },
      });

      const targetTasks =
        dto.targetColumnId === columnId
          ? sourceTasks
          : await tx.task.findMany({
              where: { columnId: dto.targetColumnId },
              orderBy: { position: 'asc' },
            });

      const sourceAfterMove = sourceTasks.filter((item) => item.id !== taskId);
      const targetAfterMove =
        dto.targetColumnId === columnId
          ? [...sourceAfterMove]
          : [...targetTasks];

      if (dto.position > targetAfterMove.length) {
        throw new BadRequestException('Position is out of range');
      }

      targetAfterMove.splice(dto.position, 0, task);

      if (dto.targetColumnId !== columnId) {
        for (const [position, item] of sourceAfterMove.entries()) {
          await tx.task.update({
            where: { id: item.id },
            data: { position },
          });
        }
      }

      let movedTask = task;

      for (const [position, item] of targetAfterMove.entries()) {
        const updatedTask = await tx.task.update({
          where: { id: item.id },
          data:
            item.id === taskId && dto.targetColumnId !== columnId
              ? { columnId: dto.targetColumnId, position }
              : { position },
        });

        if (item.id === taskId) {
          movedTask = updatedTask;
        }
      }
      return movedTask;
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
