import { notificationPageSchema } from '@sabaq/shared';
import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { NotificationModel } from '../db/models/index.js';
import { renderDigest } from '../mail/digest.js';
import { useTestDatabase } from '../test/database.js';
import { MemoryMailer, memoryLogger, testConfig } from '../test/helpers.js';
import { startDigestJob } from './jobs.js';
import { NotificationService } from './service.js';

useTestDatabase();

/** Thursday 26 November 2026, 10:00 in Karachi. */
let now = new Date('2026-11-26T05:00:00.000Z');
let app: Express;
let mailer: MemoryMailer;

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
  return {
    auth: `Bearer ${String(response.body.accessToken)}`,
    id: String(response.body.user.id),
    email,
  };
}
type Person = Awaited<ReturnType<typeof person>>;

/** Signs in again after the test clock moves past the 15-minute access token. */
async function signInAgain(...people: Person[]) {
  for (const who of people) {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: who.email, password: 'correct horse battery' })
      .expect(200);
    who.auth = `Bearer ${String(response.body.accessToken)}`;
  }
}
const as = (who: Person) => ({
  get: (path: string) => request(app).get(`/api${path}`).set('Authorization', who.auth),
  post: (path: string, body: object = {}) =>
    request(app).post(`/api${path}`).set('Authorization', who.auth).send(body),
  patch: (path: string, body: object) =>
    request(app).patch(`/api${path}`).set('Authorization', who.auth).send(body),
  put: (path: string, body: object) =>
    request(app).put(`/api${path}`).set('Authorization', who.auth).send(body),
});

let rep: Person;
let zara: Person;
let classId: string;

const announce = (title: string, extra: object = {}) =>
  as(rep)
    .post(`/classes/${classId}/announcements`, { type: 'general', title, ...extra })
    .expect(201);

beforeEach(async () => {
  now = new Date('2026-11-26T05:00:00.000Z');
  mailer = new MemoryMailer();
  app = createApp({
    config: testConfig({ AUTH_RATE_LIMIT_MAX: '1000' }),
    logger: memoryLogger().logger,
    mailer,
    now: () => now,
  });
  rep = await person('Hamza Khan');
  zara = await person('Zara Ahmed');
  const cls = await as(rep)
    .post('/classes', {
      name: 'BSCS 5A',
      program: 'BSCS',
      term: 'Fall 2026',
      timeZone: 'Asia/Karachi',
    })
    .expect(201);
  classId = String(cls.body.id);
  await as(zara).post('/classes/join', { code: cls.body.joinCode }).expect(201);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the notification center', () => {
  it('lists delivered notifications newest first, in pages, with an unread count', async () => {
    for (const title of ['First', 'Second', 'Third']) {
      await announce(title);
      now = new Date(now.getTime() + 60_000);
    }
    expect((await as(zara).get('/notifications/unread').expect(200)).body).toEqual({ unread: 3 });
    const first = notificationPageSchema.parse(
      (await as(zara).get('/notifications?limit=2').expect(200)).body,
    );
    expect(first.items.map((item) => item.params.title)).toEqual(['Third', 'Second']);
    expect(first.items[0]).toMatchObject({
      type: 'announcement.created',
      readAt: null,
      link: expect.stringMatching(
        new RegExp(`^/classes/${classId}\\?tab=announcements&announcement=`),
      ),
    });
    const second = notificationPageSchema.parse(
      (
        await as(zara)
          .get(`/notifications?limit=2&before=${String(first.nextBefore)}`)
          .expect(200)
      ).body,
    );
    expect(second.items.map((item) => item.params.title)).toEqual(['First']);
    expect(second.nextBefore).toBeNull();
    // The sender is not told about their own post.
    expect((await as(rep).get('/notifications/unread').expect(200)).body).toEqual({ unread: 0 });
  });

  it('marks chosen notifications, or all of them, as read', async () => {
    await announce('First');
    await announce('Second');
    const items = (await as(zara).get('/notifications').expect(200)).body.items as { id: string }[];
    const one = await as(zara)
      .post('/notifications/read', { ids: [items[0]?.id] })
      .expect(200);
    expect(one.body).toEqual({ unread: 1 });
    const all = await as(zara).post('/notifications/read').expect(200);
    expect(all.body).toEqual({ unread: 0 });
    await as(zara)
      .post('/notifications/read', { ids: ['bad'] })
      .expect(400);
    await request(app).get('/api/notifications').expect(401);
  });

  it('never delivers during quiet hours, and holds everything during focus mode', async () => {
    // 23:30 in Karachi, with quiet hours from 22:00 to 07:00.
    now = new Date('2026-11-26T18:30:00.000Z');
    await signInAgain(zara, rep);
    await as(zara)
      .patch('/account/preferences', { notifications: { quietHours: { enabled: true } } })
      .expect(200);
    await announce('Late post');
    expect((await as(zara).get('/notifications/unread').expect(200)).body).toEqual({ unread: 0 });
    const held = await NotificationModel.findOne({ userId: zara.id }).lean();
    expect(held?.deliverAt.toISOString()).toBe('2026-11-27T02:00:00.000Z');
    now = new Date('2026-11-27T02:00:00.000Z');
    await signInAgain(zara, rep);
    expect((await as(zara).get('/notifications/unread').expect(200)).body).toEqual({ unread: 1 });

    // Focus for an hour: nothing arrives until it ends.
    await as(zara)
      .patch('/account/preferences', {
        notifications: { focusUntil: '2026-11-27T03:00:00.000Z' },
      })
      .expect(200);
    await announce('During focus');
    expect((await as(zara).get('/notifications/unread').expect(200)).body).toEqual({ unread: 1 });
    now = new Date('2026-11-27T03:00:00.000Z');
    await signInAgain(zara);
    expect((await as(zara).get('/notifications/unread').expect(200)).body).toEqual({ unread: 2 });
  });

  it('sends only the kinds of notification people want', async () => {
    await as(zara)
      .patch('/account/preferences', { notifications: { types: { announcements: false } } })
      .expect(200);
    await announce('Muted');
    expect(await NotificationModel.countDocuments({ userId: zara.id })).toBe(0);
  });
});

