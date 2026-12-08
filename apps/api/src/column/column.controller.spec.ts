import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ColumnController } from './column.controller.js';
import { ColumnService } from './column.service.js';

describe('ColumnController', () => {
  const columnService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
  const request = {
    user: { id: 'user-1', email: 'user@example.com' },
  };
  let controller: ColumnController;

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new ColumnController(
      columnService as unknown as ColumnService,
    );
  });

  it('creates a column for the authenticated user and board', async () => {
    const dto = { title: 'To do' };
    const column = { id: 'column-1', ...dto };
    columnService.create.mockResolvedValue(column);

    await expect(
      controller.create(request as never, 'board-1', dto),
    ).resolves.toEqual(column);
    expect(columnService.create).toHaveBeenCalledWith('user-1', 'board-1', dto);
  });

  it('lists columns for the authenticated user and board', async () => {
    const columns = [{ id: 'column-1' }];
    columnService.findAll.mockResolvedValue(columns);

    await expect(
      controller.findAll(request as never, 'board-1'),
    ).resolves.toEqual(columns);
    expect(columnService.findAll).toHaveBeenCalledWith('user-1', 'board-1');
  });

  it('finds a column for the authenticated user and board', async () => {
    const column = { id: 'column-1' };
    columnService.findOne.mockResolvedValue(column);

    await expect(
      controller.findOne(request as never, 'board-1', 'column-1'),
    ).resolves.toEqual(column);
    expect(columnService.findOne).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
    );
  });

  it('updates a column for the authenticated user and board', async () => {
    const dto = { title: 'Done' };
    const column = { id: 'column-1', ...dto };
    columnService.update.mockResolvedValue(column);

    await expect(
      controller.update(request as never, 'board-1', 'column-1', dto),
    ).resolves.toEqual(column);
    expect(columnService.update).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
      dto,
    );
  });

  it('deletes a column for the authenticated user and board', async () => {
    columnService.remove.mockResolvedValue(undefined);

    await expect(
      controller.remove(request as never, 'board-1', 'column-1'),
    ).resolves.toBeUndefined();
    expect(columnService.remove).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
    );
  });
});
