// Applies any new migrations in drizzle/ to the database.
// Runs automatically on every Vercel deploy (see "vercel-build" in package.json).
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.log('[migrate] No DATABASE_URL set, skipping migrations.');
  process.exit(0);
}

const pool = new pg.Pool({ connectionString: url, max: 1 });
await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
await pool.end();
console.log('[migrate] Database is up to date.');
