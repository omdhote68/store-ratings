import 'reflect-metadata';

// The tests drop and recreate the schema, so they only ever use a dedicated test database.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/store_ratings_test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123';
process.env.COOKIE_SECURE = 'false';

import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

jest.setTimeout(60_000);

const PASSWORD = 'Password@123';
let app: NestExpressApplication;
let db: DataSource;

const http = () => app.getHttpServer();
const agent = () => request.agent(http());
async function loginAs(email: string, password = PASSWORD) {
  const a = agent();
  await a.post('/api/auth/login').send({ email, password }).expect(200);
  return a;
}
const person = (email: string, extra: object = {}) => ({
  name: 'A Sufficiently Long Name',
  email,
  address: '1 Test Street',
  password: PASSWORD,
  ...extra,
});

beforeAll(async () => {
  jest.spyOn(ThrottlerGuard.prototype, 'canActivate').mockResolvedValue(true);
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();

  db = app.get(DataSource);
  await db.dropDatabase();
  await db.runMigrations();
  await db.query(
    `INSERT INTO users (name, email, password_hash, address, role) VALUES ($1, $2, $3, $4, 'ADMIN')`,
    ['System Administrator One', 'admin@test.com', await bcrypt.hash(PASSWORD, 4), 'HQ'],
  );
});

afterAll(() => app?.close());

