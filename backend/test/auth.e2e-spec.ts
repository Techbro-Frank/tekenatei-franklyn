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

const EMAIL = 'owner@example.com';
const PASSWORD = 'correct horse battery';

describe('Auth and the Office inbox', () => {
  let app: INestApplication;
  let db: ReturnType<typeof drizzle<typeof schema>>;

  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema });
    await migrate(db, { migrationsFolder: './drizzle' });
    await db.insert(schema.users).values({ email: EMAIL, name: 'Owner', passwordHash: await hashPassword(PASSWORD) });
    await db.insert(schema.messages).values({ name: 'A', email: 'a@example.com', topic: 'Consulting', body: 'Hi' });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(DB).useValue(db).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const login = (email: string, password: string) =>
    request(app.getHttpServer()).post('/auth/login').send({ email, password });

  it('rejects a wrong password and an unknown email the same way', async () => {
    const a = await login(EMAIL, 'nope');
    const b = await login('nobody@example.com', 'nope');
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it('keeps the inbox private without a session', async () => {
    await request(app.getHttpServer()).get('/messages').expect(401);
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('signs in with an httpOnly cookie, reads the inbox, and signs out', async () => {
    const res = await login(' Owner@Example.com ', PASSWORD).expect(200);
    const cookie = res.headers['set-cookie'][0] as string;
    expect(cookie).toMatch(/tf_session=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(res.body.user).toEqual({ id: expect.any(String), email: EMAIL, name: 'Owner' });
    expect(JSON.stringify(res.body)).not.toMatch(/hash/i);

    const me = await request(app.getHttpServer()).get('/auth/me').set('Cookie', cookie).expect(200);
    expect(me.body.user.email).toBe(EMAIL);

    const inbox = await request(app.getHttpServer()).get('/messages').set('Cookie', cookie).expect(200);
    expect(inbox.body.messages).toHaveLength(1);
    await request(app.getHttpServer())
      .patch(`/messages/${inbox.body.messages[0].id}`)
      .set('Cookie', cookie)
      .send({ read: true })
      .expect(200);

    await request(app.getHttpServer()).post('/auth/logout').set('Cookie', cookie).expect(200);
    await request(app.getHttpServer()).get('/auth/me').set('Cookie', cookie).expect(401);
  });

  it('changes the password and signs out other browsers', async () => {
    const a = (await login(EMAIL, PASSWORD).expect(200)).headers['set-cookie'][0] as string;
    const b = (await login(EMAIL, PASSWORD).expect(200)).headers['set-cookie'][0] as string;
    await request(app.getHttpServer())
      .post('/auth/change-password')
      .set('Cookie', a)
      .send({ currentPassword: 'wrong', newPassword: 'a new long password' })
      .expect(401);
    await request(app.getHttpServer())
      .post('/auth/change-password')
      .set('Cookie', a)
      .send({ currentPassword: PASSWORD, newPassword: 'a new long password' })
      .expect(200);
    await request(app.getHttpServer()).get('/auth/me').set('Cookie', a).expect(200);
    await request(app.getHttpServer()).get('/auth/me').set('Cookie', b).expect(401);
    await login(EMAIL, PASSWORD).expect(401);
    await login(EMAIL, 'a new long password').expect(200);
  });

  it('locks the account after 5 wrong passwords', async () => {
    for (let i = 0; i < 5; i++) await login(EMAIL, 'wrong').expect(401);
    await login(EMAIL, 'a new long password').expect(429);
  });
});
