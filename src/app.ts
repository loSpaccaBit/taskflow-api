import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { env } from './config/env.js';
import { redis } from './config/redis.js';
import { db } from './config/db.js';
import { registerErrorHandler } from './plugins/errorHandler.js';
import { authenticateRequest } from './plugins/auth.js';
import { authRoutes } from './modules/auth/routes.js';
import { userRoutes } from './modules/users/routes.js';
import { taskRoutes } from './modules/tasks/routes.js';

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === 'test' ? 'silent' : 'info',
      transport:
        env.NODE_ENV === 'development'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(helmet);
  await app.register(cors);
  if (process.env.TEST_USE_MOCK !== 'true') {
    await app.register(rateLimit, {
      max: env.RATE_LIMIT_MAX,
      timeWindow: '1 minute',
      redis,
      keyGenerator: (req) => req.ip,
    });
  } else {
    await app.register(rateLimit, {
      max: env.RATE_LIMIT_MAX,
      timeWindow: '1 minute',
    });
  }
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'TaskFlow API',
        description: 'Production-ready REST API with authentication and RBAC',
        version: '0.1.0',
      },
      servers: [{ url: `http://localhost:${env.PORT}` }],
    },
    transform: jsonSchemaTransform,
  });
  await app.register(swaggerUi, { routePrefix: '/documentation' });

  app.decorateRequest('user', null);
  app.addHook('preHandler', async (request) => {
    authenticateRequest(request);
  });

  registerErrorHandler(app);

  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
  }));

  app.get('/health/db', async () => {
    await db.execute('SELECT 1');
    return { status: 'ok', database: 'connected', timestamp: new Date().toISOString() };
  });

  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(userRoutes, { prefix: '/users' });
  await app.register(taskRoutes, { prefix: '/tasks' });

  return app;
}
