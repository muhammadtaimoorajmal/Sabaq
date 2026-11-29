import { studySlotSchema } from '@sabaq/shared';
import type { Express } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { useTestDatabase } from '../test/database.js';
import { MemoryMailer, memoryLogger, testConfig } from '../test/helpers.js';

useTestDatabase();

const NOW = new Date('2026-11-26T05:00:00.000Z');
let app: Express;

async function person(name: string) {
  const email = `${name.toLowerCase().replace(/\W/g, '')}@example.com`;
  const response = await request(app)
    .post('/api/auth/register')
    .send({
      name,
      email,
      password: 'correct horse battery',
      preferences: { timeZone: 'Asia/Karachi' },
    })
    .expect(201);
  return `Bearer ${String(response.body.accessToken)}`;
}
const call = (auth: string) => ({
  get: (path: string) => request(app).get(`/api${path}`).set('Authorization', auth),
  post: (path: string, body: object) =>
    request(app).post(`/api${path}`).set('Authorization', auth).send(body),
  patch: (path: string, body: object) =>
    request(app).patch(`/api${path}`).set('Authorization', auth).send(body),
  delete: (path: string) => request(app).delete(`/api${path}`).set('Authorization', auth),
});

let zara: string;
let rep: string;
let classTaskId: string;

/** Thursday 26 November, 16:00–18:00 in Karachi. */
const SLOT = {
  title: 'Lab 11: first draft',
  start: '2026-11-26T11:00:00.000Z',
  end: '2026-11-26T13:00:00.000Z',
};

beforeEach(async () => {
  app = createApp({
    config: testConfig({ AUTH_RATE_LIMIT_MAX: '1000' }),
    logger: memoryLogger().logger,
    mailer: new MemoryMailer(),
    now: () => NOW,
  });
  rep = await person('Hamza Khan');
  zara = await person('Zara Ahmed');
  const cls = await call(rep)
    .post('/classes', {
      name: 'BSCS 5A',
      program: 'BSCS',
      term: 'Fall 2026',
      timeZone: 'Asia/Karachi',
    })
    .expect(201);
  await call(zara).post('/classes/join', { code: cls.body.joinCode }).expect(201);
  const posted = await call(rep)
    .post(`/classes/${String(cls.body.id)}/announcements`, {
      type: 'deadline',
      title: 'Lab 11',
      dueAt: '2026-11-28T18:59:00.000Z',
      taskType: 'lab',
    })
    .expect(201);
  classTaskId = String(posted.body.taskId);
});

describe('study planner', () => {
  it('adds, lists, moves, resizes and deletes slots', async () => {
    const created = await call(zara)
      .post('/planner/slots', { ...SLOT, taskId: classTaskId })
      .expect(201);
    const slot = studySlotSchema.parse(created.body);
    expect(slot).toMatchObject({ ...SLOT, taskId: classTaskId });

    // The week, in Karachi days, includes it; another week does not.
    const week = await call(zara).get('/planner/slots?from=2026-11-23&to=2026-11-29').expect(200);
    expect(week.body.map((item: { id: string }) => item.id)).toEqual([slot.id]);
    const next = await call(zara).get('/planner/slots?from=2026-11-30&to=2026-12-06').expect(200);
    expect(next.body).toEqual([]);

    const moved = await call(zara)
      .patch(`/planner/slots/${slot.id}`, {
        start: '2026-11-27T11:00:00.000Z',
        end: '2026-11-27T14:00:00.000Z',
        title: 'Lab 11: finish',
        taskId: null,
      })
      .expect(200);
    expect(moved.body).toMatchObject({
      start: '2026-11-27T11:00:00.000Z',
      end: '2026-11-27T14:00:00.000Z',
      title: 'Lab 11: finish',
      taskId: null,
    });

    await call(zara).delete(`/planner/slots/${slot.id}`).expect(204);
    expect(
      (await call(zara).get('/planner/slots?from=2026-11-23&to=2026-11-29').expect(200)).body,
    ).toEqual([]);
  });

  it('keeps each person’s planner private', async () => {
    const slot = (await call(zara).post('/planner/slots', SLOT).expect(201)).body as { id: string };
    expect(
      (await call(rep).get('/planner/slots?from=2026-11-23&to=2026-11-29').expect(200)).body,
    ).toEqual([]);
    await call(rep).patch(`/planner/slots/${slot.id}`, { title: 'Mine now' }).expect(404);
    await call(rep).delete(`/planner/slots/${slot.id}`).expect(404);
    await call(rep).delete('/planner/slots/not-an-id').expect(404);
    await request(app).get('/api/planner/slots?from=2026-11-23&to=2026-11-29').expect(401);
  });

  it('refuses slots for tasks the person cannot see, and impossible times', async () => {
    const stranger = await person('Someone Else');
    const theirs = await call(stranger)
      .post('/tasks', { title: 'Private', type: 'reading', dueAt: '2026-11-28T10:00:00Z' })
      .expect(201);
    for (const taskId of [classTaskId, '6741f0c2a1b2c3d4e5f60c99', 'x']) {
      const refused = await call(stranger).post('/planner/slots', { ...SLOT, taskId });
      expect(refused.status).toBe(400);
    }
    // A slot for one's own personal task is fine.
    await call(stranger)
      .post('/planner/slots', { ...SLOT, taskId: String(theirs.body.id) })
      .expect(201);

    const slot = (await call(zara).post('/planner/slots', SLOT).expect(201)).body as { id: string };
    // Moving only the start past the end is refused.
    const bad = await call(zara)
      .patch(`/planner/slots/${slot.id}`, { start: '2026-11-26T14:00:00.000Z' })
      .expect(400);
    expect(bad.body.error.issues[0].path).toBe('end');
    await call(zara)
      .patch(`/planner/slots/${slot.id}`, { taskId: String(theirs.body.id) })
      .expect(400);
    await call(zara)
      .post('/planner/slots', { ...SLOT, end: SLOT.start })
      .expect(400);
    await call(zara).get('/planner/slots?from=2026-11-01&to=2026-12-31').expect(400);
  });
});
