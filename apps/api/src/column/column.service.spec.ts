import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoardAccessService } from '../board/board-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ColumnService } from './column.service.js';

describe('ColumnService', () => {
  const prisma = {
    client: {
      column: {
        create: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    },
  };
  const boardAccessService = {
    findAccessibleBoard: vi.fn(),
  };
  let service: ColumnService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ColumnService(
      prisma as unknown as PrismaService,
      boardAccessService as unknown as BoardAccessService,
    );
    boardAccessService.findAccessibleBoard.mockResolvedValue({
      id: 'board-1',
    });
  });

  it('creates a column for an owned board at the next position', async () => {
    prisma.client.column.findFirst.mockResolvedValue({ position: 2 });
    const createdColumn = {
      id: 'column-1',
      title: 'In progress',
      boardId: 'board-1',
      createdById: 'user-1',
      position: 3,
    };
    prisma.client.column.create.mockResolvedValue(createdColumn);

    await expect(
      service.create('user-1', 'board-1', { title: 'In progress' }),
    ).resolves.toEqual(createdColumn);

    expect(boardAccessService.findAccessibleBoard).toHaveBeenCalledWith(
      'user-1',
      'board-1',
    );
    expect(prisma.client.column.create).toHaveBeenCalledWith({
      data: {
        createdById: 'user-1',
        title: 'In progress',
        boardId: 'board-1',
        position: 3,
      },
    });
  });

  it('starts column positions at zero on an empty board', async () => {
    prisma.client.column.findFirst.mockResolvedValue(null);
    prisma.client.column.create.mockResolvedValue({ position: 0 });

    await service.create('user-1', 'board-1', { title: 'To do' });

    expect(prisma.client.column.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ position: 0 }),
      }),
    );
  });

  it('lists columns in position order after checking board ownership', async () => {
    const columns = [{ id: 'column-1', position: 0 }];
    prisma.client.column.findMany.mockResolvedValue(columns);

    await expect(service.findAll('user-1', 'board-1')).resolves.toEqual(
      columns,
    );

    expect(boardAccessService.findAccessibleBoard).toHaveBeenCalledWith(
      'user-1',
      'board-1',
    );
    expect(prisma.client.column.findMany).toHaveBeenCalledWith({
      where: { boardId: 'board-1' },
      orderBy: { position: 'asc' },
    });
  });

  it('does not create a column if the user does not own the board', async () => {
    boardAccessService.findAccessibleBoard.mockRejectedValue(
      new NotFoundException('Board not found'),
    );

    await expect(
      service.create('user-2', 'board-1', { title: 'To do' }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.client.column.create).not.toHaveBeenCalled();
  });

  it('does not return a column that is not on the requested board', async () => {
    prisma.client.column.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne('user-1', 'board-1', 'column-2'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.client.column.findFirst).toHaveBeenCalledWith({
      where: { id: 'column-2', boardId: 'board-1' },
    });
  });

  it('updates the title of a column on the owned board', async () => {
    prisma.client.column.findFirst.mockResolvedValue({
      id: 'column-1',
      boardId: 'board-1',
    });
    prisma.client.column.update.mockResolvedValue({
      id: 'column-1',
      title: 'Done',
    });

    await expect(
      service.update('user-1', 'board-1', 'column-1', { title: 'Done' }),
    ).resolves.toEqual({ id: 'column-1', title: 'Done' });

    expect(prisma.client.column.update).toHaveBeenCalledWith({
      where: { id: 'column-1' },
      data: { title: 'Done' },
    });
  });

  it('does not update a column when the user cannot access the board', async () => {
    boardAccessService.findAccessibleBoard.mockRejectedValue(
      new NotFoundException('Board not found'),
    );

    await expect(
      service.update('user-2', 'board-1', 'column-1', { title: 'No access' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.client.column.update).not.toHaveBeenCalled();
  });

  it('deletes a column on the owned board', async () => {
    prisma.client.column.findFirst.mockResolvedValue({
      id: 'column-1',
      boardId: 'board-1',
    });
    prisma.client.column.delete.mockResolvedValue({ id: 'column-1' });

    await expect(
      service.remove('user-1', 'board-1', 'column-1'),
    ).resolves.toBeUndefined();

    expect(prisma.client.column.delete).toHaveBeenCalledWith({
      where: { id: 'column-1' },
    });
  });

  it('does not delete a column when the user cannot access the board', async () => {
    boardAccessService.findAccessibleBoard.mockRejectedValue(
      new NotFoundException('Board not found'),
    );

    await expect(
      service.remove('user-2', 'board-1', 'column-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.client.column.delete).not.toHaveBeenCalled();
  });
});
