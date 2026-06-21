import type { FastifyInstance } from 'fastify';
import { requireAuth, requireRole } from '../../plugins/auth.js';
import { getMe, updateMe, listUsers, updateRole } from './service.js';
import { updateProfileSchema, updateRoleSchema, listUsersQuerySchema } from './schemas.js';
import type { UpdateProfileInput, UpdateRoleInput, ListUsersQuery } from './schemas.js';

export async function userRoutes(app: FastifyInstance) {
  app.get(
    '/me',
    {
      schema: {
        description: 'Get current user profile',
        tags: ['users'],
      },
    },
    async (request) => {
      const user = requireAuth(request);
      return getMe(user.id);
    },
  );

  app.patch(
    '/me',
    {
      schema: {
        body: updateProfileSchema,
        description: 'Update current user profile',
        tags: ['users'],
      },
    },
    async (request) => {
      const user = requireAuth(request);
      return updateMe(user.id, request.body as UpdateProfileInput);
    },
  );

  app.get(
    '/',
    {
      schema: {
        querystring: listUsersQuerySchema,
        description: 'List all users (admin only)',
        tags: ['users'],
      },
    },
    async (request) => {
      requireRole(request, 'admin');
      return listUsers(request.query as ListUsersQuery);
    },
  );

  app.patch(
    '/:id/role',
    {
      schema: {
        body: updateRoleSchema,
        description: 'Update user role (admin only)',
        tags: ['users'],
      },
    },
    async (request) => {
      requireRole(request, 'admin');
      const { id } = request.params as { id: string };
      return updateRole(Number(id), (request.body as UpdateRoleInput).role);
    },
  );
}
