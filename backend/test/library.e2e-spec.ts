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
import { FilesService } from '../src/files/files.service.js';
import { configureApp } from '../src/setup.js';

describe('Library and shopping list', () => {
  let app: INestApplication;
  let cookie: string;
  const http = () => request(app.getHttpServer());
  const files = {
    enabled: true,
    uploadUrl: vi.fn(async (kind: string) => ({ uploadUrl: 'https://blob.example/put', path: `${kind}s/abc-file` })),
    readUrl: vi.fn(async (p: string | null) => (p ? `https://signed.example/${p}` : null)),
    remove: vi.fn(async () => {}),
  };

  beforeAll(async () => {
    const db = drizzle(new PGlite(), { schema });
    await migrate(db, { migrationsFolder: './drizzle' });
    await db.insert(schema.users).values({ email: 'o@example.com', name: 'Owner', passwordHash: await hashPassword('pw-long-enough') });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DB)
      .useValue(db)
      .overrideProvider(FilesService)
      .useValue(files)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    cookie = (await http().post('/auth/login').send({ email: 'o@example.com', password: 'pw-long-enough' })).headers['set-cookie'][0] as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('is private', async () => {
    for (const path of ['/resources', '/shopping', '/resources/preview?url=https://example.com']) await http().get(path).expect(401);
    await http().post('/files/upload').send({ kind: 'image', name: 'a.png', type: 'image/png', size: 10 }).expect(401);
  });

  it('hands out upload links only for allowed kinds', async () => {
    const ok = await http().post('/files/upload').set('Cookie', cookie).send({ kind: 'document', name: 'Book.pdf', type: 'application/pdf', size: 1000 }).expect(201);
    expect(ok.body).toEqual({ uploadUrl: 'https://blob.example/put', path: 'documents/abc-file' });
    await http().post('/files/upload').set('Cookie', cookie).send({ kind: 'video', name: 'a.mp4', type: 'video/mp4', size: 1 }).expect(400);
  });

  it('refuses to preview private addresses', async () => {
    for (const url of ['http://localhost:3001', 'http://127.0.0.1/', 'http://192.168.1.1', 'ftp://example.com', 'nonsense'])
      await http().get(`/resources/preview?url=${encodeURIComponent(url)}`).set('Cookie', cookie).expect(400);
  });

  it('files resources into spaces and folders, and tracks progress', async () => {
    const { space } = (await http().post('/spaces').set('Cookie', cookie).send({ name: 'AI' })).body;
    const mk = async (name: string, parentId?: string) =>
      (await http().post(`/spaces/${space.id}/folders`).set('Cookie', cookie).send({ name, parentId })).body.folder;
    const courses = await mk('Courses');
    const llm = await mk('LLM Apps', courses.id);

    await http().post('/resources').set('Cookie', cookie).send({ title: 'Nothing' }).expect(400);
    const course = (
      await http()
        .post('/resources')
        .set('Cookie', cookie)
        .send({ title: ' LLM course ', url: 'https://www.deeplearning.ai/x', kind: 'course', folderId: llm.id })
        .expect(201)
    ).body.resource;
    expect(course).toMatchObject({ title: 'LLM course', spaceId: space.id, folderId: llm.id, status: 'want', progress: 0, fileUrl: null });

    const pdf = (
      await http()
        .post('/resources')
        .set('Cookie', cookie)
        .send({ title: 'Paper', kind: 'document', filePath: 'documents/abc-file', fileName: 'paper.pdf', spaceId: space.id })
        .expect(201)
    ).body.resource;
    expect(pdf.fileUrl).toBe('https://signed.example/documents/abc-file');

    // A folder shows what's inside it and inside its subfolders.
    const inCourses = (await http().get(`/resources?folderId=${courses.id}`).set('Cookie', cookie).expect(200)).body.resources;
    expect(inCourses.map((r: { title: string }) => r.title)).toEqual(['LLM course']);
    expect((await http().get(`/resources?spaceId=${space.id}`).set('Cookie', cookie)).body.resources).toHaveLength(2);

    const mid = (await http().patch(`/resources/${course.id}`).set('Cookie', cookie).send({ status: 'active', progress: 40 }).expect(200)).body.resource;
    expect(mid).toMatchObject({ status: 'active', progress: 40, finishedAt: null });
    const done = (await http().patch(`/resources/${course.id}`).set('Cookie', cookie).send({ status: 'done' }).expect(200)).body.resource;
    expect(done.progress).toBe(100);
    expect(done.finishedAt).not.toBeNull();
    await http().patch(`/resources/${course.id}`).set('Cookie', cookie).send({ progress: 101 }).expect(400);

    // Deleting the folder keeps the resource, just unfiled from the folder.
    await http().delete(`/folders/${courses.id}`).set('Cookie', cookie).expect(200);
    const after = (await http().get(`/resources?spaceId=${space.id}`).set('Cookie', cookie)).body.resources;
    expect(after.find((r: { id: string }) => r.id === course.id).folderId).toBeNull();

    await http().delete(`/resources/${pdf.id}`).set('Cookie', cookie).expect(200);
    expect(files.remove).toHaveBeenCalledWith('documents/abc-file');
  });

  it('buys items one at a time', async () => {
    await http().post('/shopping').set('Cookie', cookie).send({ name: 'Watch', price: -5 }).expect(400);
    const item = (
      await http()
        .post('/shopping')
        .set('Cookie', cookie)
        .send({ name: 'Boxer briefs', category: 'Clothing', quantity: 3, price: 4500, size: 'L', imagePath: 'images/abc-file' })
        .expect(201)
    ).body.item;
    expect(item).toMatchObject({ bought: 0, price: 4500, currency: 'NGN', imageSrc: 'https://signed.example/images/abc-file' });

    const buy = (count: number) => http().post(`/shopping/${item.id}/buy`).set('Cookie', cookie).send({ count }).expect(200);
    await buy(1);
    await buy(1);
    expect((await buy(1)).body.item).toMatchObject({ bought: 3, boughtAt: expect.any(String) });
    expect((await buy(1)).body.item.bought).toBe(3); // can't buy more than wanted
    expect((await buy(-1)).body.item).toMatchObject({ bought: 2, boughtAt: null });

    // A picture from the web is used when nothing was uploaded.
    const watch = (
      await http().post('/shopping').set('Cookie', cookie).send({ name: 'Wrist watch', imageUrl: 'https://img.example/w.jpg' }).expect(201)
    ).body.item;
    expect(watch.imageSrc).toBe('https://img.example/w.jpg');

    const edited = (await http().patch(`/shopping/${item.id}`).set('Cookie', cookie).send({ quantity: 1 }).expect(200)).body.item;
    expect(edited).toMatchObject({ quantity: 1, bought: 1, boughtAt: expect.any(String) });

    expect((await http().get('/shopping').set('Cookie', cookie)).body.items).toHaveLength(2);
    await http().delete(`/shopping/${item.id}`).set('Cookie', cookie).expect(200);
    expect(files.remove).toHaveBeenCalledWith('images/abc-file');
  });
});