describe('sign up and sign in', () => {
  it.each([
    ['empty name', { name: '   ' }],
    ['invalid email', { email: 'nope' }],
    ['address of 401 characters', { address: 'a'.repeat(401) }],
    ['empty address', { address: '   ' }],
    ['password of 7 characters', { password: 'Abc@12' + 'x' }],
    ['password of 17 characters', { password: 'A@' + 'x'.repeat(15) }],
    ['password without uppercase', { password: 'password@123' }],
    ['password without special character', { password: 'Password123' }],
    ['a role chosen by the client', { role: 'ADMIN' }],
  ])('rejects %s', async (_, bad) => {
    await request(http()).post('/api/auth/signup').send(person('bad@test.com', bad)).expect(400);
  });

  it('accepts boundary values and creates a normal user', async () => {
    const res = await request(http())
      .post('/api/auth/signup')
      .send(person('Edge@Test.com', { name: 'a'.repeat(20), address: 'b'.repeat(400), password: 'Abcdef@1' }))
      .expect(201);
    expect(res.body).toMatchObject({ role: 'USER', email: 'edge@test.com' });
    expect(res.body.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Strict/);
  });

  it('accepts account names shorter than 20 and longer than 60 characters', async () => {
    const short = await request(http())
      .post('/api/auth/signup')
      .send(person('short-name@test.com', { name: 'Sam' }))
      .expect(201);
    const longName = 'A'.repeat(100);
    const long = await request(http())
      .post('/api/auth/signup')
      .send(person('long-name@test.com', { name: longName }))
      .expect(201);

    expect(short.body.name).toBe('Sam');
    expect(long.body.name).toBe(longName);
  });

  it('treats email as case-insensitive and unique', async () => {
    await request(http()).post('/api/auth/signup').send(person('EDGE@test.com')).expect(409);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const a = await request(http()).post('/api/auth/login').send({ email: 'admin@test.com', password: 'x' }).expect(401);
    const b = await request(http()).post('/api/auth/login').send({ email: 'who@test.com', password: 'x' }).expect(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it('requires a session and ends it on logout', async () => {
    await request(http()).get('/api/auth/me').expect(401);
    const a = await loginAs('admin@test.com');
    await a.get('/api/auth/me').expect(200);
    await a.post('/api/auth/logout').expect(204);
    await a.get('/api/auth/me').expect(401);
  });

  it('changes a password, keeping this session and ending the others', async () => {
    await request(http()).post('/api/auth/signup').send(person('pw@test.com')).expect(201);
    const here = await loginAs('pw@test.com');
    const elsewhere = await loginAs('pw@test.com');
    const change = (body: object) => here.patch('/api/auth/password').send(body);

    await change({ currentPassword: 'wrong', newPassword: 'Changed@123' }).expect(400);
    await change({ currentPassword: PASSWORD, newPassword: 'weak' }).expect(400);
    await change({ currentPassword: PASSWORD, newPassword: 'Changed@123' }).expect(204);

    await here.get('/api/auth/me').expect(200);
    await elsewhere.get('/api/auth/me').expect(401);
    await request(http()).post('/api/auth/login').send({ email: 'pw@test.com', password: PASSWORD }).expect(401);
    await loginAs('pw@test.com', 'Changed@123');
  });
});

describe('administrator', () => {
  let admin: ReturnType<typeof agent>;
  let ownerId: number;

  beforeAll(async () => {
    admin = await loginAs('admin@test.com');
  });

  it('adds users of every role', async () => {
    const owner = await admin.post('/api/admin/users').send(person('owner@test.com', { role: 'STORE_OWNER' })).expect(201);
    ownerId = owner.body.id;
    await admin.post('/api/admin/users').send(person('user@test.com', { role: 'USER' })).expect(201);
    await admin.post('/api/admin/users').send(person('admin2@test.com', { role: 'ADMIN' })).expect(201);
    await admin.post('/api/admin/users').send(person('short-admin@test.com', { name: 'Sam', role: 'USER' })).expect(400);
    await admin.post('/api/admin/users').send(person('x@test.com', { role: 'ROOT' })).expect(400);
  });

  it('adds stores and enforces the owner rules', async () => {
    const store = (email: string, extra: object = {}) => ({
      name: 'Alpha Store With A Long Name',
      email,
      address: '5 Alpha Lane',
      ...extra,
    });
    const userId = (await admin.get('/api/admin/users?email=user@test.com')).body.items[0].id;

    expect((await admin.get('/api/admin/owners/available')).body).toHaveLength(1);
    await admin.post('/api/admin/stores').send(store('a@store.com', { ownerId: userId })).expect(400);
    await admin.post('/api/admin/stores').send(store('a@store.com', { ownerId })).expect(201);
    expect((await admin.get('/api/admin/owners/available')).body).toHaveLength(0);
    await admin.post('/api/admin/stores').send(store('b@store.com', { ownerId })).expect(400);
    await admin.post('/api/admin/stores').send(store('A@store.com')).expect(409);
    await admin
      .post('/api/admin/stores')
      .send({ name: 'Beta Store With A Long Name', email: 'b@store.com', address: '9 Beta Road' })
      .expect(201);
  });

  it('shows totals', async () => {
    const res = await admin.get('/api/admin/stats').expect(200);
    expect(res.body).toEqual({ users: 8, stores: 2, ratings: 0 });
  });

  it('filters and sorts users', async () => {
    const byRole = await admin.get('/api/admin/users?role=ADMIN&sortBy=email&order=desc').expect(200);
    expect(byRole.body.items.map((u: any) => u.email)).toEqual(['admin@test.com', 'admin2@test.com'].sort().reverse());
    const combined = await admin.get('/api/admin/users?name=sufficiently&email=OWNER&address=test%20street').expect(200);
    expect(combined.body.total).toBe(1);
  });

  it('treats search wildcards and injection attempts as plain text', async () => {
    for (const q of ['name=%25', 'name=_', "name=' OR 1=1 --"]) {
      expect((await admin.get(`/api/admin/users?${q}`).expect(200)).body.total).toBe(0);
    }
    await admin.get('/api/admin/users?sortBy=passwordHash').expect(400);
    await admin.get('/api/admin/stores?sortBy=id;drop').expect(400);
    await admin.get('/api/admin/users?limit=1000').expect(400);
  });

  it('paginates', async () => {
    const res = await admin.get('/api/admin/users?limit=4&page=2').expect(200);
    expect(res.body).toMatchObject({ total: 8, page: 2, limit: 4 });
    expect(res.body.items).toHaveLength(4);
  });

  it('never exposes password hashes', async () => {
    const res = await admin.get(`/api/admin/users/${ownerId}`).expect(200);
    const list = await admin.get('/api/admin/users').expect(200);
    expect(JSON.stringify([res.body, list.body])).not.toMatch(/password|\$2[aby]\$/i);
  });
});

describe('ratings', () => {
  let user: ReturnType<typeof agent>;
  let user2: ReturnType<typeof agent>;
  let owner: ReturnType<typeof agent>;
  let admin: ReturnType<typeof agent>;
  let alpha: number;

  beforeAll(async () => {
    [user, user2, owner, admin] = await Promise.all(
      ['user@test.com', 'edge@test.com', 'owner@test.com', 'admin@test.com'].map((email) =>
        loginAs(email, email === 'edge@test.com' ? 'Abcdef@1' : PASSWORD),
      ),
    );
    alpha = (await user.get('/api/stores?name=alpha')).body.items[0].id;
  });

  it('searches stores by name and address', async () => {
    expect((await user.get('/api/stores?name=beta')).body.total).toBe(1);
    expect((await user.get('/api/stores?address=alpha%20lane')).body.total).toBe(1);
    expect((await user.get('/api/stores?name=alpha&address=beta')).body.total).toBe(0);
  });

  it.each([0, 6, 3.5, '4', null])('rejects a rating of %p', async (value) => {
    await user.put(`/api/stores/${alpha}/rating`).send({ value }).expect(400);
  });

  it('submits, then modifies, without creating a second rating', async () => {
    await user.put(`/api/stores/${alpha}/rating`).send({ value: 2 }).expect(200);
    const changed = await user.put(`/api/stores/${alpha}/rating`).send({ value: 5 }).expect(200);
    expect(changed.body).toMatchObject({ myRating: 5, rating: 5 });
    await user2.put(`/api/stores/${alpha}/rating`).send({ value: 2 }).expect(200);
    expect((await admin.get('/api/admin/stats')).body.ratings).toBe(2);
  });

  it('shows the overall rating and each user their own, with unrated stores sorted last', async () => {
    for (const order of ['asc', 'desc']) {
      const { items } = (await user.get(`/api/stores?sortBy=rating&order=${order}`)).body;
      expect(items[0]).toMatchObject({ rating: 3.5, myRating: 5 });
      expect(items[1]).toMatchObject({ rating: null, myRating: null });
    }
    expect((await user2.get('/api/stores?sortBy=myRating')).body.items[0].myRating).toBe(2);
    expect((await admin.get('/api/admin/stores?sortBy=rating')).body.items[0].rating).toBe(3.5);
  });

  it('returns 404 for an unknown store', async () => {
    await user.put('/api/stores/999999/rating').send({ value: 3 }).expect(404);
  });

  it('gives the owner the raters and the average, sortable', async () => {
    const res = await owner.get('/api/owner/dashboard?sortBy=rating&order=desc').expect(200);
    expect(res.body.averageRating).toBe(3.5);
    expect(res.body.raters.items.map((r: any) => r.rating)).toEqual([5, 2]);
  });

  it("shows the owner's rating in the admin user detail", async () => {
    const id = (await admin.get('/api/admin/users?role=STORE_OWNER')).body.items[0].id;
    expect((await admin.get(`/api/admin/users/${id}`)).body.rating).toBe(3.5);
  });

  it('blocks every role from the others', async () => {
    for (const a of [user, owner]) {
      await a.get('/api/admin/stats').expect(403);
      await a.post('/api/admin/users').send(person('z@test.com', { role: 'ADMIN' })).expect(403);
    }
    for (const a of [admin, owner]) await a.put(`/api/stores/${alpha}/rating`).send({ value: 1 }).expect(403);
    await user.get('/api/owner/dashboard').expect(403);
  });
});

describe('database constraints', () => {
  it('rejects bad data even without the API', async () => {
    await expect(db.query('UPDATE ratings SET value = 9')).rejects.toThrow(/check constraint/);
    await expect(
      db.query(`INSERT INTO users (name, email, password_hash, address) VALUES ('x', 'short-name-db@test.com', 'x', 'x')`),
    ).resolves.toBeDefined();
    await expect(db.query(`UPDATE stores SET name = 'x'`)).rejects.toThrow(/check constraint/);
  });
});
