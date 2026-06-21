import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { HttpError } from '../utils/errors.js';

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed',
        issues: error.issues,
      });
    }

    if (error instanceof HttpError) {
      return reply.status(error.statusCode).send({
        statusCode: error.statusCode,
        error: error.name,
        message: error.message,
      });
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'statusCode' in error &&
      typeof error.statusCode === 'number'
    ) {
      const name = 'name' in error && typeof error.name === 'string' ? error.name : 'Error';
      const message =
        'message' in error && typeof error.message === 'string' ? error.message : 'Request error';
      return reply.status(error.statusCode).send({
        statusCode: error.statusCode,
        error: name,
        message,
      });
    }

    request.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Something went wrong',
    });
  });
}
