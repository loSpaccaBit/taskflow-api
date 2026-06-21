import { eq, and, ilike, asc, desc, count } from 'drizzle-orm';
import { db } from '../../config/db.js';
import { tasks } from '../../db/schema.js';
import { HttpError } from '../../utils/errors.js';
import type { AuthenticatedUser, PaginatedResult, Task } from '../../types/index.js';

export async function createTask(
  user: AuthenticatedUser,
  input: { title: string; description?: string; status?: 'todo' | 'in_progress' | 'done' },
): Promise<Task> {
  const [task] = await db
    .insert(tasks)
    .values({
      title: input.title,
      description: input.description,
      status: input.status ?? 'todo',
      ownerId: user.id,
    })
    .returning();

  return task;
}

export async function getTask(user: AuthenticatedUser, taskId: number): Promise<Task> {
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId));

  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  if (task.ownerId !== user.id && user.role !== 'admin') {
    throw new HttpError(403, 'Forbidden');
  }

  return task;
}

export async function updateTask(
  user: AuthenticatedUser,
  taskId: number,
  input: { title?: string; description?: string; status?: 'todo' | 'in_progress' | 'done' },
): Promise<Task> {
  await getTask(user, taskId);

  const [updated] = await db
    .update(tasks)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(tasks.id, taskId))
    .returning();

  return updated;
}

export async function deleteTask(
  user: AuthenticatedUser,
  taskId: number,
): Promise<{ deleted: true }> {
  await getTask(user, taskId);
  await db.delete(tasks).where(eq(tasks.id, taskId));
  return { deleted: true };
}

export async function listTasks(
  user: AuthenticatedUser,
  query: {
    page: number;
    limit: number;
    status?: 'todo' | 'in_progress' | 'done';
    search?: string;
    sortBy: 'title' | 'status' | 'createdAt';
    sortOrder: 'asc' | 'desc';
  },
): Promise<PaginatedResult<Task>> {
  const offset = (query.page - 1) * query.limit;
  const conditions = [];

  if (user.role !== 'admin') {
    conditions.push(eq(tasks.ownerId, user.id));
  }

  if (query.status) {
    conditions.push(eq(tasks.status, query.status));
  }

  if (query.search) {
    conditions.push(ilike(tasks.title, `%${query.search}%`));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const orderBy = query.sortOrder === 'asc' ? asc(tasks[query.sortBy]) : desc(tasks[query.sortBy]);

  const data = await db
    .select()
    .from(tasks)
    .where(where)
    .orderBy(orderBy)
    .limit(query.limit)
    .offset(offset);

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(tasks)
    .where(where);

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
