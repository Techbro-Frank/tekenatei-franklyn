import { createHash } from 'node:crypto';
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

describe('Ventures and the Claude connector', () => {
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

  it('starts with Franklyn Group and its companies', async () => {
    await http().get('/ventures').expect(401);
    const { ventures } = (await http().get('/ventures').set('Cookie', cookie).expect(200)).body;
    const group = ventures.find((v: { kind: string }) => v.kind === 'group');
    expect(group.name).toBe('Franklyn Group');
    const kids = ventures.filter((v: { parentId: string }) => v.parentId === group.id).map((v: { name: string }) => v.name);
    expect(kids).toEqual(['Tekena Advisory Limited', 'Digital literacy platform', 'AI Co-Learner', 'Shoe brand']);
    const { venture } = (await http().post('/ventures').set('Cookie', cookie).send({ name: 'Consulting', parentId: group.id, services: [' Career advice ', ''] }).expect(201)).body;
    expect(venture.services).toEqual(['Career advice']);
    await http().patch(`/ventures/${group.id}`).set('Cookie', cookie).send({ parentId: venture.id }).expect(400);
    await http().delete(`/ventures/${venture.id}`).set('Cookie', cookie).expect(200);
  });

  it('lets Claude connect with OAuth and use The Office through MCP', async () => {
    // Discovery
    await http().post('/mcp').send({}).expect(401).expect('www-authenticate', /resource_metadata=".*\/\.well-known\/oauth-protected-resource"/);
    const meta = (await http().get('/.well-known/oauth-authorization-server').expect(200)).body;
    expect(meta.code_challenge_methods_supported).toEqual(['S256']);

    // Registration only for Claude's callback
    await http().post('/oauth/register').send({ client_name: 'Evil', redirect_uris: ['https://evil.example/cb'] }).expect(400);
    const redirect = 'https://claude.ai/api/mcp/auth_callback';
    const client = (await http().post('/oauth/register').send({ client_name: 'Claude', redirect_uris: [redirect] }).expect(201)).body;

    // Authorize → approval page on the website → approve (needs the owner's browser session)
    const verifier = 'v'.repeat(64);
    const params = { response_type: 'code', client_id: client.client_id, redirect_uri: redirect, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', state: 'xyz' };
    const auth = await http().get('/oauth/authorize').query(params).expect(302);
    expect(auth.headers.location).toMatch(/\/office\/connect\?response_type=code&client_id=/);
    await http().get('/oauth/authorize').query({ ...params, redirect_uri: 'https://claude.ai/other' }).expect(400);
    expect((await http().get('/oauth/request').query(params).set('Cookie', cookie).expect(200)).body).toEqual({ name: 'Claude', redirectHost: 'claude.ai' });
    await http().post('/oauth/approve').send(params).expect(401);
    const back = new URL((await http().post('/oauth/approve').set('Cookie', cookie).send(params).expect(200)).body.redirect);
    expect(back.origin + back.pathname).toBe(redirect);
    expect(back.searchParams.get('state')).toBe('xyz');
    const code = back.searchParams.get('code')!;

    // Token exchange with PKCE (form-encoded, like real clients); codes work once
    await http().post('/oauth/token').type('form').send({ grant_type: 'authorization_code', code, code_verifier: 'wrong'.repeat(10), client_id: client.client_id }).expect(400);
    const code2 = new URL((await http().post('/oauth/approve').set('Cookie', cookie).send(params)).body.redirect).searchParams.get('code')!;
    const tokens = (await http().post('/oauth/token').type('form').send({ grant_type: 'authorization_code', code: code2, code_verifier: verifier, client_id: client.client_id, redirect_uri: redirect }).expect(200)).body;
    expect(tokens).toMatchObject({ token_type: 'Bearer', expires_in: 3600 });
    await http().post('/oauth/token').type('form').send({ grant_type: 'authorization_code', code: code2, code_verifier: verifier }).expect(400);
    const bearer = { Authorization: `Bearer ${tokens.access_token}` };

    // The token works on the normal API, but can't approve more apps
    await http().get('/tasks').set(bearer).expect(200);
    await http().post('/oauth/approve').set(bearer).send(params).expect(403);

    // MCP
    const rpc = async (method: string, params: unknown = {}) => {
      const res = await http().post('/mcp').set(bearer).set('Accept', 'application/json, text/event-stream').send({ jsonrpc: '2.0', id: 1, method, params }).expect(200);
      return res.body.result;
    };
    const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
    expect(init.serverInfo.name).toBe('the-office');
    const { tools } = await rpc('tools/list');
    expect(tools.map((t: { name: string }) => t.name)).toEqual(
      expect.arrayContaining(['get_overview', 'search', 'create_task', 'update_task', 'create_note', 'log_expense', 'create_goal', 'add_shopping_item', 'add_log_entry', 'api_guide', 'office_api']),
    );
    const callTool = async (name: string, args: unknown) => {
      const r = await rpc('tools/call', { name, arguments: args });
      return { error: !!r.isError, data: r.content[0].text as string };
    };

    const task = await callTool('create_task', { title: 'Call the Chairman', date: '2027-01-05', time: '09:30', forPerson: 'The Chairman' });
    expect(task.error).toBe(false);
    expect(JSON.parse(task.data).task).toMatchObject({ title: 'Call the Chairman', startAt: '2027-01-05T08:30:00.000Z', allDay: false });

    const note = JSON.parse((await callTool('create_note', { title: 'Plan', content: '# Big plan\n- [ ] Register **Tekena**\n- Hire' })).data).note;
    expect(note.content).toBe('<h1>Big plan</h1><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>Register <strong>Tekena</strong></p></li></ul><ul><li><p>Hire</p></li></ul>');

    const spent = await callTool('log_expense', { item: 'Bag of water', amount: 500, category: 'food', forPerson: 'Mom', date: '2027-01-03' });
    expect(JSON.parse(spent.data).expense).toMatchObject({ item: 'Bag of water', amount: 500, currency: 'NGN', day: '2027-01-03' });
    expect((await callTool('log_expense', { item: 'x', amount: 1, category: 'Spaceships' })).data).toMatch(/No category called "Spaceships"/);

    const goal = JSON.parse((await callTool('create_goal', { title: 'Launch Tekena Advisory', year: 2027, milestones: ['Register', 'First client'] })).data).goal;
    expect(goal.milestones).toHaveLength(2);
    expect((await callTool('get_overview', {})).error).toBe(false);
    expect(JSON.parse((await callTool('search', { query: 'chairman' })).data).results.length).toBeGreaterThan(0);

    // The general tool can do anything the owner can, except sign-in, approvals and jobs
    const list = JSON.parse((await callTool('office_api', { method: 'GET', path: '/ventures' })).data);
    expect(list.ventures.length).toBeGreaterThan(0);
    expect((await callTool('office_api', { method: 'DELETE', path: `/goals/${goal.id}` })).error).toBe(false);
    expect((await callTool('office_api', { method: 'POST', path: '/auth/change-password', body: {} })).data).toMatch(/not available/);
    expect((await callTool('office_api', { method: 'GET', path: '/tasks/../oauth/connections' })).error).toBe(true);

    // Refresh rotates tokens; Settings can disconnect the app
    const refreshed = (await http().post('/oauth/token').send({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token }).expect(200)).body;
    await http().get('/tasks').set(bearer).expect(401);
    await http().post('/oauth/token').send({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token }).expect(400);
    const { connections } = (await http().get('/oauth/connections').set('Cookie', cookie).expect(200)).body;
    expect(connections).toHaveLength(1);
    expect(connections[0].app).toBe('Claude');
    await http().delete(`/oauth/connections/${connections[0].id}`).set('Cookie', cookie).expect(200);
    await http().get('/tasks').set('Authorization', `Bearer ${refreshed.access_token}`).expect(401);
  });
});
