import { Global, Module } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

/** The token other classes use to ask Nest for the database connection. */
export const DB = Symbol('DB');
export type Database = NodePgDatabase<typeof schema>;

/**
 * Opens one connection pool to Postgres and shares it with the whole app.
 * @Global means any module can inject it without importing this module.
 */
@Global()
@Module({
  providers: [
    {
      provide: DB,
      useFactory: (): Database => {
        const url = process.env.DATABASE_URL;
        if (!url) throw new Error('DATABASE_URL is not set. Add it to backend/.env (see .env.example).');
        const pool = new pg.Pool({ connectionString: url, max: 5 });
        return drizzle(pool, { schema });
      },
    },
  ],
  exports: [DB],
})
export class DatabaseModule {}
