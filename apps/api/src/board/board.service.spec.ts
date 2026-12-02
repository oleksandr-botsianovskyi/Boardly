import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoardService } from './board.service.js';

describe('BoardService', () => {
  const prisma = {
    orm: {
      Board: {
        create: vi.fn(),
        where: vi.fn(),
      },
    },
  };
  let service: BoardService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BoardService(prisma as never);
  });

  it('creates a board for the supplied owner', async () => {
    prisma.orm.Board.create.mockResolvedValue({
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

    expect(prisma.orm.Board.create).toHaveBeenCalledWith({
      title: 'Roadmap',
      ownerId: 'user-1',
    });
  });

  it('returns only boards owned by the supplied user', async () => {
    const boards = [
      { id: 'board-1', title: 'Roadmap', ownerId: 'user-1' },
    ];
    prisma.orm.Board.where.mockReturnValue({
      all: vi.fn().mockResolvedValue(boards),
    });

    await expect(service.findAll('user-1')).resolves.toEqual(boards);
    expect(prisma.orm.Board.where).toHaveBeenCalledWith({
      ownerId: 'user-1',
    });
  });

  it('returns one board owned by the supplied user', async () => {
    const board = {
      id: 'board-1',
      title: 'Roadmap',
      ownerId: 'user-1',
    };
    prisma.orm.Board.where.mockReturnValue({
      first: vi.fn().mockResolvedValue(board),
    });

    await expect(service.findOne('user-1', 'board-1')).resolves.toEqual(board);
    expect(prisma.orm.Board.where).toHaveBeenCalledWith({
      id: 'board-1',
      ownerId: 'user-1',
    });
  });

  it('throws when the board is missing or belongs to another user', async () => {
    prisma.orm.Board.where.mockReturnValue({
      first: vi.fn().mockResolvedValue(null),
    });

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
    const first = vi.fn().mockResolvedValue(board);
    const update = vi.fn().mockResolvedValue(updated);
    prisma.orm.Board.where.mockReturnValue({ first, update });

    await expect(
      service.update('user-1', 'board-1', { title: 'New title' }),
    ).resolves.toEqual(updated);

    expect(prisma.orm.Board.where).toHaveBeenLastCalledWith({
      id: 'board-1',
      ownerId: 'user-1',
    });
    expect(update).toHaveBeenCalledWith({ title: 'New title' });
  });

  it('deletes an owned board', async () => {
    const first = vi.fn().mockResolvedValue({
      id: 'board-1',
      ownerId: 'user-1',
    });
    const remove = vi.fn().mockResolvedValue(undefined);
    prisma.orm.Board.where.mockReturnValue({ first, delete: remove });

    await expect(
      service.remove('user-1', 'board-1'),
    ).resolves.toBeUndefined();
    expect(remove).toHaveBeenCalledOnce();
  });
});
