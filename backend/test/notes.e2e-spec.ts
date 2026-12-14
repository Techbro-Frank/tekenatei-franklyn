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

describe('Notes and notepad', () => {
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

  it('is private', async () => {
    await http().get('/notes').expect(401);
    await http().get('/notes/notepad').expect(401);
  });

  it('creates, files, pins, edits and deletes documents', async () => {
    const { space } = (await http().post('/spaces').set('Cookie', cookie).send({ name: 'Group' })).body;
    const { folder } = (await http().post(`/spaces/${space.id}/folders`).set('Cookie', cookie).send({ name: 'Strategy' })).body;

    const a = (await http().post('/notes').set('Cookie', cookie).send({ title: 'Plan 2027', content: '<p>Grow</p>', text: 'Grow', folderId: folder.id }).expect(201)).body.note;
    expect(a).toMatchObject({ title: 'Plan 2027', spaceId: space.id, folderId: folder.id, kind: 'doc' });
    const b = (await http().post('/notes').set('Cookie', cookie).send({}).expect(201)).body.note;
    expect(b.title).toBe('');

    // Big documents save (over the default 100 KB body limit).
    const big = '<p>' + 'x'.repeat(500_000) + '</p>';
    await http().patch(`/notes/${b.id}`).set('Cookie', cookie).send({ content: big, text: 'x'.repeat(1000) }).expect(200);
    expect((await http().get(`/notes/${b.id}`).set('Cookie', cookie).expect(200)).body.note.content).toHaveLength(big.length);

    await http().patch(`/notes/${a.id}`).set('Cookie', cookie).send({ pinned: true }).expect(200);
    const list = (await http().get('/notes').set('Cookie', cookie).expect(200)).body.notes;
    expect(list[0]).toMatchObject({ id: a.id, pinned: true, preview: 'Grow' });
    expect(list[0].content).toBeUndefined();
    expect(list[1].preview).toHaveLength(240);
    expect((await http().get(`/notes?spaceId=${space.id}`).set('Cookie', cookie)).body.notes).toHaveLength(1);

    // Moving to another space clears the folder.
    const { space: other } = (await http().post('/spaces').set('Cookie', cookie).send({ name: 'Other' })).body;
    const moved = (await http().patch(`/notes/${a.id}`).set('Cookie', cookie).send({ spaceId: other.id }).expect(200)).body.note;
    expect(moved).toMatchObject({ spaceId: other.id, folderId: null });
    await http().patch(`/notes/${a.id}`).set('Cookie', cookie).send({ spaceId: other.id, folderId: folder.id }).expect(400);

    await http().delete(`/notes/${a.id}`).set('Cookie', cookie).expect(200);
    await http().get(`/notes/${a.id}`).set('Cookie', cookie).expect(404);
  });

  it('keeps one notepad that is not listed with documents', async () => {
    expect((await http().get('/notes/notepad').set('Cookie', cookie).expect(200)).body.notepad.content).toBe('');
    await http().put('/notes/notepad').set('Cookie', cookie).send({ content: 'Call the Chairman' }).expect(200);
    expect((await http().get('/notes/notepad').set('Cookie', cookie)).body.notepad.content).toBe('Call the Chairman');
    const list = (await http().get('/notes').set('Cookie', cookie)).body.notes;
    expect(list.every((n: { title: string }) => n.title !== 'Notepad')).toBe(true);
  });
});
