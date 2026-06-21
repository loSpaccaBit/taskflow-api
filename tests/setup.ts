import { sql } from 'drizzle-orm';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { db } from '../src/config/db.js';
import { redis } from '../src/config/redis.js';

beforeAll(async () => {
  if (process.env.TEST_USE_MOCK === 'true') {
    await migratePglite(db as never, { migrationsFolder: './src/db/migrations' });
  } else {
    await migratePg(db as never, { migrationsFolder: './src/db/migrations' });
  }
});

beforeEach(async () => {
  await db.execute(sql`TRUNCATE TABLE tasks, users RESTART IDENTITY CASCADE`);
  await redis.flushdb();
});

afterAll(async () => {
  await redis.quit();
});
