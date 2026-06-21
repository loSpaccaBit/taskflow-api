import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../../config/db.js';
import { redis } from '../../config/redis.js';
import { env } from '../../config/env.js';
import { users } from '../../db/schema.js';
import { HttpError } from '../../utils/errors.js';
import type { AuthenticatedUser } from '../../types/index.js';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export async function register(input: { email: string; password: string; name: string }) {
  const existing = await db.select().from(users).where(eq(users.email, input.email));
  if (existing.length > 0) {
    throw new HttpError(409, 'Email already registered');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const [created] = await db
    .insert(users)
    .values({
      email: input.email,
      passwordHash,
      name: input.name,
    })
    .returning();

  return {
    id: created.id,
    email: created.email,
    name: created.name,
    role: created.role,
  };
}

export async function login(input: { email: string; password: string }) {
  const [user] = await db.select().from(users).where(eq(users.email, input.email));
  if (!user) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new HttpError(401, 'Invalid credentials');
  }

  return generateTokens({
    id: user.id,
    email: user.email,
    role: user.role,
  });
}

export async function refresh(refreshToken: string) {
  try {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { id: number };
    const key = refreshKey(payload.id, refreshToken);
    const exists = await redis.get(key);
    if (!exists) {
      throw new HttpError(401, 'Invalid refresh token');
    }

    const [user] = await db
      .select({ id: users.id, email: users.email, role: users.role })
      .from(users)
      .where(eq(users.id, payload.id));
    if (!user) {
      throw new HttpError(401, 'User not found');
    }

    await redis.del(key);
    return generateTokens(user);
  } catch {
    throw new HttpError(401, 'Invalid refresh token');
  }
}

export async function logout(refreshToken: string) {
  try {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { id: number };
    await redis.del(refreshKey(payload.id, refreshToken));
  } catch {
    // Ignore invalid tokens
  }
}

function generateTokens(payload: AuthenticatedUser) {
  const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  } as jwt.SignOptions);
  const refreshToken = jwt.sign({ id: payload.id }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  } as jwt.SignOptions);

  redis.setex(refreshKey(payload.id, refreshToken), REFRESH_TTL_SECONDS, 'valid');
  return { accessToken, refreshToken };
}

function refreshKey(userId: number, token: string) {
  return `refresh:${userId}:${token}`;
}
