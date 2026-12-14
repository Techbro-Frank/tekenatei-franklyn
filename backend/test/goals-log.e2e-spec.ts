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
import { dayKey } from '../src/log/log.service.js';
import { configureApp } from '../src/setup.js';

describe('Goals and the daily log', () => {
  let app: INestApplication;
  let cookie: string;
  const http = () => request(app.getHttpServer());
  const today = dayKey(new Date());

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
    await http().get('/goals').expect(401);
    await http().get(`/log?from=${today}&to=${today}`).expect(401);
  });

  it('works out goal progress from milestones, tasks and learning', async () => {
    const { goal } = (await http().post('/goals').set('Cookie', cookie).send({ title: 'Launch Franklyn Group', year: 2027, priority: 'high' }).expect(201)).body;
    expect(goal).toMatchObject({ progress: 0, manual: true, milestones: [] });

    // With nothing linked, progress is set by hand.
    expect((await http().patch(`/goals/${goal.id}`).set('Cookie', cookie).send({ progress: 30 })).body.goal.progress).toBe(30);

    let g = (await http().post(`/goals/${goal.id}/milestones`).set('Cookie', cookie).send({ title: 'Register the company' }).expect(201)).body.goal;
    g = (await http().post(`/goals/${goal.id}/milestones`).set('Cookie', cookie).send({ title: 'Hire a CTO' })).body.goal;
    expect(g).toMatchObject({ manual: false, progress: 0 });
    g = (await http().patch(`/milestones/${g.milestones[0].id}`).set('Cookie', cookie).send({ done: true }).expect(200)).body.goal;
    expect(g.progress).toBe(50);

    // A linked task and a half-done course join the steps: (1 + 0 + 0 + 0.5) / 4.
    const { task } = (await http().post('/tasks').set('Cookie', cookie).send({ title: 'Draft the plan', goalId: goal.id })).body;
    const { resource } = (
      await http().post('/resources').set('Cookie', cookie).send({ title: 'Strategy course', url: 'https://example.com/c', kind: 'course', status: 'active', progress: 50, goalId: goal.id })
    ).body;
    expect(resource.goalId).toBe(goal.id);
    g = (await http().get(`/goals/${goal.id}`).set('Cookie', cookie)).body.goal;
    expect(g.progress).toBe(38);
    expect(g.tasks.map((t: { title: string }) => t.title)).toEqual(['Draft the plan']);

    await http().patch(`/tasks/${task.id}`).set('Cookie', cookie).send({ status: 'done' });
    expect((await http().get(`/goals/${goal.id}`).set('Cookie', cookie)).body.goal.progress).toBe(63);

    // Achieved means 100%.
    g = (await http().patch(`/goals/${goal.id}`).set('Cookie', cookie).send({ status: 'achieved' })).body.goal;
    expect(g).toMatchObject({ progress: 100, achievedAt: expect.any(String) });

    const list = (await http().get('/goals?year=2027').set('Cookie', cookie).expect(200)).body;
    expect(list.goals).toHaveLength(1);
    expect(list.years).toEqual([2027]);
    expect((await http().get('/goals?year=2028').set('Cookie', cookie)).body.goals).toHaveLength(0);
  });

  it('records the day: activity, entries, reflection and streak', async () => {
    await http().put(`/log/days/${today}`).set('Cookie', cookie).send({ reflection: 'Good day.', mood: 4 }).expect(200);
    await http().put(`/log/days/${today}`).set('Cookie', cookie).send({ mood: 5 }).expect(200); // keeps the reflection
    const { entry } = (await http().post(`/log/days/${today}/entries`).set('Cookie', cookie).send({ text: 'Met the Chairman' }).expect(201)).body;
    await http().put('/log/days/not-a-date').set('Cookie', cookie).send({ mood: 3 }).expect(400);

    const [day] = (await http().get(`/log?from=${today}&to=${today}`).set('Cookie', cookie).expect(200)).body.days;
    expect(day).toMatchObject({ day: today, reflection: 'Good day.', mood: 5 });
    expect(day.entries.map((e: { text: string }) => e.text)).toEqual(['Met the Chairman']);
    const types = day.activity.map((a: { type: string }) => a.type);
    expect(types).toEqual(expect.arrayContaining(['task', 'milestone', 'goal', 'resource']));

    const summary = (await http().get('/log/summary').set('Cookie', cookie).expect(200)).body;
    expect(summary.streak.current).toBe(1);
    expect(summary.heat[today]).toBeGreaterThan(3);

    await http().delete(`/log/entries/${entry.id}`).set('Cookie', cookie).expect(200);
    await http().get('/log?from=2026-01-01&to=2026-12-31').set('Cookie', cookie).expect(400); // too long
  });
});
