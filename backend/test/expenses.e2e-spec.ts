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

describe('Expenses', () => {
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
    await http().get('/expenses?from=2027-01-01&to=2027-01-31').expect(401);
    await http().get('/expense-categories').expect(401);
  });

  it('starts with useful categories and lets you add your own', async () => {
    const auth = { Cookie: cookie };
    const { categories } = (await http().get('/expense-categories').set(auth).expect(200)).body;
    expect(categories.map((c: { name: string }) => c.name)).toContain('Food & drinks');
    const { category } = (await http().post('/expense-categories').set(auth).send({ name: 'School fees' }).expect(201)).body;
    expect(category).toMatchObject({ name: 'School fees', position: categories.length });
    await http().post('/expense-categories').set(auth).send({ name: 'School fees' }).expect(409);
  });

  it('logs, lists, edits and totals expenses', async () => {
    const auth = { Cookie: cookie };
    const { categories } = (await http().get('/expense-categories').set(auth)).body;
    const food = categories.find((c: { name: string }) => c.name === 'Food & drinks').id;
    const { person } = (await http().post('/people').set(auth).send({ name: 'Mom' }).expect(201)).body;

    const water = (await http().post('/expenses').set(auth).send({ item: 'Bag of water', amount: 500, day: '2027-01-03', categoryId: food }).expect(201)).body.expense;
    expect(water).toMatchObject({ amount: 500, currency: 'NGN', personId: null });
    await http().post('/expenses').set(auth).send({ item: 'Groceries for Mom', amount: 25000.5, day: '2027-01-20', categoryId: food, personId: person.id }).expect(201);
    await http().post('/expenses').set(auth).send({ item: 'Taxi', amount: 40, currency: 'AED', day: '2027-02-02' }).expect(201);
    await http().post('/expenses').set(auth).send({ item: 'Bad', amount: 0, day: '2027-01-03' }).expect(400);
    await http().post('/expenses').set(auth).send({ item: 'Bad', amount: 5, day: '3 Jan' }).expect(400);

    const jan = (await http().get('/expenses?from=2027-01-01&to=2027-01-31').set(auth).expect(200)).body.expenses;
    expect(jan.map((e: { item: string }) => e.item)).toEqual(['Groceries for Mom', 'Bag of water']);

    expect((await http().patch(`/expenses/${water.id}`).set(auth).send({ amount: 600, note: 'Two bags' }).expect(200)).body.expense).toMatchObject({ amount: 600, note: 'Two bags' });

    const summary = (await http().get('/expenses/summary').set(auth).expect(200)).body;
    expect(summary.years).toEqual([2027]);
    expect(summary.months).toEqual([
      { month: '2027-01', currency: 'NGN', total: 25600.5, count: 2 },
      { month: '2027-02', currency: 'AED', total: 40, count: 1 },
    ]);

    // Deleting a category keeps its expenses, uncategorised.
    await http().delete(`/expense-categories/${food}`).set(auth).expect(200);
    const after = (await http().get('/expenses?from=2027-01-01&to=2027-01-31').set(auth)).body.expenses;
    expect(after.every((e: { categoryId: string | null }) => e.categoryId === null)).toBe(true);

    await http().get('/expenses?from=2025-01-01&to=2027-01-31').set(auth).expect(400);
    expect((await http().get('/search?q=bag of').set(auth)).body.results[0]).toMatchObject({ type: 'expense', href: `/office/expenses?month=2027-01&open=${water.id}` });
    await http().delete(`/expenses/${water.id}`).set(auth).expect(200);
    await http().delete(`/expenses/${water.id}`).set(auth).expect(404);
  });
});
