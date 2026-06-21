import { drizzle } from 'drizzle-orm/node-postgres';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { PGlite } from '@electric-sql/pglite';
import { Pool } from 'pg';
import { env } from './env.js';
import * as schema from '../db/schema.js';

function createDb() {
  if (process.env.TEST_USE_MOCK === 'true') {
    const client = new PGlite();
    return drizzlePglite(client, { schema });
  }

  const pool = new Pool({
    connectionString: env.DATABASE_URL,
  });
  return drizzle(pool, { schema });
}

export const db = createDb();