describe('notification triggers', () => {
  it('reminds people once about unfinished work due within a day', async () => {
    const soon = await as(zara)
      .post('/tasks', { title: 'Revise chapter 4', type: 'reading', dueAt: '2026-11-26T10:00:00Z' })
      .expect(201);
    await as(zara)
      .post('/tasks', { title: 'Done already', type: 'reading', dueAt: '2026-11-26T11:00:00Z' })
      .expect(201)
      .then((done) =>
        as(zara)
          .put(`/tasks/${String(done.body.id)}/completion`, {})
          .expect(200),
      );
    await as(zara)
      .post('/tasks', { title: 'Next week', type: 'reading', dueAt: '2026-12-03T10:00:00Z' })
      .expect(201);

    expect((await as(zara).get('/notifications/unread').expect(200)).body).toEqual({ unread: 1 });
    expect((await as(zara).get('/notifications/unread').expect(200)).body).toEqual({ unread: 1 });
    const [item] = (await as(zara).get('/notifications').expect(200)).body.items;
    expect(item).toMatchObject({
      type: 'task.due_soon',
      params: { title: 'Revise chapter 4', course: null, taskId: String(soon.body.id) },
      link: `/tasks/${String(soon.body.id)}`,
    });
  });

  it('creates one reminder even when several requests arrive at once', async () => {
    await NotificationModel.syncIndexes();
    await as(zara)
      .post('/tasks', { title: 'Revise chapter 4', type: 'reading', dueAt: '2026-11-26T10:00:00Z' })
      .expect(201);
    await Promise.all([
      as(zara).get('/notifications'),
      as(zara).get('/notifications/unread'),
      as(zara).get('/notifications/unread'),
      as(zara).get('/notifications'),
    ]);
    expect(await NotificationModel.countDocuments({ userId: zara.id, type: 'task.due_soon' })).toBe(
      1,
    );
  });

  it('sends no reminders to people who turned deadlines off', async () => {
    await as(zara)
      .patch('/account/preferences', { notifications: { types: { deadlines: false } } })
      .expect(200);
    await as(zara)
      .post('/tasks', { title: 'Revise chapter 4', type: 'reading', dueAt: '2026-11-26T10:00:00Z' })
      .expect(201);
    expect((await as(zara).get('/notifications/unread').expect(200)).body).toEqual({ unread: 0 });
  });

  it('tells the class when a class task or its submission rules change', async () => {
    const course = await as(rep)
      .post(`/classes/${classId}/courses`, {
        code: 'CS-341',
        title: 'HCI',
        color: 'teal',
        schedule: [],
      })
      .expect(201);
    const posted = await announce('Lab 11', {
      type: 'deadline',
      dueAt: '2026-12-05T18:59:00.000Z',
      courseId: String(course.body.id),
    });
    await NotificationModel.deleteMany({});
    await as(rep)
      .put(`/tasks/${String(posted.body.taskId)}/rule`, {
        allowedExtensions: ['pdf'],
        channel: { kind: 'lms' },
      })
      .expect(200);
    const changed = await NotificationModel.find({ userId: zara.id }).lean();
    expect(
      changed.map((item) => [item.type, item.params.title, item.params.course, item.link]),
    ).toEqual([['task.changed', 'Lab 11', 'CS-341', `/tasks/${String(posted.body.taskId)}`]]);
    expect(await NotificationModel.countDocuments({ userId: rep.id })).toBe(0);

    // Personal tasks stay quiet.
    const own = await as(zara)
      .post('/tasks', { title: 'Mine', type: 'reading', dueAt: '2026-12-05T10:00:00Z' })
      .expect(201);
    await as(zara)
      .patch(`/tasks/${String(own.body.id)}`, { title: 'Still mine' })
      .expect(200);
    expect(await NotificationModel.countDocuments({ type: 'task.changed' })).toBe(1);
  });

  it('tells someone when their role in a class changes', async () => {
    await as(rep)
      .patch(`/classes/${classId}/members/${zara.id}`, { role: 'class_rep' })
      .expect(200);
    const [item] = await NotificationModel.find({ userId: zara.id }).lean();
    expect(item).toMatchObject({
      type: 'class.role_changed',
      params: { className: 'BSCS 5A', role: 'class_rep' },
      link: `/classes/${classId}`,
    });
  });
});

