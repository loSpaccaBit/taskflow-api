import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { buildApp } from './app.js';
import { db } from './config/db.js';
import { env } from './config/env.js';
import * as schema from './db/schema.js';

const migrationsFolder =
  env.NODE_ENV === 'production' ? './dist/db/migrations' : './src/db/migrations';

async function start() {
  await migrate(db as NodePgDatabase<typeof schema>, { migrationsFolder });

  const app = await buildApp();
  try {
    await app.listen({ port: env.PORT, host: '0.0.0.0' });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
