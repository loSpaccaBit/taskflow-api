import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../../src/app.js';

describe('Auth', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a new user', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: 'register@example.com',
        password: 'password123',
        name: 'Register User',
      },
    });

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.body);
    expect(body.email).toBe('register@example.com');
    expect(body.role).toBe('user');
    expect(body).not.toHaveProperty('passwordHash');
  });

  it('rejects duplicate email', async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: 'duplicate@example.com',
        password: 'password123',
        name: 'Duplicate',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: 'duplicate@example.com',
        password: 'password123',
        name: 'Duplicate',
      },
    });

    expect(response.statusCode).toBe(409);
  });

  it('logs in and returns tokens', async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: 'login@example.com',
        password: 'password123',
        name: 'Login User',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: 'login@example.com',
        password: 'password123',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');
  });

  it('rejects invalid credentials', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: 'login@example.com',
        password: 'wrongpassword',
      },
    });

    expect(response.statusCode).toBe(401);
  });

  it('rotates refresh tokens', async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: 'refresh@example.com',
        password: 'password123',
        name: 'Refresh User',
      },
    });

    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: 'refresh@example.com',
        password: 'password123',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: {
        refreshToken: JSON.parse(login.body).refreshToken,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');
  });

  it('logs out and invalidates refresh token', async () => {
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: 'logout@example.com',
        password: 'password123',
        name: 'Logout User',
      },
    });

    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: 'logout@example.com',
        password: 'password123',
      },
    });

    const logout = await app.inject({
      method: 'POST',
      url: '/auth/logout',
      payload: {
        refreshToken: JSON.parse(login.body).refreshToken,
      },
    });

    expect(logout.statusCode).toBe(204);

    const refresh = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: {
        refreshToken: JSON.parse(login.body).refreshToken,
      },
    });

    expect(refresh.statusCode).toBe(401);
  });
});
