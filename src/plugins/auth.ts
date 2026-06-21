import type { FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from '../utils/errors.js';
import type { AuthenticatedUser } from '../types/index.js';

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthenticatedUser | null;
  }
}

export function authenticateRequest(request: FastifyRequest) {
  request.user = null;

  const authHeader = request.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return;
  }

  const token = authHeader.slice(7);
  try {
    request.user = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthenticatedUser;
  } catch {
    request.user = null;
  }
}

export function requireAuth(request: FastifyRequest): AuthenticatedUser {
  if (!request.user) {
    throw new HttpError(401, 'Unauthorized');
  }
  return request.user;
}

export function requireRole(request: FastifyRequest, role: 'admin'): AuthenticatedUser {
  const user = requireAuth(request);
  if (user.role !== role) {
    throw new HttpError(403, 'Forbidden');
  }
  return user;
}
