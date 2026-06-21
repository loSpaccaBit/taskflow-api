import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { db } from '../config/db.js';
import * as schema from './schema.js';

async function run() {
  await migrate(db as NodePgDatabase<typeof schema>, {
    migrationsFolder: './src/db/migrations',
  });
  console.log('Migrations applied');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
