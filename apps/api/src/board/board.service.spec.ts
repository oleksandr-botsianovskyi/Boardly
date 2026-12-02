import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
  let service: BoardService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BoardService(prisma as never);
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
    const boards = [
      { id: 'board-1', title: 'Roadmap', ownerId: 'user-1' },
    ];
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
    prisma.client.board.findFirst.mockResolvedValue(board);

    await expect(service.findOne('user-1', 'board-1')).resolves.toEqual(board);
    expect(prisma.client.board.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'board-1',
        ownerId: 'user-1',
      },
    });
  });

  it('throws when the board is missing or belongs to another user', async () => {
    prisma.client.board.findFirst.mockResolvedValue(null);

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
    prisma.client.board.findFirst.mockResolvedValue(board);
    prisma.client.board.update.mockResolvedValue(updated);

    await expect(
      service.update('user-1', 'board-1', { title: 'New title' }),
    ).resolves.toEqual(updated);

    expect(prisma.client.board.update).toHaveBeenCalledWith({
      where: { id: 'board-1' },
      data: { title: 'New title' },
    });
  });

  it('deletes an owned board', async () => {
    prisma.client.board.findFirst.mockResolvedValue({
      id: 'board-1',
      ownerId: 'user-1',
    });
    prisma.client.board.delete.mockResolvedValue(undefined);

    await expect(
      service.remove('user-1', 'board-1'),
    ).resolves.toBeUndefined();
    expect(prisma.client.board.delete).toHaveBeenCalledWith({
      where: { id: 'board-1' },
    });
  });
});
