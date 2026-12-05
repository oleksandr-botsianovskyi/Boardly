import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ColumnAccessService } from '../column/column-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TaskService } from './task.service.js';

describe('TaskService', () => {
  const prisma = {
    client: {
      task: {
        findFirst: vi.fn(),
        create: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    },
  };
  const columnAccessService = {
    findAccessibleColumn: vi.fn(),
  };
  let service: TaskService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new TaskService(
      prisma as unknown as PrismaService,
      columnAccessService as unknown as ColumnAccessService,
    );
    columnAccessService.findAccessibleColumn.mockResolvedValue({
      id: 'column-1',
    });
  });

  it('creates a task in an accessible column with its author and next position', async () => {
    prisma.client.task.findFirst.mockResolvedValue({ position: 2 });
    const task = {
      id: 'task-1',
      title: 'Review PR',
      description: undefined,
      createdById: 'user-1',
      columnId: 'column-1',
      position: 3,
    };
    prisma.client.task.create.mockResolvedValue(task);

    await expect(
      service.create('user-1', 'board-1', 'column-1', {
        title: 'Review PR',
      }),
    ).resolves.toEqual(task);

    expect(columnAccessService.findAccessibleColumn).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
    );
    expect(prisma.client.task.create).toHaveBeenCalledWith({
      data: {
        title: 'Review PR',
        description: undefined,
        createdById: 'user-1',
        columnId: 'column-1',
        position: 3,
      },
    });
  });

  it('lists tasks in an accessible column ordered by position', async () => {
    const tasks = [
      { id: 'task-1', columnId: 'column-1', position: 0 },
      { id: 'task-2', columnId: 'column-1', position: 1 },
    ];
    prisma.client.task.findMany.mockResolvedValue(tasks);

    await expect(
      service.findAll('user-1', 'board-1', 'column-1'),
    ).resolves.toEqual(tasks);

    expect(columnAccessService.findAccessibleColumn).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
    );
    expect(prisma.client.task.findMany).toHaveBeenCalledWith({
      where: { columnId: 'column-1' },
      orderBy: { position: 'asc' },
    });
  });

  it('does not query tasks if the user cannot access the column', async () => {
    columnAccessService.findAccessibleColumn.mockRejectedValue(
      new Error('Column not found'),
    );

    await expect(
      service.findAll('user-1', 'board-1', 'column-1'),
    ).rejects.toThrow('Column not found');

    expect(prisma.client.task.findMany).not.toHaveBeenCalled();
  });

  it('finds a task only within the accessible column', async () => {
    const task = { id: 'task-1', columnId: 'column-1' };
    prisma.client.task.findFirst.mockResolvedValue(task);

    await expect(
      service.findOne('user-1', 'board-1', 'column-1', 'task-1'),
    ).resolves.toEqual(task);

    expect(columnAccessService.findAccessibleColumn).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
    );
    expect(prisma.client.task.findFirst).toHaveBeenCalledWith({
      where: { id: 'task-1', columnId: 'column-1' },
    });
  });

  it('does not find a task outside the requested column', async () => {
    prisma.client.task.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne('user-1', 'board-1', 'column-1', 'task-2'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.client.task.findFirst).toHaveBeenCalledWith({
      where: { id: 'task-2', columnId: 'column-1' },
    });
  });

  it('updates an accessible task', async () => {
    const task = { id: 'task-1', columnId: 'column-1' };
    const updatedTask = {
      ...task,
      title: 'Review updated PR',
      description: 'Check the latest changes',
    };
    prisma.client.task.findFirst.mockResolvedValue(task);
    prisma.client.task.update.mockResolvedValue(updatedTask);

    await expect(
      service.update('user-1', 'board-1', 'column-1', 'task-1', {
        title: 'Review updated PR',
        description: 'Check the latest changes',
      }),
    ).resolves.toEqual(updatedTask);

    expect(prisma.client.task.update).toHaveBeenCalledWith({
      where: { id: 'task-1' },
      data: {
        title: 'Review updated PR',
        description: 'Check the latest changes',
      },
    });
  });

  it('does not update a task that is not in the requested column', async () => {
    prisma.client.task.findFirst.mockResolvedValue(null);

    await expect(
      service.update('user-1', 'board-1', 'column-1', 'task-2', {
        title: 'Do not update',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.client.task.update).not.toHaveBeenCalled();
  });

  it('deletes an accessible task', async () => {
    prisma.client.task.findFirst.mockResolvedValue({
      id: 'task-1',
      columnId: 'column-1',
    });
    prisma.client.task.delete.mockResolvedValue({ id: 'task-1' });

    await expect(
      service.remove('user-1', 'board-1', 'column-1', 'task-1'),
    ).resolves.toBeUndefined();

    expect(prisma.client.task.delete).toHaveBeenCalledWith({
      where: { id: 'task-1' },
    });
  });

  it('does not delete a task that is not in the requested column', async () => {
    prisma.client.task.findFirst.mockResolvedValue(null);

    await expect(
      service.remove('user-1', 'board-1', 'column-1', 'task-2'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.client.task.delete).not.toHaveBeenCalled();
  });
});
