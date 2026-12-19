import { PGlite } from '@electric-sql/pglite';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { DB } from '../src/db/database.module.js';
import * as schema from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

describe('Opportunities', () => {
  let app: INestApplication;
  let cookie: string;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const db = drizzle(new PGlite(), { schema });
    await migrate(db, { migrationsFolder: './drizzle' });
    await db.insert(schema.users).values({ email: 'o@example.com', name: 'Owner', passwordHash: await hashPassword('pw-long-enough') });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(DB).useValue(db).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    cookie = (await http().post('/auth/login').send({ email: 'o@example.com', password: 'pw-long-enough' })).headers['set-cookie'][0] as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('tracks opportunities, imports sheets without losing progress, and copies to next year', async () => {
    const auth = { Cookie: cookie };
    await http().get('/opportunities').expect(401);
    const rows = [
      { code: 'G01', category: 'Grant & Pitch', name: 'TEF Entrepreneurship Programme 2027', deadline: '2027-03-01', startDate: '2027-01-01', dateStatus: 'expected', fit: 'high', link: 'https://www.tefconnect.com', students: 'Yes', projectIdeas: '—' },
      { code: 'O09', category: 'Event: Oil & Gas', name: 'PNC Forum 2027', startDate: '2027-11-29', endDate: '2027-12-02', fit: 'very_high' },
    ];
    expect((await http().post('/opportunities/import').set(auth).send({ rows }).expect(201)).body).toEqual({ added: 2, updated: 0 });
    const { opportunities } = (await http().get('/opportunities').set(auth).expect(200)).body;
    const tef = opportunities.find((o: { code: string }) => o.code === 'G01');
    expect(tef).toMatchObject({ status: 'not_started', projectIdeas: null, students: 'Yes' });

    await http().patch(`/opportunities/${tef.id}`).set(auth).send({ status: 'applied', notes: 'Submitted on TEFConnect' }).expect(200);
    // Re-importing updates details but keeps my progress
    expect((await http().post('/opportunities/import').set(auth).send({ rows: [{ ...rows[0], deadline: '2027-03-02', status: 'not_started' }] }).expect(201)).body).toEqual({ added: 0, updated: 1 });
    const again = (await http().get('/opportunities').set(auth)).body.opportunities.find((o: { id: string }) => o.id === tef.id);
    expect(again).toMatchObject({ deadline: '2027-03-02', status: 'applied', notes: 'Submitted on TEFConnect' });

    const next = (await http().post(`/opportunities/${tef.id}/next-year`).set(auth).expect(201)).body.opportunity;
    expect(next).toMatchObject({ name: 'TEF Entrepreneurship Programme 2028', startDate: '2028-01-01', deadline: '2028-03-02', status: 'not_started', notes: null, dateStatus: 'expected' });

    await http().post('/opportunities').set(auth).send({ name: 'Bad', deadline: '1 Mar 2027' }).expect(400);
    await http().post('/opportunities').set(auth).send({ name: 'Bad', link: 'javascript:alert(1)' }).expect(400);
    expect((await http().get('/search?q=PNC').set(auth)).body.results[0]).toMatchObject({ type: 'opportunity' });
    await http().delete(`/opportunities/${next.id}`).set(auth).expect(200);
  });
});
