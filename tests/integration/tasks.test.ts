import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../../src/app.js';

describe('Tasks', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  async function loginUser(email: string, password: string): Promise<string> {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email, password, name: 'Task User' },
    });

    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email, password },
    });

    return JSON.parse(login.body).accessToken;
  }

  it('creates a task', async () => {
    const accessToken = await loginUser('create@example.com', 'password123');

    const response = await app.inject({
      method: 'POST',
      url: '/tasks',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { title: 'New task', description: 'Task description' },
    });

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.body);
    expect(body.title).toBe('New task');
    expect(body.status).toBe('todo');
  });

  it('lists tasks with pagination', async () => {
    const accessToken = await loginUser('list@example.com', 'password123');

    await app.inject({
      method: 'POST',
      url: '/tasks',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { title: 'Task 1' },
    });
    await app.inject({
      method: 'POST',
      url: '/tasks',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { title: 'Task 2' },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/tasks',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.data.length).toBeGreaterThanOrEqual(2);
    expect(body.meta.total).toBeGreaterThanOrEqual(2);
    expect(body.meta.page).toBe(1);
  });

  it('filters tasks by status', async () => {
    const accessToken = await loginUser('filter@example.com', 'password123');

    await app.inject({
      method: 'POST',
      url: '/tasks',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { title: 'Done task', status: 'done' },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/tasks?status=done',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.data.every((task: { status: string }) => task.status === 'done')).toBe(true);
  });

  it('searches tasks by title', async () => {
    const accessToken = await loginUser('search@example.com', 'password123');

    await app.inject({
      method: 'POST',
      url: '/tasks',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { title: 'Done task', status: 'done' },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/tasks?search=Done',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.data.length).toBeGreaterThan(0);
  });

  it('updates a task', async () => {
    const accessToken = await loginUser('update@example.com', 'password123');

    const created = await app.inject({
      method: 'POST',
      url: '/tasks',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { title: 'Update me' },
    });

    const response = await app.inject({
      method: 'PATCH',
      url: `/tasks/${JSON.parse(created.body).id}`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { status: 'done' },
    });

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body).status).toBe('done');
  });

  it('deletes a task', async () => {
    const accessToken = await loginUser('delete@example.com', 'password123');

    const created = await app.inject({
      method: 'POST',
      url: '/tasks',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { title: 'Delete me' },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: `/tasks/${JSON.parse(created.body).id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(204);
  });

  it('rejects unauthenticated requests', async () => {
    const response = await app.inject({ method: 'GET', url: '/tasks' });
    expect(response.statusCode).toBe(401);
  });
});
