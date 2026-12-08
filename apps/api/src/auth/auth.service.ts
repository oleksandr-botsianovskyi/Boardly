import type { AuthUser } from './types/auth-user.js';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import * as argon2 from 'argon2';
import { LoginDto } from './dto/login.dto.js';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'node:crypto';

type RefreshPayload = { sub: string; email: string };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<AuthUser> {
    const user = await this.prisma.client.user.findUnique({
      where: { email },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isValid = await argon2.verify(user.passwordHash, password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return { id: user.id, email: user.email };
  }

  async login(dto: LoginDto) {
    const user = await this.validateUser(dto.email, dto.password);

    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwt.signAsync(payload);

    const refreshSecret = process.env.JWT_REFRESH_SECRET;
    if (!refreshSecret) {
      throw new Error('JWT_REFRESH_SECRET is not set');
    }

    const refreshExpiresIn = Number(
      process.env.JWT_REFRESH_EXPIRES_IN ?? 604800,
    );
    if (!Number.isFinite(refreshExpiresIn) || refreshExpiresIn <= 0) {
      throw new Error(
        'JWT_REFRESH_EXPIRES_IN must be a positive number of seconds',
      );
    }

    const refreshToken = await this.jwt.signAsync(payload, {
      secret: refreshSecret,
      expiresIn: refreshExpiresIn,
      jwtid: randomUUID(),
    });

    const tokenHash = createHash('sha256').update(refreshToken).digest('hex');

    await this.prisma.client.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + refreshExpiresIn * 1000),
      },
    });

    return { accessToken, refreshToken };
  }

  async logout(rawToken: string | undefined) {
    if (!rawToken) return;

    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    await this.prisma.client.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async register(dto: RegisterDto) {
    const passwordHash = await argon2.hash(dto.password);

    const user = await this.prisma.client.user.create({
      data: {
        email: dto.email,
        passwordHash,
      },
    });

    return {
      id: user.id,
      email: user.email,
    };
  }

  async refresh(rawToken: string | undefined) {
    if (!rawToken) {
      throw new UnauthorizedException('Missing refresh token');
    }

    const refreshSecret = process.env.JWT_REFRESH_SECRET;
    if (!refreshSecret) {
      throw new Error('JWT_REFRESH_SECRET is not set');
    }

    const refreshExpiresIn = Number(
      process.env.JWT_REFRESH_EXPIRES_IN ?? 604800,
    );
    if (!Number.isFinite(refreshExpiresIn) || refreshExpiresIn <= 0) {
      throw new Error(
        'JWT_REFRESH_EXPIRES_IN must be a positive number of seconds',
      );
    }

    let payload: RefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshPayload>(rawToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const current = await this.prisma.client.refreshToken.findUnique({
      where: { tokenHash },
    });
    const now = new Date();

    if (
      !current ||
      current.userId !== payload.sub ||
      current.revokedAt ||
      current.expiresAt <= now
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const nextAccessToken = await this.jwt.signAsync({
      sub: payload.sub,
      email: payload.email,
    });

    const nextRefreshToken = await this.jwt.signAsync(
      { sub: payload.sub, email: payload.email },
      {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
        jwtid: randomUUID(),
      },
    );

    const nextTokenHash = createHash('sha256')
      .update(nextRefreshToken)
      .digest('hex');

    await this.prisma.client.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: {
          id: current.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { revokedAt: now },
      });

      if (revoked.count !== 1) {
        throw new UnauthorizedException('Refresh token already used');
      }

      await tx.refreshToken.create({
        data: {
          userId: payload.sub,
          tokenHash: nextTokenHash,
          expiresAt: new Date(Date.now() + refreshExpiresIn * 1000),
        },
      });
    });

    return {
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken,
    };
  }
}
