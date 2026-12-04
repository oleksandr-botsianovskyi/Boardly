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
});
