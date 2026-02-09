import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { generateRefreshToken, hashToken } from '../utils/crypto.js';
import { UnauthorizedError, ConflictError, ForbiddenError } from '../utils/errors.js';
import { ACCESS_TOKEN_EXPIRY, REFRESH_TOKEN_EXPIRY_DAYS } from '@sparks/shared';
import type { JwtPayload } from '../middleware/auth.js';
import type { AuthResponse, SignupRequest, UserProfile } from '@sparks/shared';

export async function signup(data: SignupRequest): Promise<{ user: UserProfile }> {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new ConflictError('Email already registered');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
    },
  });

  return { user: toUserProfile(user) };
}

export async function login(email: string, password: string, deviceLabel = 'web'): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new UnauthorizedError('Invalid credentials');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid credentials');
  }

  if (user.status === 'REJECTED') {
    throw new ForbiddenError('Account has been rejected');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken();
  const tokenHash = hashToken(refreshToken);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash,
      deviceLabel,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000),
    },
  });

  return {
    accessToken,
    refreshToken,
    user: toUserProfile(user),
  };
}

export async function refresh(refreshTokenValue: string): Promise<{ accessToken: string; refreshToken: string }> {
  const tokenHash = hashToken(refreshTokenValue);

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  // Rotate: revoke old, create new
  const newRefreshToken = generateRefreshToken();
  const newTokenHash = hashToken(newRefreshToken);

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: stored.userId,
        tokenHash: newTokenHash,
        deviceLabel: stored.deviceLabel,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  const accessToken = generateAccessToken(stored.user);

  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout(refreshTokenValue: string): Promise<void> {
  const tokenHash = hashToken(refreshTokenValue);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string): Promise<UserProfile> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return toUserProfile(user);
}

function generateAccessToken(user: { id: string; email: string; role: string; status: string }): string {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role as JwtPayload['role'],
    status: user.status as JwtPayload['status'],
  };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

function toUserProfile(user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  createdAt: Date;
}): UserProfile {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role as UserProfile['role'],
    status: user.status as UserProfile['status'],
    createdAt: user.createdAt.toISOString(),
  };
}
