import { PGlite } from '@electric-sql/pglite';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { DB } from '../src/db/database.module.js';
import * as schema from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

// Runs the real API against an in-memory Postgres, so no real database is needed.
describe('POST /messages', () => {
  let app: INestApplication;
  let db: ReturnType<typeof drizzle<typeof schema>>;

  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema });
    await migrate(db, { migrationsFolder: './drizzle' });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DB)
      .useValue(db)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const valid = {
    name: '  Jane Doe ',
    email: 'jane@company.com',
    topic: 'Consulting',
    body: 'Hello, I would like to work with you.',
  };

  it('saves a valid message', async () => {
    const res = await request(app.getHttpServer()).post('/messages').send(valid).expect(201);
    expect(res.body.ok).toBe(true);

    const rows = await db.select().from(schema.messages);
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('Jane Doe'); // spaces trimmed
    expect(rows[0].read).toBe(false);
  });

  it('rejects a bad email', async () => {
    await request(app.getHttpServer()).post('/messages').send({ ...valid, email: 'not-an-email' }).expect(400);
  });

  it('rejects an unknown topic', async () => {
    await request(app.getHttpServer()).post('/messages').send({ ...valid, topic: 'Free money' }).expect(400);
  });

  it('rejects extra fields', async () => {
    await request(app.getHttpServer()).post('/messages').send({ ...valid, read: true }).expect(400);
  });
});
