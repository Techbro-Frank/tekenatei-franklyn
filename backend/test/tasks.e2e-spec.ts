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

describe('Tasks and calendar', () => {
  let app: INestApplication;
  let cookie: string;
  let db: ReturnType<typeof drizzle<typeof schema>>;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema });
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
    await http().get('/tasks').expect(401);
    await http().get('/people').expect(401);
  });

  it('starts with you and the Chairman, and lets you add people', async () => {
    const list = (await http().get('/people').set('Cookie', cookie).expect(200)).body.people;
    expect(list.map((p: { name: string }) => p.name)).toEqual(['Me', 'The Chairman']);
    const { person } = (await http().post('/people').set('Cookie', cookie).send({ name: 'Mum', color: 'rose' }).expect(201)).body;
    expect(person.position).toBe(2);
    await http().delete(`/people/${list[0].id}`).set('Cookie', cookie).expect(400); // can't remove yourself
    await http().delete(`/people/${person.id}`).set('Cookie', cookie).expect(200);
  });

  it('creates tasks for you by default, finishes and reopens them', async () => {
    const people = (await http().get('/people').set('Cookie', cookie)).body.people;
    const t = (await http().post('/tasks').set('Cookie', cookie).send({ title: 'Call the bank', priority: 'high' }).expect(201)).body.task;
    expect(t).toMatchObject({ personId: people[0].id, status: 'todo', startAt: null, kind: 'task' });

    const forChairman = (
      await http().post('/tasks').set('Cookie', cookie).send({ title: 'Brief the Chairman', personId: people[1].id, startAt: '2026-12-21T09:00:00Z', allDay: false }).expect(201)
    ).body.task;
    expect(forChairman.personId).toBe(people[1].id);

    const done = (await http().patch(`/tasks/${t.id}`).set('Cookie', cookie).send({ status: 'done' }).expect(200)).body.task;
    expect(done.completedAt).not.toBeNull();
    expect(await db.select().from(schema.taskCompletions)).toHaveLength(1);
    const reopened = (await http().patch(`/tasks/${t.id}`).set('Cookie', cookie).send({ status: 'todo' }).expect(200)).body.task;
    expect(reopened.completedAt).toBeNull();
    expect(await db.select().from(schema.taskCompletions)).toHaveLength(0);

    await http().post('/tasks').set('Cookie', cookie).send({ title: 'Bad', startAt: '2026-12-21T10:00:00Z', endAt: '2026-12-21T09:00:00Z' }).expect(400);
    await http().post('/tasks').set('Cookie', cookie).send({ title: 'Bad', repeat: 'daily' }).expect(400);
  });

  it('moves a finished repeating task to its next date', async () => {
    const t = (
      await http().post('/tasks').set('Cookie', cookie).send({ title: 'Morning review', startAt: '2026-12-18T07:00:00Z', allDay: false, repeat: 'weekdays' }).expect(201)
    ).body.task;
    const next = (await http().patch(`/tasks/${t.id}`).set('Cookie', cookie).send({ status: 'done' }).expect(200)).body.task;
    expect(next).toMatchObject({ status: 'todo', startAt: '2026-12-21T07:00:00.000Z', completedAt: null });

    // With an end date that's passed, it finishes for good.
    const last = (
      await http()
        .post('/tasks')
        .set('Cookie', cookie)
        .send({ title: 'Last one', startAt: '2026-12-21T07:00:00Z', repeat: 'daily', repeatUntil: '2026-12-21T23:00:00Z' })
        .expect(201)
    ).body.task;
    expect((await http().patch(`/tasks/${last.id}`).set('Cookie', cookie).send({ status: 'done' })).body.task.status).toBe('done');
  });

  it('lists a calendar range, including events and repeating items', async () => {
    await http()
      .post('/tasks')
      .set('Cookie', cookie)
      .send({ title: 'Board meeting', kind: 'event', startAt: '2026-12-22T10:00:00Z', endAt: '2026-12-22T12:00:00Z', allDay: false, remindMinutes: 30 })
      .expect(201);
    const range = (await http().get('/tasks?from=2026-12-21T00:00:00Z&to=2026-12-28T00:00:00Z').set('Cookie', cookie).expect(200)).body.tasks;
    const titles = range.map((t: { title: string }) => t.title);
    expect(titles).toEqual(expect.arrayContaining(['Brief the Chairman', 'Board meeting', 'Morning review']));
    expect(titles).not.toContain('Call the bank'); // no date

    const later = (await http().get('/tasks?from=2027-03-01T00:00:00Z&to=2027-04-01T00:00:00Z').set('Cookie', cookie)).body.tasks;
    expect(later.map((t: { title: string }) => t.title)).toEqual(['Morning review']); // still repeating
  });
});
