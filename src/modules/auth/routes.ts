import type { FastifyInstance } from 'fastify';
import { register, login, refresh, logout } from './service.js';
import { registerSchema, loginSchema, refreshSchema } from './schemas.js';
import type { RegisterInput, LoginInput, RefreshInput } from './schemas.js';

export async function authRoutes(app: FastifyInstance) {
  app.post(
    '/register',
    {
      schema: {
        body: registerSchema,
        description: 'Register a new user',
        tags: ['auth'],
      },
    },
    async (request, reply) => {
      const user = await register(request.body as RegisterInput);
      return reply.status(201).send(user);
    },
  );

  app.post(
    '/login',
    {
      schema: {
        body: loginSchema,
        description: 'Authenticate and receive tokens',
        tags: ['auth'],
      },
    },
    async (request, reply) => {
      const tokens = await login(request.body as LoginInput);
      return reply.send(tokens);
    },
  );

  app.post(
    '/refresh',
    {
      schema: {
        body: refreshSchema,
        description: 'Rotate refresh token',
        tags: ['auth'],
      },
    },
    async (request, reply) => {
      const tokens = await refresh((request.body as RefreshInput).refreshToken);
      return reply.send(tokens);
    },
  );

  app.post(
    '/logout',
    {
      schema: {
        body: refreshSchema,
        description: 'Revoke refresh token',
        tags: ['auth'],
      },
    },
    async (request, reply) => {
      await logout((request.body as RefreshInput).refreshToken);
      return reply.status(204).send();
    },
  );
}
