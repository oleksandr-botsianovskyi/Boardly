import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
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
      await request(app.getHttpServer())
        .get('/board/board-1')
        .expect(401);
    });

    it('should reject unauthenticated board updates', async () => {
      await request(app.getHttpServer())
        .patch('/board/board-1')
        .send({ title: 'Updated' })
        .expect(401);
    });

    it('should reject unauthenticated board deletion', async () => {
      await request(app.getHttpServer())
        .delete('/board/board-1')
        .expect(401);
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
