import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ColumnController } from './column.controller.js';
import { ColumnService } from './column.service.js';

describe('ColumnController', () => {
  let controller: ColumnController;

  beforeEach(async () => {
    const testingModule = Test.createTestingModule({
      controllers: [ColumnController],
      providers: [
        {
          provide: ColumnService,
          useValue: {
            create: vi.fn(),
            findAll: vi.fn(),
            findOne: vi.fn(),
            update: vi.fn(),
            remove: vi.fn(),
          },
        },
      ],
    });
    testingModule
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: vi.fn().mockReturnValue(true) });
    const module: TestingModule = await testingModule.compile();

    controller = module.get<ColumnController>(ColumnController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
