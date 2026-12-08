import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoardAccessService } from '../board/board-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ColumnAccessService } from './column-access.service.js';

describe('ColumnAccessService', () => {
  const prisma = {
    client: {
      column: {
        findFirst: vi.fn(),
      },
    },
  };
  const boardAccess = {
    findAccessibleBoard: vi.fn(),
  };
  let service: ColumnAccessService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ColumnAccessService(
      prisma as unknown as PrismaService,
      boardAccess as unknown as BoardAccessService,
    );
    boardAccess.findAccessibleBoard.mockResolvedValue({ id: 'board-1' });
  });

  it('returns a column only after confirming access to its board', async () => {
    const column = { id: 'column-1', boardId: 'board-1' };
    prisma.client.column.findFirst.mockResolvedValue(column);

    await expect(
      service.findAccessibleColumn('user-1', 'board-1', 'column-1'),
    ).resolves.toEqual(column);

    expect(boardAccess.findAccessibleBoard).toHaveBeenCalledWith(
      'user-1',
      'board-1',
    );
    expect(prisma.client.column.findFirst).toHaveBeenCalledWith({
      where: { id: 'column-1', boardId: 'board-1' },
    });
  });

  it('does not query the column when the user cannot access the board', async () => {
    boardAccess.findAccessibleBoard.mockRejectedValue(
      new NotFoundException('Board not found'),
    );

    await expect(
      service.findAccessibleColumn('user-2', 'board-1', 'column-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.client.column.findFirst).not.toHaveBeenCalled();
  });

  it('rejects a column that does not belong to the requested board', async () => {
    prisma.client.column.findFirst.mockResolvedValue(null);

    await expect(
      service.findAccessibleColumn('user-1', 'board-1', 'column-2'),
    ).rejects.toThrow('Column not found');
    expect(prisma.client.column.findFirst).toHaveBeenCalledWith({
      where: { id: 'column-2', boardId: 'board-1' },
    });
  });
});
