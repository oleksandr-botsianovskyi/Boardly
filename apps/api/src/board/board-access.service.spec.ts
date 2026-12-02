import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoardAccessService } from './board-access.service.js';

describe('BoardAccessService', () => {
  const prisma = {
    client: {
      board: {
        findFirst: vi.fn(),
      },
    },
  };
  let service: BoardAccessService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BoardAccessService(prisma as never);
  });

  it('returns a board owned by the requesting user', async () => {
    const board = { id: 'board-1', ownerId: 'user-1' };
    prisma.client.board.findFirst.mockResolvedValue(board);

    await expect(
      service.findAccessibleBoard('user-1', 'board-1'),
    ).resolves.toEqual(board);
    expect(prisma.client.board.findFirst).toHaveBeenCalledWith({
      where: { id: 'board-1', ownerId: 'user-1' },
    });
  });

  it('hides missing and inaccessible boards behind a 404', async () => {
    prisma.client.board.findFirst.mockResolvedValue(null);

    await expect(
      service.findAccessibleBoard('user-2', 'board-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
