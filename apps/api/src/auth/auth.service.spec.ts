import { createHash } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service.js';

vi.mock('argon2', () => ({
  verify: vi.fn(),
  hash: vi.fn(),
}));

describe('AuthService', () => {
  const tx = {
    refreshToken: {
      updateMany: vi.fn(),
      create: vi.fn(),
    },
  };
  const prisma = {
    client: {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
      refreshToken: {
        findUnique: vi.fn(),
        create: vi.fn(),
        updateMany: vi.fn(),
      },
      $transaction: vi.fn(),
    },
  };
  const jwt = {
    signAsync: vi.fn(),
    verifyAsync: vi.fn(),
  };

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('JWT_REFRESH_SECRET', 'test-refresh-secret');
    vi.stubEnv('JWT_REFRESH_EXPIRES_IN', '3600');
    prisma.client.$transaction.mockImplementation(
      (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
    );
    tx.refreshToken.updateMany.mockResolvedValue({ count: 1 });
    tx.refreshToken.create.mockResolvedValue({});
    service = new AuthService(prisma as never, jwt as never);
  });

  it('rejects unknown users', async () => {
    prisma.client.user.findUnique.mockResolvedValue(null);

    await expect(
      service.validateUser('missing@example.com', 'password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects users with an invalid password', async () => {
    prisma.client.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      passwordHash: 'stored-hash',
    });
    vi.mocked(argon2.verify).mockResolvedValue(false);

    await expect(
      service.validateUser('user@example.com', 'wrong-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns an authenticated user after password verification', async () => {
    prisma.client.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      passwordHash: 'stored-hash',
    });
    vi.mocked(argon2.verify).mockResolvedValue(true);

    await expect(
      service.validateUser('user@example.com', 'password'),
    ).resolves.toEqual({
      id: 'user-1',
      email: 'user@example.com',
    });
  });

  it('issues an access token and stores only a hash of the refresh token', async () => {
    vi.spyOn(service, 'validateUser').mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
    });
    jwt.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    await expect(
      service.login({ email: 'user@example.com', password: 'password' }),
    ).resolves.toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    expect(jwt.signAsync).toHaveBeenNthCalledWith(1, {
      sub: 'user-1',
      email: 'user@example.com',
    });
    expect(jwt.signAsync).toHaveBeenNthCalledWith(
      2,
      { sub: 'user-1', email: 'user@example.com' },
      expect.objectContaining({
        secret: 'test-refresh-secret',
        expiresIn: 3600,
        jwtid: expect.any(String),
      }),
    );
    expect(prisma.client.refreshToken.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'user-1',
        tokenHash: createHash('sha256').update('refresh-token').digest('hex'),
        expiresAt: expect.any(Date),
      }),
    });
  });

  it('rotates a valid refresh token atomically', async () => {
    const now = new Date();
    prisma.client.refreshToken.findUnique.mockResolvedValue({
      id: 'session-1',
      userId: 'user-1',
      revokedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
    });
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
    });
    jwt.signAsync
      .mockResolvedValueOnce('next-access-token')
      .mockResolvedValueOnce('next-refresh-token');

    await expect(service.refresh('old-refresh-token')).resolves.toEqual({
      accessToken: 'next-access-token',
      refreshToken: 'next-refresh-token',
    });

    expect(jwt.verifyAsync).toHaveBeenCalledWith('old-refresh-token', {
      secret: 'test-refresh-secret',
    });
    expect(prisma.client.refreshToken.findUnique).toHaveBeenCalledWith({
      where: {
        tokenHash: createHash('sha256')
          .update('old-refresh-token')
          .digest('hex'),
      },
    });
    expect(prisma.client.$transaction).toHaveBeenCalledOnce();
    expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'session-1',
        revokedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { revokedAt: expect.any(Date) },
    });
    expect(tx.refreshToken.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'user-1',
        tokenHash: createHash('sha256')
          .update('next-refresh-token')
          .digest('hex'),
        expiresAt: expect.any(Date),
      }),
    });
  });

  it('rejects a refresh token that is not in the allowlist', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
    });
    prisma.client.refreshToken.findUnique.mockResolvedValue(null);

    await expect(service.refresh('unknown-refresh-token')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.client.$transaction).not.toHaveBeenCalled();
  });

  it('rejects an invalidly signed refresh token', async () => {
    jwt.verifyAsync.mockRejectedValue(new Error('invalid signature'));

    await expect(service.refresh('invalid-refresh-token')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.client.refreshToken.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a revoked refresh token', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
    });
    prisma.client.refreshToken.findUnique.mockResolvedValue({
      id: 'session-1',
      userId: 'user-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(service.refresh('revoked-refresh-token')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.client.$transaction).not.toHaveBeenCalled();
  });

  it('rejects an expired refresh token', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
    });
    prisma.client.refreshToken.findUnique.mockResolvedValue({
      id: 'session-1',
      userId: 'user-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() - 60_000),
    });

    await expect(service.refresh('expired-refresh-token')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.client.$transaction).not.toHaveBeenCalled();
  });

  it('revokes only the refresh token presented at logout', async () => {
    await expect(
      service.logout('logout-refresh-token'),
    ).resolves.toBeUndefined();

    expect(prisma.client.refreshToken.updateMany).toHaveBeenCalledWith({
      where: {
        tokenHash: createHash('sha256')
          .update('logout-refresh-token')
          .digest('hex'),
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('does nothing at logout when the refresh cookie is missing', async () => {
    await expect(service.logout(undefined)).resolves.toBeUndefined();

    expect(prisma.client.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('rejects reuse when another request already rotated the token', async () => {
    prisma.client.refreshToken.findUnique.mockResolvedValue({
      id: 'session-1',
      userId: 'user-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
    });
    jwt.signAsync
      .mockResolvedValueOnce('next-access-token')
      .mockResolvedValueOnce('next-refresh-token');
    tx.refreshToken.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.refresh('old-refresh-token')).rejects.toThrow(
      'Refresh token already used',
    );
    expect(tx.refreshToken.create).not.toHaveBeenCalled();
  });

  it('hashes the password and creates a user during registration', async () => {
    vi.mocked(argon2.hash).mockResolvedValue('password-hash');
    prisma.client.user.create.mockResolvedValue({
      id: 'user-1',
      email: 'new@example.com',
    });

    await expect(
      service.register({ email: 'new@example.com', password: 'password' }),
    ).resolves.toEqual({
      id: 'user-1',
      email: 'new@example.com',
    });

    expect(argon2.hash).toHaveBeenCalledWith('password');
    expect(prisma.client.user.create).toHaveBeenCalledWith({
      data: {
        email: 'new@example.com',
        passwordHash: 'password-hash',
      },
    });
  });
});
