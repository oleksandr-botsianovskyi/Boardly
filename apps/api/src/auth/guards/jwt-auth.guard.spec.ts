import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  const jwt = {
    verifyAsync: vi.fn(),
  };
  let guard: JwtAuthGuard;

  beforeEach(() => {
    vi.clearAllMocks();
    guard = new JwtAuthGuard(jwt as never);
  });

  function createContext(authorization?: string, accessToken?: string) {
    const request = {
      headers: authorization ? { authorization } : {},
      cookies: accessToken ? { accessToken } : {},
    };
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as ExecutionContext;

    return { context, request };
  }

  it('rejects a missing authorization header', async () => {
    const { context } = createContext();

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a malformed authorization header', async () => {
    const { context } = createContext('Basic token');

    await expect(guard.canActivate(context)).rejects.toThrow('Missing token');
  });

  it('authenticates with the access-token cookie', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
    });
    const { context } = createContext(undefined, 'cookie-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwt.verifyAsync).toHaveBeenCalledWith('cookie-token');
  });

  it('prefers the access-token cookie when both credentials are present', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
    });
    const { context } = createContext('Bearer header-token', 'cookie-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwt.verifyAsync).toHaveBeenCalledWith('cookie-token');
  });

  it('rejects an invalid token', async () => {
    jwt.verifyAsync.mockRejectedValue(new Error('invalid'));
    const { context } = createContext('Bearer invalid-token');

    await expect(guard.canActivate(context)).rejects.toThrow('Invalid token');
  });

  it('adds the authenticated user to the request', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
    });
    const { context, request } = createContext('Bearer valid-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request).toEqual(
      expect.objectContaining({
        user: {
          id: 'user-1',
          email: 'user@example.com',
        },
      }),
    );
  });
});
