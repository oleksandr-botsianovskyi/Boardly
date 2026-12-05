import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { TaskController } from './task.controller.js';
import { TaskService } from './task.service.js';

describe('TaskController', () => {
  let controller: TaskController;
  const taskService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    move: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const testingModule = Test.createTestingModule({
      controllers: [TaskController],
      providers: [
        {
          provide: TaskService,
          useValue: taskService,
        },
      ],
    });
    testingModule
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: vi.fn().mockReturnValue(true) });
    const module = await testingModule.compile();

    controller = module.get<TaskController>(TaskController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('passes the authenticated user and route ids to the service', async () => {
    const tasks = [{ id: 'task-1' }];
    taskService.findAll.mockResolvedValue(tasks);

    await expect(
      controller.findAll(
        {
          user: { id: 'user-1', email: 'user@example.com' },
        } as never,
        'board-1',
        'column-1',
      ),
    ).resolves.toEqual(tasks);

    expect(taskService.findAll).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
    );
  });

  it('passes the authenticated user and route ids to findOne', async () => {
    const task = { id: 'task-1' };
    taskService.findOne.mockResolvedValue(task);

    await expect(
      controller.findOne(
        {
          user: { id: 'user-1', email: 'user@example.com' },
        } as never,
        'board-1',
        'column-1',
        'task-1',
      ),
    ).resolves.toEqual(task);

    expect(taskService.findOne).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
      'task-1',
    );
  });

  it('passes the authenticated user, route ids, and dto to update', async () => {
    const dto = { title: 'Updated task' };
    const task = { id: 'task-1', ...dto };
    taskService.update.mockResolvedValue(task);

    await expect(
      controller.update(
        {
          user: { id: 'user-1', email: 'user@example.com' },
        } as never,
        'board-1',
        'column-1',
        'task-1',
        dto,
      ),
    ).resolves.toEqual(task);

    expect(taskService.update).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
      'task-1',
      dto,
    );
  });

  it('passes the authenticated user and route ids to remove', async () => {
    taskService.remove.mockResolvedValue(undefined);

    await expect(
      controller.remove(
        {
          user: { id: 'user-1', email: 'user@example.com' },
        } as never,
        'board-1',
        'column-1',
        'task-1',
      ),
    ).resolves.toBeUndefined();

    expect(taskService.remove).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
      'task-1',
    );
  });

  it('passes the source route and destination to move', async () => {
    const dto = { targetColumnId: 'column-2', position: 1 };
    const task = { id: 'task-1', columnId: 'column-2', position: 1 };
    taskService.move.mockResolvedValue(task);

    await expect(
      controller.move(
        {
          user: { id: 'user-1', email: 'user@example.com' },
        } as never,
        'board-1',
        'column-1',
        'task-1',
        dto,
      ),
    ).resolves.toEqual(task);

    expect(taskService.move).toHaveBeenCalledWith(
      'user-1',
      'board-1',
      'column-1',
      'task-1',
      dto,
    );
  });
});
