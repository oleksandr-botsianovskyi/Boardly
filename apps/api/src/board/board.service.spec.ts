import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoardAccessService } from './board-access.service.js';
import { BoardService } from './board.service.js';

describe('BoardService', () => {
  const prisma = {
    client: {
      board: {
        create: vi.fn(),
        findMany: vi.fn(),
        findFirst: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    },
  };
  const boardAccessService = {
    findAccessibleBoard: vi.fn(),
  };
  let service: BoardService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BoardService(
      prisma as never,
      boardAccessService as unknown as BoardAccessService,
    );
  });

  it('creates a board for the supplied owner', async () => {
    prisma.client.board.create.mockResolvedValue({
      id: 'board-1',
      title: 'Roadmap',
      ownerId: 'user-1',
    });

    await expect(
      service.create('user-1', { title: 'Roadmap' }),
    ).resolves.toEqual({
      id: 'board-1',
      title: 'Roadmap',
      ownerId: 'user-1',
    });

    expect(prisma.client.board.create).toHaveBeenCalledWith({
      data: {
        title: 'Roadmap',
        ownerId: 'user-1',
      },
    });
  });

  it('returns only boards owned by the supplied user', async () => {
    const boards = [{ id: 'board-1', title: 'Roadmap', ownerId: 'user-1' }];
    prisma.client.board.findMany.mockResolvedValue(boards);

    await expect(service.findAll('user-1')).resolves.toEqual(boards);
    expect(prisma.client.board.findMany).toHaveBeenCalledWith({
      where: {
        ownerId: 'user-1',
      },
    });
  });

  it('returns one board owned by the supplied user', async () => {
    const board = {
      id: 'board-1',
      title: 'Roadmap',
      ownerId: 'user-1',
    };
    boardAccessService.findAccessibleBoard.mockResolvedValue(board);

    await expect(service.findOne('user-1', 'board-1')).resolves.toEqual(board);
    expect(boardAccessService.findAccessibleBoard).toHaveBeenCalledWith(
      'user-1',
      'board-1',
    );
  });

  it('throws when the board is missing or belongs to another user', async () => {
    boardAccessService.findAccessibleBoard.mockRejectedValue(
      new NotFoundException('Board not found'),
    );

    await expect(
      service.findOne('user-1', 'board-missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates an owned board', async () => {
    const board = {
      id: 'board-1',
      title: 'Old title',
      ownerId: 'user-1',
    };
    const updated = { ...board, title: 'New title' };
    boardAccessService.findAccessibleBoard.mockResolvedValue(board);
    prisma.client.board.update.mockResolvedValue(updated);

    await expect(
      service.update('user-1', 'board-1', { title: 'New title' }),
    ).resolves.toEqual(updated);

    expect(prisma.client.board.update).toHaveBeenCalledWith({
      where: { id: 'board-1' },
      data: { title: 'New title' },
    });
  });

  it('does not update a board the user cannot access', async () => {
    boardAccessService.findAccessibleBoard.mockRejectedValue(
      new NotFoundException('Board not found'),
    );

    await expect(
      service.update('user-2', 'board-1', { title: 'Unauthorized edit' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.client.board.update).not.toHaveBeenCalled();
  });

  it('deletes an owned board', async () => {
    boardAccessService.findAccessibleBoard.mockResolvedValue({
      id: 'board-1',
      ownerId: 'user-1',
    });
    prisma.client.board.delete.mockResolvedValue(undefined);

    await expect(service.remove('user-1', 'board-1')).resolves.toBeUndefined();
    expect(prisma.client.board.delete).toHaveBeenCalledWith({
      where: { id: 'board-1' },
    });
  });

  it('does not delete a board the user cannot access', async () => {
    boardAccessService.findAccessibleBoard.mockRejectedValue(
      new NotFoundException('Board not found'),
    );

    await expect(service.remove('user-2', 'board-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.client.board.delete).not.toHaveBeenCalled();
  });
});
