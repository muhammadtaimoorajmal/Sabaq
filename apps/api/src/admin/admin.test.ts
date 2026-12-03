import {
  adminClassSchema,
  adminOverviewSchema,
  adminPageSchema,
  adminUserSchema,
} from '@sabaq/shared';
import type { Express } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { UserModel } from '../db/models/index.js';
import { AdminService } from './service.js';
import { useTestDatabase } from '../test/database.js';
import { MemoryMailer, memoryLogger, testConfig } from '../test/helpers.js';

useTestDatabase();

const NOW = new Date('2026-11-26T05:00:00.000Z');
const PASSWORD = 'correct horse battery';
let app: Express;
let logs: ReturnType<typeof memoryLogger>;

async function register(name: string) {
  const email = `${name.toLowerCase().replace(/\W/g, '')}@example.com`;
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: PASSWORD })
    .expect(201);
  return {
    id: String(response.body.user.id),
    email,
    auth: `Bearer ${String(response.body.accessToken)}`,
  };
}

const as = (auth: string) => ({
  get: (path: string) => request(app).get(`/api/admin${path}`).set('Authorization', auth),
  patch: (path: string, body: object) =>
    request(app).patch(`/api/admin${path}`).set('Authorization', auth).send(body),
});

let admin: Awaited<ReturnType<typeof register>>;
let zara: Awaited<ReturnType<typeof register>>;

beforeEach(async () => {
  logs = memoryLogger();
  app = createApp({
    config: testConfig({ AUTH_RATE_LIMIT_MAX: '1000' }),
    logger: logs.logger,
    mailer: new MemoryMailer(),
    now: () => NOW,
  });
  admin = await register('Ayesha Admin');
  zara = await register('Zara Ahmed');
  await UserModel.updateOne({ _id: admin.id }, { platformRole: 'admin' });
});

