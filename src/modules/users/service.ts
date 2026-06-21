import { eq, asc, desc, count } from 'drizzle-orm';
import { db } from '../../config/db.js';
import { users } from '../../db/schema.js';
import { HttpError } from '../../utils/errors.js';
import type { PaginatedResult } from '../../types/index.js';

export type SafeUser = {
  id: number;
  email: string;
  name: string;
  role: 'user' | 'admin';
  createdAt: Date;
};

const safeUserColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  role: users.role,
  createdAt: users.createdAt,
};

export async function getMe(userId: number): Promise<SafeUser> {
  const [user] = await db
    .select(safeUserColumns)
    .from(users)
    .where(eq(users.id, userId));

  if (!user) {
    throw new HttpError(404, 'User not found');
  }

  return user;
}

export async function updateMe(
  userId: number,
  input: { name?: string; email?: string },
): Promise<SafeUser> {
  const [updated] = await db
    .update(users)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning();

  return {
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    createdAt: updated.createdAt,
  };
}

export async function listUsers(query: {
  page: number;
  limit: number;
  sortBy: 'email' | 'name' | 'createdAt';
  sortOrder: 'asc' | 'desc';
}): Promise<PaginatedResult<SafeUser>> {
  const offset = (query.page - 1) * query.limit;
  const orderBy = query.sortOrder === 'asc' ? asc(users[query.sortBy]) : desc(users[query.sortBy]);

  const data = await db
    .select(safeUserColumns)
    .from(users)
    .orderBy(orderBy)
    .limit(query.limit)
    .offset(offset);

  const [{ value: total }] = await db.select({ value: count() }).from(users);

  return {
    data,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function updateRole(userId: number, role: 'user' | 'admin'): Promise<SafeUser> {
  const [updated] = await db
    .update(users)
    .set({ role, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning();

  if (!updated) {
    throw new HttpError(404, 'User not found');
  }

  return {
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    createdAt: updated.createdAt,
  };
}