describe('e-mail digests', () => {
  const service = () =>
    new NotificationService({ now: () => now, mailer, appUrl: 'https://sabaq.example.com' });

  it('e-mails new notifications once, to people who asked, outside quiet hours and focus', async () => {
    await announce('First');
    await announce('Second');
    expect(await service().sendEmailDigests()).toBe(0);

    await as(zara)
      .patch('/account/preferences', { notifications: { email: true } })
      .expect(200);
    // Leave out the confirmation e-mails sent when the accounts were created.
    mailer.sent.length = 0;
    expect(await service().sendEmailDigests()).toBe(1);
    const [message] = mailer.sent;
    expect(message).toMatchObject({ to: zara.email, subject: 'Sabaq: 2 new updates' });
    expect(message?.text).toContain('• New announcement: Second');
    expect(message?.text).toContain('https://sabaq.example.com/classes/');
    expect(message?.html).toContain('<html lang="en" dir="ltr">');
    // Already e-mailed: not again.
    expect(await service().sendEmailDigests()).toBe(0);

    await announce('Third');
    await as(zara)
      .patch('/account/preferences', { notifications: { focusUntil: '2026-11-26T06:00:00.000Z' } })
      .expect(200);
    expect(await service().sendEmailDigests()).toBe(0);
    await as(zara)
      .patch('/account/preferences', {
        notifications: {
          focusUntil: null,
          quietHours: { enabled: true, start: '09:00', end: '11:00' },
        },
      })
      .expect(200);
    expect(await service().sendEmailDigests()).toBe(0);
    await as(zara)
      .patch('/account/preferences', { notifications: { quietHours: { enabled: false } } })
      .expect(200);
    expect(await service().sendEmailDigests()).toBe(1);
    expect(mailer.sent[1]?.subject).toBe('Sabaq: 1 new update');
  });

  it('keeps going when one e-mail fails, and does nothing without a mailer', async () => {
    await announce('First');
    await as(zara)
      .patch('/account/preferences', { notifications: { email: true } })
      .expect(200);
    const { logger, entries } = memoryLogger();
    const failing = new NotificationService({
      now: () => now,
      logger,
      mailer: { send: () => Promise.reject(new Error('SMTP down')) },
    });
    expect(await failing.sendEmailDigests()).toBe(0);
    expect(entries.some((entry) => entry.msg === 'Could not send a notification digest')).toBe(
      true,
    );
    expect(await new NotificationService().sendEmailDigests()).toBe(0);
  });

  it('writes digests in the reader’s language, right to left for Urdu', () => {
    const items = [
      { type: 'task.due_soon' as const, params: { title: 'Lab 10' }, link: '/tasks/1' },
      { type: 'announcement.updated' as const, params: { title: 'Quiz' }, link: '/a' },
      { type: 'task.changed' as const, params: { title: 'Lab 11' }, link: '/b' },
      {
        type: 'study_group.join_requested' as const,
        params: { name: 'Ali', group: 'SQL' },
        link: '/c',
      },
      { type: 'study_group.join_approved' as const, params: { group: 'SQL' }, link: '/d' },
      { type: 'class.role_changed' as const, params: { className: 'BSCS 5A' }, link: '/e' },
      { type: 'announcement.created' as const, params: {}, link: '/f' },
    ] as Parameters<typeof renderDigest>[0]['items'];
    const english = renderDigest({
      to: 'a@b.c',
      name: 'Zara',
      language: 'en',
      appUrl: 'https://x',
      items,
    });
    expect(english.text).toContain('• Due soon: Lab 10\n  https://x/tasks/1');
    expect(english.text).toContain('Ali asked to join SQL');
    expect(english.text).toContain('Your role in BSCS 5A changed');
    const urdu = renderDigest({
      to: 'a@b.c',
      name: 'زارا',
      language: 'ur',
      appUrl: 'https://x',
      items,
    });
    expect(urdu.subject).toBe('سبق: 7 نئی اطلاعات');
    expect(urdu.html).toContain('<html lang="ur" dir="rtl">');
    expect(urdu.text).toContain('جلد جمع کرانا ہے: Lab 10');
  });

  it('runs every hour and reports failures', async () => {
    vi.useFakeTimers();
    const { logger, entries } = memoryLogger();
    const sendEmailDigests = vi
      .fn()
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0)
      .mockRejectedValueOnce(new Error('boom'));
    const stop = startDigestJob({ service: { sendEmailDigests }, logger, intervalMs: 1000 });
    await vi.advanceTimersByTimeAsync(3000);
    stop();
    await vi.advanceTimersByTimeAsync(3000);
    expect(sendEmailDigests).toHaveBeenCalledTimes(3);
    expect(entries.map((entry) => entry.msg)).toEqual([
      'Sent notification digests',
      'Notification digests failed',
    ]);
  });
});
