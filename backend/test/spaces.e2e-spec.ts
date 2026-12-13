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

describe('Spaces and folders', () => {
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
    const res = await http().post('/auth/login').send({ email: 'o@example.com', password: 'pw-long-enough' }).expect(200);
    cookie = res.headers['set-cookie'][0] as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('is private', async () => {
    await http().get('/spaces').expect(401);
    await http().post('/spaces').send({ name: 'X' }).expect(401);
  });

  it('adds the suggested spaces once', async () => {
    const res = await http().post('/spaces/starter').set('Cookie', cookie).expect(201);
    expect(res.body.spaces).toHaveLength(6);
    expect(res.body.spaces[0]).toMatchObject({ name: 'Franklyn Group', folderCount: 3 });
    await http().post('/spaces/starter').set('Cookie', cookie).expect(409);
  });

  it('creates, edits, reorders and deletes a space', async () => {
    await http().post('/spaces').set('Cookie', cookie).send({ name: '  ', icon: 'brain' }).expect(400);
    await http().post('/spaces').set('Cookie', cookie).send({ name: 'Bad', icon: 'nope' }).expect(400);
    const { space } = (await http().post('/spaces').set('Cookie', cookie).send({ name: ' Health ', icon: 'heart', color: 'rose' }).expect(201)).body;
    expect(space).toMatchObject({ name: 'Health', icon: 'heart', color: 'rose', position: 6 });

    await http().patch(`/spaces/${space.id}`).set('Cookie', cookie).send({ description: 'Fitness' }).expect(200);
    const list = (await http().get('/spaces').set('Cookie', cookie).expect(200)).body.spaces;
    const ids = [space.id, ...list.filter((s: { id: string }) => s.id !== space.id).map((s: { id: string }) => s.id)];
    await http().post('/spaces/reorder').set('Cookie', cookie).send({ ids }).expect(200);
    const after = (await http().get('/spaces').set('Cookie', cookie)).body.spaces;
    expect(after[0]).toMatchObject({ id: space.id, description: 'Fitness' });

    await http().delete(`/spaces/${space.id}`).set('Cookie', cookie).expect(200);
    await http().get(`/spaces/${space.id}`).set('Cookie', cookie).expect(404);
  });

  it('nests, moves and deletes folders safely', async () => {
    const { space } = (await http().post('/spaces').set('Cookie', cookie).send({ name: 'Learning' }).expect(201)).body;
    const make = async (name: string, parentId?: string) =>
      (await http().post(`/spaces/${space.id}/folders`).set('Cookie', cookie).send({ name, parentId }).expect(201)).body.folder;
    const a = await make('Courses');
    const b = await make('LLM Apps', a.id);
    const c = await make('Week 1', b.id);
    expect(c.parentId).toBe(b.id);

    // A folder can't go inside itself or its own subfolders.
    await http().patch(`/folders/${a.id}`).set('Cookie', cookie).send({ parentId: c.id }).expect(400);
    await http().patch(`/folders/${a.id}`).set('Cookie', cookie).send({ parentId: a.id }).expect(400);
    // ...or into another space.
    const other = (await http().get('/spaces').set('Cookie', cookie)).body.spaces[0];
    const foreign = (await http().get(`/spaces/${other.id}`).set('Cookie', cookie)).body.folders[0];
    await http().patch(`/folders/${c.id}`).set('Cookie', cookie).send({ parentId: foreign.id }).expect(400);
    await http().post(`/spaces/${space.id}/folders`).set('Cookie', cookie).send({ name: 'X', parentId: foreign.id }).expect(400);

    // Move to top level and rename.
    const moved = (await http().patch(`/folders/${c.id}`).set('Cookie', cookie).send({ parentId: null, name: 'Week one' }).expect(200)).body.folder;
    expect(moved).toMatchObject({ parentId: null, name: 'Week one' });

    // Deleting a folder deletes its subfolders.
    await make('Notes', b.id);
    await http().delete(`/folders/${a.id}`).set('Cookie', cookie).expect(200);
    const left = (await http().get(`/spaces/${space.id}`).set('Cookie', cookie).expect(200)).body.folders;
    expect(left.map((f: { name: string }) => f.name)).toEqual(['Week one']);
  });
});
