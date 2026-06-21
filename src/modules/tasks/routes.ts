import type { FastifyInstance } from 'fastify';
import { requireAuth } from '../../plugins/auth.js';
import { createTask, getTask, updateTask, deleteTask, listTasks } from './service.js';
import { createTaskSchema, updateTaskSchema, listTasksQuerySchema } from './schemas.js';
import type { CreateTaskInput, UpdateTaskInput, ListTasksQuery } from './schemas.js';

export async function taskRoutes(app: FastifyInstance) {
  app.get(
    '/',
    {
      schema: {
        querystring: listTasksQuerySchema,
        description: 'List tasks with filters, sorting and pagination',
        tags: ['tasks'],
      },
    },
    async (request) => {
      const user = requireAuth(request);
      return listTasks(user, request.query as ListTasksQuery);
    },
  );

  app.post(
    '/',
    {
      schema: {
        body: createTaskSchema,
        description: 'Create a new task',
        tags: ['tasks'],
      },
    },
    async (request, reply) => {
      const user = requireAuth(request);
      const task = await createTask(user, request.body as CreateTaskInput);
      return reply.status(201).send(task);
    },
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get a single task',
        tags: ['tasks'],
      },
    },
    async (request) => {
      const user = requireAuth(request);
      const { id } = request.params as { id: string };
      return getTask(user, Number(id));
    },
  );

  app.patch(
    '/:id',
    {
      schema: {
        body: updateTaskSchema,
        description: 'Update a task',
        tags: ['tasks'],
      },
    },
    async (request) => {
      const user = requireAuth(request);
      const { id } = request.params as { id: string };
      return updateTask(user, Number(id), request.body as UpdateTaskInput);
    },
  );

  app.delete(
    '/:id',
    {
      schema: {
        description: 'Delete a task',
        tags: ['tasks'],
      },
    },
    async (request, reply) => {
      const user = requireAuth(request);
      const { id } = request.params as { id: string };
      await deleteTask(user, Number(id));
      return reply.status(204).send();
    },
  );
}
