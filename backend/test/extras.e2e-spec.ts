import { PGlite } from '@electric-sql/pglite';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import request from 'supertest';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { DB } from '../src/db/database.module.js';
import * as schema from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

describe('Search, export, email and scheduled jobs', () => {
  let app: INestApplication;
  let cookie: string;
  const http = () => request(app.getHttpServer());
  const sent: { subject: string; to: string[]; reply_to?: string; html: string }[] = [];
  const realFetch = globalThis.fetch;
  const goalYear = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
  const cron = { Authorization: 'Bearer test-cron-secret-0123456789' };

  beforeAll(async () => {
    process.env.CRON_SECRET = 'test-cron-secret-0123456789';
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (String(url).startsWith('https://api.resend.com')) {
        if (!process.env.RESEND_API_KEY) throw new Error('should not send without a key');
        sent.push(JSON.parse(init!.body as string));
        return new Response('{"id":"x"}', { status: 200 });
      }
      return realFetch(url, init);
    });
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
    vi.unstubAllGlobals();
    delete process.env.CRON_SECRET;
    delete process.env.RESEND_API_KEY;
    await app.close();
  });

  it('keeps search, export and email settings private', async () => {
    await http().get('/search?q=plan').expect(401);
    await http().get('/export').expect(401);
    await http().get('/email/status').expect(401);
  });

  it('finds things across The Office', async () => {
    const auth = { Cookie: cookie };
    await http().post('/notes').set(auth).send({ title: 'Budget ideas', content: '<p>x</p>', text: 'Talk to the Chairman about the 2027 budget plan.' }).expect(201);
    await http().post('/tasks').set(auth).send({ title: 'Draft budget memo' }).expect(201);
    const { goal } = (await http().post('/goals').set(auth).send({ title: 'Grow revenue', year: goalYear })).body;
    await http().post(`/goals/${goal.id}/milestones`).set(auth).send({ title: 'Approve the budget' }).expect(201);
    await http().post('/messages').send({ name: 'Ada', email: 'ada@example.com', topic: 'Collaboration', body: 'I would like to talk about your budget tool and how we can work together.' }).expect(201);

    const { results } = (await http().get('/search?q=budget').set(auth).expect(200)).body;
    const types = results.map((r: { type: string }) => r.type).sort();
    expect(types).toEqual(['goal', 'message', 'note', 'task']);
    expect(results.find((r: { type: string }) => r.type === 'note').detail).toContain('budget plan');
    expect(results.find((r: { type: string }) => r.type === 'goal')).toMatchObject({ detail: 'Milestone: Approve the budget', href: `/office/goals?year=${goalYear}&open=${goal.id}` });

    // Wildcards are taken literally; too-short queries are refused.
    expect((await http().get('/search?q=%25%25').set(auth).expect(200)).body.results).toEqual([]);
    await http().get('/search?q=a').set(auth).expect(400);
  });

  it('exports a backup without the password hash', async () => {
    const res = await http().get('/export').set('Cookie', cookie).expect(200);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="the-office-backup-/);
    expect(res.body.data.notes.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('only lets the scheduler run jobs, and needs email to be set up', async () => {
    await http().post('/cron/digest').expect(401);
    await http().post('/cron/digest').set('Authorization', 'Bearer wrong').expect(401);
    expect((await http().post('/cron/digest').set(cron).expect(201)).body).toEqual({ sent: false });
    expect((await http().get('/email/status').set('Cookie', cookie)).body).toMatchObject({ configured: false, scheduler: true, to: 'o@example.com' });
    await http().post('/email/test').set('Cookie', cookie).expect(503);
  });

  it('sends the daily digest once a day', async () => {
    process.env.RESEND_API_KEY = 're_test';
    sent.length = 0;
    await http().post('/tasks').set('Cookie', cookie).send({ title: 'Call <the> bank', startAt: new Date().toISOString(), allDay: true, priority: 'high' }).expect(201);
    expect((await http().post('/cron/digest').set(cron)).body).toEqual({ sent: true });
    expect((await http().post('/cron/digest').set(cron)).body).toEqual({ sent: false, reason: 'already sent today' });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toEqual(['o@example.com']);
    expect(sent[0]!.subject).toMatch(/^Your day, .+: 1 task/);
    expect(sent[0]!.html).toContain('Call &lt;the&gt; bank');
    expect(sent[0]!.html).toContain('Grow revenue');

    const preview = await http().get('/email/preview').set('Cookie', cookie).expect(200);
    expect(preview.headers['content-type']).toMatch(/text\/html/);
    await http().post('/email/test').set('Cookie', cookie).expect(201);
    expect(sent.at(-1)!.subject).toMatch(/^\[Test\] /);
  });

  it('emails reminders once, when they come due', async () => {
    sent.length = 0;
    const soon = new Date(Date.now() + 10 * 60_000).toISOString();
    await http().post('/tasks').set('Cookie', cookie).send({ title: 'Board meeting', kind: 'event', startAt: soon, endAt: new Date(Date.now() + 70 * 60_000).toISOString(), allDay: false, remindMinutes: 15 }).expect(201);
    await http().post('/tasks').set('Cookie', cookie).send({ title: 'Later thing', startAt: new Date(Date.now() + 5 * 3_600_000).toISOString(), allDay: false, remindMinutes: 15 }).expect(201);
    expect((await http().post('/cron/reminders').set(cron)).body).toEqual({ sent: 1 });
    expect((await http().post('/cron/reminders').set(cron)).body).toEqual({ sent: 0 });
    expect(sent.map((m) => m.subject)).toEqual(['Reminder: Board meeting']);
  });

  it('emails the owner when a contact message arrives', async () => {
    sent.length = 0;
    await http().post('/messages').send({ name: 'Bola', email: 'bola@example.com', topic: 'Business opportunity', body: 'Are you available for a project next month? Let us talk soon.' }).expect(201);
    expect(sent[0]).toMatchObject({ subject: 'New message from Bola: Business opportunity', reply_to: 'bola@example.com' });
  });
});
