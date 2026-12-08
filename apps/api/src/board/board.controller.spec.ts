import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoardController } from './board.controller.js';
import { BoardService } from './board.service.js';

describe('BoardController', () => {
  const boardService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
  let controller: BoardController;
  const request = {
    user: { id: 'user-1', email: 'user@example.com' },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new BoardController(boardService as unknown as BoardService);
  });

  it('lists boards for the authenticated user', async () => {
    const boards = [{ id: 'board-1' }];
    boardService.findAll.mockResolvedValue(boards);

    await expect(controller.findAll(request as never)).resolves.toEqual(boards);
    expect(boardService.findAll).toHaveBeenCalledWith('user-1');
  });

  it('finds a board for the authenticated user', async () => {
    const board = { id: 'board-1' };
    boardService.findOne.mockResolvedValue(board);

    await expect(
      controller.findOne(request as never, 'board-1'),
    ).resolves.toEqual(board);
    expect(boardService.findOne).toHaveBeenCalledWith('user-1', 'board-1');
  });

  it('creates a board for the authenticated user', async () => {
    const dto = { title: 'Roadmap' };
    const board = { id: 'board-1', ...dto };
    boardService.create.mockResolvedValue(board);

    await expect(controller.create(request as never, dto)).resolves.toEqual(
      board,
    );
    expect(boardService.create).toHaveBeenCalledWith('user-1', dto);
  });

  it('updates the requested board for the authenticated user', async () => {
    const dto = { title: 'Updated roadmap' };
    const board = { id: 'board-1', ...dto };
    boardService.update.mockResolvedValue(board);

    await expect(
      controller.update(request as never, 'board-1', dto),
    ).resolves.toEqual(board);
    expect(boardService.update).toHaveBeenCalledWith('user-1', 'board-1', dto);
  });

  it('deletes the requested board for the authenticated user', async () => {
    boardService.remove.mockResolvedValue(undefined);

    await expect(
      controller.remove(request as never, 'board-1'),
    ).resolves.toBeUndefined();
    expect(boardService.remove).toHaveBeenCalledWith('user-1', 'board-1');
  });
});