describe('admin console', () => {
  it('is only for admins', async () => {
    await request(app).get('/api/admin/overview').expect(401);
    const refused = await as(zara.auth).get('/overview').expect(403);
    expect(refused.body.error.code).toBe('forbidden');
    await as(zara.auth).get('/users').expect(403);
    await as(zara.auth).patch(`/users/${admin.id}`, { suspended: true }).expect(403);
  });

  it('gives an overview of the platform', async () => {
    await request(app)
      .post('/api/classes')
      .set('Authorization', zara.auth)
      .send({ name: 'BSCS 5A', program: 'BSCS', term: 'Fall 2026', timeZone: 'Asia/Karachi' })
      .expect(201);
    const overview = adminOverviewSchema.parse(
      (await as(admin.auth).get('/overview').expect(200)).body,
    );
    expect(overview).toEqual({
      users: { total: 2, verified: 0, admins: 1, suspended: 0, newThisWeek: 2, activeThisWeek: 0 },
      classes: { total: 1, archived: 0 },
      announcements: 0,
      tasks: 0,
      groups: 0,
    });
  });

  it('lists and searches accounts without private details', async () => {
    const all = adminPageSchema(adminUserSchema).parse(
      (await as(admin.auth).get('/users').expect(200)).body,
    );
    expect(all.total).toBe(2);
    expect(all.items.map((user) => user.name).sort()).toEqual(['Ayesha Admin', 'Zara Ahmed']);
    expect(JSON.stringify(all)).not.toMatch(/passwordHash|preferences|calendarToken/);

    const found = (await as(admin.auth).get('/users?q=zara').expect(200)).body;
    expect(found.items).toEqual([expect.objectContaining({ id: zara.id, classCount: 0 })]);
    const admins = (await as(admin.auth).get('/users?role=admin').expect(200)).body;
    expect(admins.items.map((user: { id: string }) => user.id)).toEqual([admin.id]);
    // Search words are text, never patterns.
    expect((await as(admin.auth).get('/users?q=(.*').expect(200)).body.total).toBe(0);
    await as(admin.auth).get('/users?page=0').expect(400);
  });

  it('suspends an account at once and lifts the suspension', async () => {
    const changed = (
      await as(admin.auth).patch(`/users/${zara.id}`, { suspended: true }).expect(200)
    ).body;
    expect(changed).toMatchObject({ id: zara.id, suspendedAt: NOW.toISOString() });
    // Signed out everywhere, and cannot sign in again.
    await request(app).get('/api/auth/me').set('Authorization', zara.auth).expect(401);
    const refused = await request(app)
      .post('/api/auth/login')
      .send({ email: zara.email, password: PASSWORD })
      .expect(403);
    expect(refused.body.error.code).toBe('account_suspended');
    // A wrong password says nothing about the suspension.
    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ email: zara.email, password: 'not the password' })
      .expect(401);
    expect(wrong.body.error.code).toBe('invalid_credentials');
    expect((await as(admin.auth).get('/users?status=suspended').expect(200)).body.total).toBe(1);
    expect(logs.entries.some((entry) => entry.msg === 'Admin changed an account')).toBe(true);

    await as(admin.auth).patch(`/users/${zara.id}`, { suspended: false }).expect(200);
    await request(app)
      .post('/api/auth/login')
      .send({ email: zara.email, password: PASSWORD })
      .expect(200);
  });

  it('changes platform roles; admins cannot change their own account', async () => {
    const own = await as(admin.auth).patch(`/users/${admin.id}`, { platformRole: 'user' });
    expect(own.status).toBe(403);
    await as(admin.auth).patch(`/users/${admin.id}`, { suspended: true }).expect(403);

    const promoted = await as(admin.auth)
      .patch(`/users/${zara.id}`, { platformRole: 'admin' })
      .expect(200);
    expect(promoted.body.platformRole).toBe('admin');
    // The new admin removes the first one, who loses access on the next request.
    await as(zara.auth).patch(`/users/${admin.id}`, { platformRole: 'user' }).expect(200);
    await as(admin.auth).get('/overview').expect(403);
    await as(admin.auth).patch(`/users/${zara.id}`, { platformRole: 'user' }).expect(403);
  });

  it('never leaves Sabaq without an active admin, even when two admins act at once', async () => {
    // Two admins each demote the other at the same moment: both checks run while both are
    // still admins, so the service must refuse whichever change would leave none.
    const service = new AdminService({ logger: logs.logger, now: () => NOW });
    await UserModel.updateOne({ _id: zara.id }, { platformRole: 'admin' });
    await service.updateUser(zara.id, admin.id, { platformRole: 'user' });
    await expect(service.updateUser(admin.id, zara.id, { suspended: true })).rejects.toMatchObject({
      code: 'last_admin',
    });
    await expect(
      service.updateUser(admin.id, zara.id, { platformRole: 'user' }),
    ).rejects.toMatchObject({ code: 'last_admin' });
    // Changes that keep an admin are fine.
    await service.updateUser(admin.id, zara.id, { suspended: false });
  });

  it('answers 404 for accounts and classes that do not exist', async () => {
    await as(admin.auth).patch('/users/not-an-id', { suspended: true }).expect(404);
    await as(admin.auth).patch('/users/6741f0c2a1b2c3d4e5f60aaa', { suspended: true }).expect(404);
    await as(admin.auth).patch('/classes/not-an-id', { archived: true }).expect(404);
    await as(admin.auth).patch('/classes/6741f0c2a1b2c3d4e5f60aaa', { archived: true }).expect(404);
  });

  it('lists classes with their managers, and archives and restores them', async () => {
    const created = await request(app)
      .post('/api/classes')
      .set('Authorization', zara.auth)
      .send({
        name: 'BSCS 5A',
        program: 'BSCS',
        term: 'Fall 2026',
        institution: 'Northfield University',
        timeZone: 'Asia/Karachi',
      })
      .expect(201);
    const classId = String(created.body.id);
    const page = adminPageSchema(adminClassSchema).parse(
      (await as(admin.auth).get('/classes?q=northfield').expect(200)).body,
    );
    expect(page.items).toEqual([
      expect.objectContaining({ id: classId, memberCount: 1, managers: ['Zara Ahmed'] }),
    ]);

    const archived = (
      await as(admin.auth).patch(`/classes/${classId}`, { archived: true }).expect(200)
    ).body;
    expect(archived.archivedAt).toBe(NOW.toISOString());
    expect((await as(admin.auth).get('/classes?status=archived').expect(200)).body.total).toBe(1);
    expect((await as(admin.auth).get('/classes?status=active').expect(200)).body.total).toBe(0);
    const restored = (
      await as(admin.auth).patch(`/classes/${classId}`, { archived: false }).expect(200)
    ).body;
    expect(restored.archivedAt).toBeNull();
  });
});
