import { UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service.js';

vi.mock('argon2', () => ({
  verify: vi.fn(),
  hash: vi.fn(),
}));

describe('AuthService', () => {
  const prisma = {
    orm: {
      User: {
        where: vi.fn(),
        create: vi.fn(),
      },
    },
  };
  const jwt = {
    signAsync: vi.fn(),
  };

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuthService(prisma as never, jwt as never);
  });

  it('rejects unknown users', async () => {
    prisma.orm.User.where.mockReturnValue({
      first: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.validateUser('missing@example.com', 'password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects users with an invalid password', async () => {
    prisma.orm.User.where.mockReturnValue({
      first: vi.fn().mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        passwordHash: 'stored-hash',
      }),
    });
    vi.mocked(argon2.verify).mockResolvedValue(false);

    await expect(
      service.validateUser('user@example.com', 'wrong-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns an authenticated user after password verification', async () => {
    prisma.orm.User.where.mockReturnValue({
      first: vi.fn().mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        passwordHash: 'stored-hash',
      }),
    });
    vi.mocked(argon2.verify).mockResolvedValue(true);

    await expect(
      service.validateUser('user@example.com', 'password'),
    ).resolves.toEqual({
      id: 'user-1',
      email: 'user@example.com',
    });
  });

  it('returns an access token after login', async () => {
    vi.spyOn(service, 'validateUser').mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
    });
    jwt.signAsync.mockResolvedValue('signed-token');

    await expect(
      service.login({
        email: 'user@example.com',
        password: 'password',
      }),
    ).resolves.toEqual({ accessToken: 'signed-token' });

    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'user@example.com',
    });
  });

  it('hashes the password and creates a user during registration', async () => {
    vi.mocked(argon2.hash).mockResolvedValue('password-hash');
    prisma.orm.User.create.mockResolvedValue({
      id: 'user-1',
      email: 'new@example.com',
    });

    await expect(
      service.register({
        email: 'new@example.com',
        password: 'password',
      }),
    ).resolves.toEqual({
      id: 'user-1',
      email: 'new@example.com',
    });

    expect(argon2.hash).toHaveBeenCalledWith('password');
    expect(prisma.orm.User.create).toHaveBeenCalledWith({
      email: 'new@example.com',
      passwordHash: 'password-hash',
    });
  });
});
