import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db } from '../config/db.js';
import { users, tasks } from './schema.js';

async function seed() {
  const existing = await db.select().from(users).where(eq(users.email, 'admin@example.com'));
  if (existing.length > 0) {
    console.log('Database already seeded');
    return;
  }

  const [admin] = await db
    .insert(users)
    .values({
      email: 'admin@example.com',
      passwordHash: await bcrypt.hash('admin123', 10),
      name: 'Admin User',
      role: 'admin',
    })
    .returning();

  const [user] = await db
    .insert(users)
    .values({
      email: 'user@example.com',
      passwordHash: await bcrypt.hash('user123', 10),
      name: 'Demo User',
      role: 'user',
    })
    .returning();

  await db.insert(tasks).values([
    {
      title: 'Setup project',
      description: 'Initialize repository and dependencies',
      status: 'done',
      ownerId: admin.id,
    },
    {
      title: 'Write API tests',
      description: 'Cover auth and tasks endpoints',
      status: 'in_progress',
      ownerId: admin.id,
    },
    {
      title: 'Deploy to production',
      description: 'Configure CI/CD and deploy',
      status: 'todo',
      ownerId: user.id,
    },
  ]);

  console.log('Database seeded');
}

seed()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => process.exit(0));
