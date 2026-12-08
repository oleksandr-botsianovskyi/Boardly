import { randomUUID } from 'node:crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = app.get(PrismaService);
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('POST /auth/register', () => {
    it('should reject invalid registration data', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'not-an-email', password: 'short', extra: true })
        .expect(400);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 400,
          error: 'Bad Request',
          path: '/auth/register',
        }),
      );
      expect(response.body.message).toEqual(expect.any(Array));
    });
  });

  describe('GET /auth/me', () => {
    it('requires an access cookie and returns the authenticated user', async () => {
      await request(app.getHttpServer()).get('/auth/me').expect(401);

      const email = `auth-me-${randomUUID()}@example.com`;
      const password = 'test-password-123';
      let userId: string | undefined;

      try {
        const registration = await request(app.getHttpServer())
          .post('/auth/register')
          .send({ email, password })
          .expect(201);
        userId = registration.body.id as string;

        const login = await request(app.getHttpServer())
          .post('/auth/login')
          .send({ email, password })
          .expect(200);
        const accessCookie = (login.headers['set-cookie'] ?? []).find(
          (cookie) => cookie.startsWith('accessToken='),
        );
        if (!accessCookie) {
          throw new Error('Login did not set the access-token cookie');
        }

        const response = await request(app.getHttpServer())
          .get('/auth/me')
          .set('Cookie', accessCookie.split(';', 1)[0])
          .expect(200);

        expect(response.body).toEqual({ id: userId, email });
      } finally {
        if (userId) {
          await prisma.client.user.delete({ where: { id: userId } });
        }
      }
    });
  });

  describe('refresh-token session lifecycle', () => {
    it('logs in, rotates the refresh token, and revokes it on logout', async () => {
      const email = `auth-session-${randomUUID()}@example.com`;
      const password = 'test-password-123';
      let userId: string | undefined;

      try {
        const registration = await request(app.getHttpServer())
          .post('/auth/register')
          .send({ email, password })
          .expect(201);
        userId = registration.body.id as string;

        const login = await request(app.getHttpServer())
          .post('/auth/login')
          .send({ email, password })
          .expect(200);
        expect(login.body).toEqual({ message: 'Success login' });
        expect(login.body).not.toHaveProperty('accessToken');
        expect(login.body).not.toHaveProperty('refreshToken');

        const loginCookies = login.headers['set-cookie'] ?? [];
        const initialAccessCookie = loginCookies.find((cookie) =>
          cookie.startsWith('accessToken='),
        );
        const initialRefreshCookie = loginCookies.find((cookie) =>
          cookie.startsWith('refreshToken='),
        );
        if (!initialAccessCookie || !initialRefreshCookie) {
          throw new Error('Login did not set both auth cookies');
        }

        const initialRefreshCookieHeader = initialRefreshCookie.split(
          ';',
          1,
        )[0];
        const refresh = await request(app.getHttpServer())
          .post('/auth/refresh')
          .set('Cookie', initialRefreshCookieHeader)
          .expect(200);
        expect(refresh.body).toEqual({ message: 'Session refreshed' });
        expect(refresh.body).not.toHaveProperty('accessToken');
        expect(refresh.body).not.toHaveProperty('refreshToken');

        const rotatedCookies = refresh.headers['set-cookie'] ?? [];
        const rotatedAccessCookie = rotatedCookies.find((cookie) =>
          cookie.startsWith('accessToken='),
        );
        const rotatedRefreshCookie = rotatedCookies.find((cookie) =>
          cookie.startsWith('refreshToken='),
        );
        if (!rotatedAccessCookie || !rotatedRefreshCookie) {
          throw new Error('Refresh did not rotate both auth cookies');
        }
        expect(rotatedRefreshCookie.split(';', 1)[0]).not.toBe(
          initialRefreshCookieHeader,
        );

        await request(app.getHttpServer())
          .post('/auth/refresh')
          .set('Cookie', initialRefreshCookieHeader)
          .expect(401);

        const newCookieHeader = [rotatedAccessCookie, rotatedRefreshCookie]
          .map((cookie) => cookie.split(';', 1)[0])
          .join('; ');
        const logout = await request(app.getHttpServer())
          .post('/auth/logout')
          .set('Cookie', newCookieHeader)
          .expect(200);
        expect(logout.body).toEqual({ message: 'Logged out' });

        const clearedCookies = logout.headers['set-cookie'] ?? [];
        expect(
          clearedCookies.find((cookie) => cookie.startsWith('accessToken=')),
        ).toContain('accessToken=;');
        expect(
          clearedCookies.find((cookie) => cookie.startsWith('refreshToken=')),
        ).toContain('refreshToken=;');
        expect(
          clearedCookies.find((cookie) => cookie.startsWith('refreshToken=')),
        ).toContain('Path=/auth');

        await request(app.getHttpServer())
          .post('/auth/refresh')
          .set('Cookie', rotatedRefreshCookie.split(';', 1)[0])
          .expect(401);
      } finally {
        if (userId) {
          await prisma.client.user.delete({ where: { id: userId } });
        }
      }
    });
  });

  describe('GET /board', () => {
    it('should reject an unauthenticated request', async () => {
      const response = await request(app.getHttpServer())
        .get('/board')
        .expect(401);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 401,
          message: 'Missing token',
          error: 'Unauthorized',
          path: '/board',
        }),
      );
    });

    it('should reject unauthenticated board detail requests', async () => {
      await request(app.getHttpServer()).get('/board/board-1').expect(401);
    });

    it('should reject unauthenticated board updates', async () => {
      await request(app.getHttpServer())
        .patch('/board/board-1')
        .send({ title: 'Updated' })
        .expect(401);
    });

    it('should reject unauthenticated board deletion', async () => {
      await request(app.getHttpServer()).delete('/board/board-1').expect(401);
    });
  });

  describe('GET /board/:boardId/columns', () => {
    it('should reject unauthenticated column requests', async () => {
      await request(app.getHttpServer())
        .get('/board/018f47a1-7b6c-7abc-8def-123456789abc/columns')
        .expect(401);
    });
  });

  describe('POST /board/:boardId/columns/:columnId/tasks', () => {
    it('should reject unauthenticated task creation', async () => {
      await request(app.getHttpServer())
        .post(
          '/board/018f47a1-7b6c-7abc-8def-123456789abc/columns/018f47a1-7b6c-7abc-8def-123456789abd/tasks',
        )
        .send({ title: 'Review PR' })
        .expect(401);
    });
  });

  describe('GET /board/:boardId/columns/:columnId/tasks', () => {
    it('should reject unauthenticated task list requests', async () => {
      await request(app.getHttpServer())
        .get(
          '/board/018f47a1-7b6c-7abc-8def-123456789abc/columns/018f47a1-7b6c-7abc-8def-123456789abd/tasks',
        )
        .expect(401);
    });
  });

  describe('PATCH /board/:boardId/columns/:columnId/tasks/:taskId/move', () => {
    it('moves a task and reorders both columns', async () => {
      const email = `task-move-${randomUUID()}@example.com`;
      const password = 'test-password-123';
      let userId: string | undefined;
      let boardId: string | undefined;

      try {
        const registration = await request(app.getHttpServer())
          .post('/auth/register')
          .send({ email, password })
          .expect(201);
        userId = registration.body.id as string;

        const login = await request(app.getHttpServer())
          .post('/auth/login')
          .send({ email, password })
          .expect(200);
        expect(login.body).toEqual({ message: 'Success login' });

        const setCookies = login.headers['set-cookie'];
        expect(setCookies).toBeDefined();
        const accessCookie = setCookies?.find((cookie) =>
          cookie.startsWith('accessToken='),
        );
        const refreshCookie = setCookies?.find((cookie) =>
          cookie.startsWith('refreshToken='),
        );
        expect(accessCookie).toContain('HttpOnly');
        expect(accessCookie).toContain('SameSite=Lax');
        expect(refreshCookie).toContain('HttpOnly');
        expect(refreshCookie).toContain('Path=/auth');
        expect(refreshCookie).toContain('Max-Age=604800');

        const accessCookieHeader = accessCookie?.split(';', 1)[0];
        if (!accessCookieHeader) {
          throw new Error('Login did not set the access-token cookie');
        }

        const board = await request(app.getHttpServer())
          .post('/board')
          .set('Cookie', accessCookieHeader)
          .send({ title: 'Move task E2E' })
          .expect(201);
        boardId = board.body.id as string;

        const sourceColumn = await request(app.getHttpServer())
          .post(`/board/${boardId}/columns`)
          .set('Cookie', accessCookieHeader)
          .send({ title: 'To do' })
          .expect(201);
        const targetColumn = await request(app.getHttpServer())
          .post(`/board/${boardId}/columns`)
          .set('Cookie', accessCookieHeader)
          .send({ title: 'In progress' })
          .expect(201);

        const taskToMove = await request(app.getHttpServer())
          .post(`/board/${boardId}/columns/${sourceColumn.body.id}/tasks`)
          .set('Cookie', accessCookieHeader)
          .send({ title: 'Move me' })
          .expect(201);
        const remainingSourceTask = await request(app.getHttpServer())
          .post(`/board/${boardId}/columns/${sourceColumn.body.id}/tasks`)
          .set('Cookie', accessCookieHeader)
          .send({ title: 'Stay here' })
          .expect(201);
        const existingTargetTask = await request(app.getHttpServer())
          .post(`/board/${boardId}/columns/${targetColumn.body.id}/tasks`)
          .set('Cookie', accessCookieHeader)
          .send({ title: 'Already here' })
          .expect(201);

        const moved = await request(app.getHttpServer())
          .patch(
            `/board/${boardId}/columns/${sourceColumn.body.id}/tasks/${taskToMove.body.id}/move`,
          )
          .set('Cookie', accessCookieHeader)
          .send({ targetColumnId: targetColumn.body.id, position: 1 })
          .expect(200);

        expect(moved.body).toEqual(
          expect.objectContaining({
            id: taskToMove.body.id,
            columnId: targetColumn.body.id,
            position: 1,
          }),
        );

        const sourceTasks = await request(app.getHttpServer())
          .get(`/board/${boardId}/columns/${sourceColumn.body.id}/tasks`)
          .set('Cookie', accessCookieHeader)
          .expect(200);
        expect(sourceTasks.body).toEqual([
          expect.objectContaining({
            id: remainingSourceTask.body.id,
            position: 0,
          }),
        ]);

        const targetTasks = await request(app.getHttpServer())
          .get(`/board/${boardId}/columns/${targetColumn.body.id}/tasks`)
          .set('Cookie', accessCookieHeader)
          .expect(200);
        expect(targetTasks.body).toEqual([
          expect.objectContaining({
            id: existingTargetTask.body.id,
            position: 0,
          }),
          expect.objectContaining({
            id: taskToMove.body.id,
            position: 1,
          }),
        ]);
      } finally {
        if (boardId) {
          await prisma.client.board.delete({ where: { id: boardId } });
        }
        if (userId) {
          await prisma.client.user.delete({ where: { id: userId } });
        }
      }
    });
  });

  describe('GET /non-existent-route', () => {
    it('should return a standardized 404 response', async () => {
      const response = await request(app.getHttpServer())
        .get('/non-existent-route')
        .expect(404);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 404,
          message: 'Cannot GET /non-existent-route',
          error: 'Not Found',
          path: '/non-existent-route',
        }),
      );

      expect(response.body.timestamp).toEqual(expect.any(String));
    });
  });
});
