import { searchResultsSchema } from '@sabaq/shared';
import type { Express } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { logPath } from '../middleware/http-logger.js';
import { useTestDatabase } from '../test/database.js';
import { MemoryMailer, memoryLogger, testConfig } from '../test/helpers.js';

useTestDatabase();

/** Thursday 26 November 2026, 10:00 in Karachi. */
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
  post: (path: string, body: object = {}) =>
    request(app).post(`/api${path}`).set('Authorization', auth).send(body),
  delete: (path: string) => request(app).delete(`/api${path}`).set('Authorization', auth),
  put: (path: string) => request(app).put(`/api${path}`).set('Authorization', auth),
});

let rep: string;
let zara: string;
let classId: string;
let taskId: string;

beforeEach(async () => {
  app = createApp({
    config: testConfig({ AUTH_RATE_LIMIT_MAX: '1000', APP_URL: 'https://sabaq.example.com' }),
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
  classId = String(cls.body.id);
  await call(zara).post('/classes/join', { code: cls.body.joinCode }).expect(201);
  const course = await call(rep)
    .post(`/classes/${classId}/courses`, {
      code: 'CS-341',
      title: 'Human-Computer Interaction',
      color: 'teal',
      // Mondays 09:00–10:30 in Karachi.
      schedule: [{ kind: 'lecture', dayOfWeek: 1, start: '09:00', end: '10:30', venue: 'B-204' }],
    })
    .expect(201);
  const posted = await call(rep)
    .post(`/classes/${classId}/announcements`, {
      type: 'deadline',
      title: 'Lab 11 report',
      body: 'Normalise the schema; submit one PDF.',
      courseId: String(course.body.id),
      dueAt: '2026-11-28T18:59:00.000Z',
      taskType: 'lab',
    })
    .expect(201);
  taskId = String(posted.body.taskId);
  await call(rep)
    .post(`/classes/${classId}/announcements`, {
      type: 'cancellation',
      title: 'No lecture on Monday',
      courseId: String(course.body.id),
      startsAt: '2026-11-30T04:00:00.000Z',
    })
    .expect(201);
});

describe('calendar feed', () => {
  it('is off until turned on, and gives a private address', async () => {
    expect((await call(zara).get('/account/calendar').expect(200)).body).toEqual({ url: null });
    const { url } = (await call(zara).post('/account/calendar').expect(200)).body as {
      url: string;
    };
    expect(url).toMatch(/^https:\/\/sabaq\.example\.com\/api\/calendar\/[\w-]{32}\.ics$/);
    expect((await call(zara).get('/account/calendar').expect(200)).body).toEqual({ url });
  });

  it('holds deadlines with a reminder, class meetings with cancellations, and study time', async () => {
    await call(zara)
      .post('/planner/slots', {
        title: 'Lab 11: first draft',
        start: '2026-11-27T11:00:00.000Z',
        end: '2026-11-27T13:00:00.000Z',
      })
      .expect(201);
    const { url } = (await call(zara).post('/account/calendar').expect(200)).body as {
      url: string;
    };
    const path = new URL(url).pathname;
    const feed = await request(app).get(path).expect(200);
    expect(feed.headers['content-type']).toBe('text/calendar; charset=utf-8');
    const text = feed.text;
    expect(text).toContain('X-WR-CALNAME:Sabaq: Zara Ahmed');
    expect(text).toContain(
      `UID:task-${taskId}@sabaq\r\nDTSTAMP:20261126T050000Z\r\nDTSTART:20261128T185900Z`,
    );
    expect(text).toContain('SUMMARY:CS-341 · Lab 11 report');
    expect(text).toContain('DESCRIPTION:Normalise the schema\\; submit one PDF.');
    expect(text).toContain(`URL:https://sabaq.example.com/tasks/${taskId}`);
    expect(text).toContain('TRIGGER:-PT1440M');
    // The cancelled Monday lecture is marked; the next one is not.
    expect(text).toContain(
      'DTSTART:20261130T040000Z\r\nDTEND:20261130T053000Z\r\nSUMMARY:CS-341 lecture\r\nDESCRIPTION:Human-Computer Interaction\r\nLOCATION:B-204\r\nSTATUS:CANCELLED',
    );
    expect(text).toContain('DTSTART:20261207T040000Z');
    expect(text).toContain('SUMMARY:Lab 11: first draft');

    // Finished work shows as done, without a reminder.
    await call(zara).put(`/tasks/${taskId}/completion`).expect(200);
    const after = (await request(app).get(path).expect(200)).text;
    expect(after).toContain('SUMMARY:✓ CS-341 · Lab 11 report');
  });

  it('includes personal tasks and room changes', async () => {
    const courseId = String((await call(zara).get(`/classes/${classId}/courses`)).body[0].id);
    await call(rep)
      .post(`/classes/${classId}/announcements`, {
        type: 'venue_change',
        title: 'Lecture moves to the lab',
        courseId,
        startsAt: '2026-12-07T04:00:00.000Z',
        venue: 'Lab 3',
      })
      .expect(201);
    await call(zara)
      .post('/tasks', { title: 'Print notes', type: 'other', dueAt: '2026-11-27T12:00:00.000Z' })
      .expect(201);
    const { url } = (await call(zara).post('/account/calendar').expect(200)).body as {
      url: string;
    };
    const text = (await request(app).get(new URL(url).pathname).expect(200)).text;
    // A personal task has no course code and no description.
    expect(text).toContain('SUMMARY:Print notes\r\nURL:');
    expect(text).toContain('DTSTART:20261207T040000Z\r\nDTEND:20261207T053000Z');
    expect(text).toContain('LOCATION:Lab 3');
  });

  it('stops working when replaced or turned off', async () => {
    const first = (await call(zara).post('/account/calendar').expect(200)).body as { url: string };
    const second = (await call(zara).post('/account/calendar').expect(200)).body as { url: string };
    expect(second.url).not.toBe(first.url);
    await request(app).get(new URL(first.url).pathname).expect(404);
    await request(app).get(new URL(second.url).pathname).expect(200);
    await call(zara).delete('/account/calendar').expect(204);
    await request(app).get(new URL(second.url).pathname).expect(404);
    await request(app).get('/api/calendar/short.ics').expect(404);
    await request(app).get('/api/account/calendar').expect(401);
  });

  it('keeps the secret out of the request log', () => {
    expect(logPath('/api/calendar/abcdefghijklmnopqrstuvwxyz123456.ics?x=1')).toBe(
      '/api/calendar/[secret].ics',
    );
    expect(logPath('/api/tasks/1?token=x')).toBe('/api/tasks/1');
  });
});

describe('search', () => {
  it('finds tasks, announcements, classes, courses and groups in the person’s classes', async () => {
    await call(zara)
      .post(`/classes/${classId}/groups`, {
        courseId: (await call(zara).get(`/classes/${classId}/courses`)).body[0].id,
        name: 'Lab helpers',
        place: { kind: 'online', url: 'https://meet.example.com/lab' },
      })
      .expect(201);
    const results = searchResultsSchema.parse(
      (await call(zara).get('/search?q=lab').expect(200)).body,
    );
    expect(results.tasks).toEqual([
      { id: taskId, title: 'Lab 11 report', detail: 'CS-341', link: `/tasks/${taskId}` },
    ]);
    // A personal task has no course to show.
    await call(zara)
      .post('/tasks', { title: 'Lab notes', type: 'other', dueAt: '2026-11-27T12:00:00.000Z' })
      .expect(201);
    const mine = searchResultsSchema.parse(
      (await call(zara).get('/search?q=lab%20notes').expect(200)).body,
    );
    expect(mine.tasks).toEqual([expect.objectContaining({ title: 'Lab notes', detail: null })]);
    expect(results.announcements.map((item) => item.title)).toEqual(['Lab 11 report']);
    expect(results.groups.map((item) => item.title)).toEqual(['Lab helpers']);

    const byCourse = searchResultsSchema.parse(
      (await call(zara).get('/search?q=interaction').expect(200)).body,
    );
    expect(byCourse.courses).toEqual([
      expect.objectContaining({
        title: 'CS-341 · Human-Computer Interaction',
        link: `/classes/${classId}?tab=courses`,
      }),
    ]);
    const byClass = searchResultsSchema.parse(
      (await call(zara).get('/search?q=bscs').expect(200)).body,
    );
    expect(byClass.classes.map((item) => item.title)).toEqual(['BSCS 5A']);
    // Special characters are searched as text.
    const odd = searchResultsSchema.parse((await call(zara).get('/search?q=(.*').expect(200)).body);
    expect(odd.tasks).toEqual([]);
  });

  it('shows nothing from other people’s classes, and needs two characters', async () => {
    const stranger = await person('Someone Else');
    const results = searchResultsSchema.parse(
      (await call(stranger).get('/search?q=lab').expect(200)).body,
    );
    expect(Object.values(results).flat()).toEqual([]);
    await call(stranger).get('/search?q=l').expect(400);
  });
});
