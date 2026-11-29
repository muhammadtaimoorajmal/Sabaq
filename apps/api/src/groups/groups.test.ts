import { studyGroupDetailSchema, studyGroupForUserSchema } from '@sabaq/shared';
import type { Express } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { NotificationModel } from '../db/models/index.js';
import { useTestDatabase } from '../test/database.js';
import { MemoryMailer, memoryLogger, testConfig } from '../test/helpers.js';

useTestDatabase();

const NOW = new Date('2026-11-26T05:00:00.000Z');
let app: Express;

async function person(name: string) {
  const email = `${name.toLowerCase().replace(/\W/g, '')}@example.com`;
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'correct horse battery' })
    .expect(201);
  return { auth: `Bearer ${String(response.body.accessToken)}`, id: String(response.body.user.id) };
}
type Person = Awaited<ReturnType<typeof person>>;
const as = (who: Person) => ({
  get: (path: string) => request(app).get(`/api${path}`).set('Authorization', who.auth),
  post: (path: string, body: object = {}) =>
    request(app).post(`/api${path}`).set('Authorization', who.auth).send(body),
  patch: (path: string, body: object) =>
    request(app).patch(`/api${path}`).set('Authorization', who.auth).send(body),
  delete: (path: string) => request(app).delete(`/api${path}`).set('Authorization', who.auth),
});

let zara: Person;
let ali: Person;
let sara: Person;
let classId: string;
let hci: string;

const GROUP = {
  name: 'Heuristic Hunters',
  topic: 'Assignment 2 together.',
  capacity: 3,
  place: { kind: 'in_person', location: 'Library, room 3' },
  // Tuesday 16:00–17:30, overlapping the Tuesday 17:00 lab.
  meetings: [{ kind: 'other', dayOfWeek: 2, start: '16:00', end: '17:30', venue: null }],
};

beforeEach(async () => {
  app = createApp({
    config: testConfig({ AUTH_RATE_LIMIT_MAX: '1000' }),
    logger: memoryLogger().logger,
    mailer: new MemoryMailer(),
    now: () => NOW,
  });
  zara = await person('Zara Ahmed');
  ali = await person('Ali Raza');
  sara = await person('Sara Javed');
  const cls = await as(zara)
    .post('/classes', {
      name: 'BSCS 5A',
      program: 'BSCS',
      term: 'Fall 2026',
      timeZone: 'Asia/Karachi',
    })
    .expect(201);
  classId = String(cls.body.id);
  for (const who of [ali, sara]) {
    await as(who).post('/classes/join', { code: cls.body.joinCode }).expect(201);
  }
  const course = await as(zara)
    .post(`/classes/${classId}/courses`, {
      code: 'CS-341',
      title: 'Human-Computer Interaction',
      color: 'teal',
      schedule: [{ kind: 'lab', dayOfWeek: 2, start: '17:00', end: '19:00', venue: 'Lab 3' }],
    })
    .expect(201);
  hci = String(course.body.id);
});

const create = async (who: Person, overrides: object = {}) =>
  studyGroupDetailSchema.parse(
    (
      await as(who)
        .post(`/classes/${classId}/groups`, { ...GROUP, courseId: hci, ...overrides })
        .expect(201)
    ).body,
  );

describe('study groups', () => {
  it('starts a group and shows each person their part and how it fits their timetable', async () => {
    const group = await create(zara);
    expect(group).toMatchObject({
      name: 'Heuristic Hunters',
      role: 'owner',
      memberCount: 1,
      course: { code: 'CS-341' },
      className: 'BSCS 5A',
      place: { kind: 'in_person', location: 'Library, room 3' },
      requests: [],
    });
    // Half an hour of the 90-minute meeting overlaps the lab.
    expect(group.fit.score).toBeCloseTo(2 / 3);
    expect(group.fit.clashes).toEqual([
      { dayOfWeek: 2, start: '17:00', end: '19:00', label: 'CS-341', kind: 'lab' },
    ]);

    const list = (await as(ali).get(`/classes/${classId}/groups`).expect(200)).body;
    expect(list.map((item: unknown) => studyGroupForUserSchema.parse(item).role)).toEqual(['none']);
    const filtered = await as(ali).get(`/classes/${classId}/groups?courseId=${hci}`).expect(200);
    expect(filtered.body).toHaveLength(1);
    const other = await as(ali)
      .get(`/classes/${classId}/groups?courseId=6741f0c2a1b2c3d4e5f60c99`)
      .expect(200);
    expect(other.body).toEqual([]);
  });

  it('ranks groups with room and a better fit first', async () => {
    await create(zara, { name: 'Clashing' });
    await create(ali, {
      name: 'Free time',
      meetings: [{ kind: 'other', dayOfWeek: 4, start: '15:00', end: '16:00', venue: null }],
      place: { kind: 'online', url: 'https://meet.example.com/hci' },
    });
    const list = (await as(sara).get(`/classes/${classId}/groups`).expect(200)).body as {
      name: string;
      place: object;
    }[];
    expect(list.map((item) => item.name)).toEqual(['Free time', 'Clashing']);
    expect(list[0]?.place).toEqual({ kind: 'online', url: 'https://meet.example.com/hci' });
  });

  it('lets people join an open group at once, until it is full', async () => {
    const group = await create(zara, { capacity: 2 });
    const joined = await as(ali).post(`/groups/${group.id}/join`).expect(200);
    expect(joined.body).toMatchObject({ role: 'member', memberCount: 2 });
    await as(ali).post(`/groups/${group.id}/join`).expect(409);
    const refused = await as(sara).post(`/groups/${group.id}/join`).expect(409);
    expect(refused.body.error.code).toBe('group_full');

    const mine = (await as(ali).get('/groups/mine').expect(200)).body;
    expect(mine.map((item: { name: string }) => item.name)).toEqual(['Heuristic Hunters']);
  });

  it('sends requests for closed groups to the organiser, who accepts or declines', async () => {
    const group = await create(zara, { openToJoin: false });
    const asked = await as(ali).post(`/groups/${group.id}/join`, { message: 'I have notes!' });
    expect(asked.body).toMatchObject({ role: 'pending', memberCount: 1, requests: [] });
    // Asking twice keeps one request.
    await as(ali).post(`/groups/${group.id}/join`).expect(200);
    await as(sara).post(`/groups/${group.id}/join`).expect(200);

    const owner = studyGroupDetailSchema.parse((await as(zara).get(`/groups/${group.id}`)).body);
    expect(owner.pendingRequests).toBe(2);
    expect(owner.requests.map((item) => [item.user.name, item.message])).toEqual([
      ['Ali Raza', 'I have notes!'],
      ['Sara Javed', ''],
    ]);
    const notified = await NotificationModel.find({ userId: zara.id }).lean();
    expect(notified.map((item) => [item.type, item.params.name, item.link])).toEqual([
      ['study_group.join_requested', 'Ali Raza', `/groups/${group.id}`],
      ['study_group.join_requested', 'Sara Javed', `/groups/${group.id}`],
    ]);

    // Others cannot answer requests.
    const [first, second] = owner.requests;
    await as(ali)
      .post(`/groups/${group.id}/requests/${String(first?.id)}`, { decision: 'approved' })
      .expect(403);
    const accepted = await as(zara)
      .post(`/groups/${group.id}/requests/${String(first?.id)}`, { decision: 'approved' })
      .expect(200);
    expect(accepted.body).toMatchObject({ memberCount: 2, pendingRequests: 1 });
    expect((await NotificationModel.findOne({ userId: ali.id }).lean())?.type).toBe(
      'study_group.join_approved',
    );
    await as(zara)
      .post(`/groups/${group.id}/requests/${String(second?.id)}`, { decision: 'declined' })
      .expect(200);
    expect(await NotificationModel.countDocuments({ userId: sara.id })).toBe(0);
    // An answered request cannot be answered again.
    await as(zara)
      .post(`/groups/${group.id}/requests/${String(second?.id)}`, { decision: 'approved' })
      .expect(404);
    expect((await as(sara).get(`/groups/${group.id}`)).body.role).toBe('none');
  });

  it('withdraws a request, and refuses to accept one when the group has filled up', async () => {
    const group = await create(zara, { openToJoin: false, capacity: 2 });
    await as(ali).post(`/groups/${group.id}/join`).expect(200);
    const withdrawn = await as(ali).delete(`/groups/${group.id}/join`).expect(200);
    expect(withdrawn.body.role).toBe('none');

    await as(ali).post(`/groups/${group.id}/join`).expect(200);
    await as(sara).post(`/groups/${group.id}/join`).expect(200);
    const requests = (await as(zara).get(`/groups/${group.id}`)).body.requests as { id: string }[];
    await as(zara)
      .post(`/groups/${group.id}/requests/${String(requests[0]?.id)}`, { decision: 'approved' })
      .expect(200);
    const refused = await as(zara)
      .post(`/groups/${group.id}/requests/${String(requests[1]?.id)}`, { decision: 'approved' })
      .expect(409);
    expect(refused.body.error.code).toBe('group_full');
  });

  it('hands the group over when the organiser leaves, and ends it with the last member', async () => {
    const group = await create(zara);
    await as(ali).post(`/groups/${group.id}/join`).expect(200);
    await as(sara).post(`/groups/${group.id}/join`).expect(200);
    await as(zara).delete(`/groups/${group.id}/membership`).expect(204);
    const after = (await as(ali).get(`/groups/${group.id}`)).body;
    expect(after).toMatchObject({ role: 'owner', memberCount: 2 });
    await as(zara).delete(`/groups/${group.id}/membership`).expect(409);

    // The organiser removes someone, but not themselves.
    await as(sara).delete(`/groups/${group.id}/members/${zara.id}`).expect(403);
    await as(ali).delete(`/groups/${group.id}/members/${ali.id}`).expect(409);
    await as(ali).delete(`/groups/${group.id}/members/${zara.id}`).expect(404);
    const removed = await as(ali).delete(`/groups/${group.id}/members/${sara.id}`).expect(200);
    expect(removed.body.memberCount).toBe(1);

    await as(ali).delete(`/groups/${group.id}/membership`).expect(204);
    await as(ali).get(`/groups/${group.id}`).expect(404);
  });

  it('lets the organiser change and delete the group', async () => {
    const group = await create(zara);
    await as(ali).post(`/groups/${group.id}/join`).expect(200);
    await as(ali).patch(`/groups/${group.id}`, { name: 'Mine now' }).expect(403);
    const tooSmall = await as(zara).patch(`/groups/${group.id}`, { capacity: 1 }).expect(400);
    expect(tooSmall.body.error.issues[0].path).toBe('capacity');
    const changed = await as(zara)
      .patch(`/groups/${group.id}`, {
        name: 'HCI study circle',
        capacity: 4,
        place: { kind: 'online', url: 'https://meet.example.com/circle' },
        meetings: [],
      })
      .expect(200);
    expect(changed.body).toMatchObject({
      name: 'HCI study circle',
      capacity: 4,
      place: { kind: 'online', url: 'https://meet.example.com/circle' },
      fit: { unscheduled: true },
    });
    await as(ali).delete(`/groups/${group.id}`).expect(403);
    await as(zara).delete(`/groups/${group.id}`).expect(204);
    await as(zara).get(`/groups/${group.id}`).expect(404);
  });

  it('keeps groups inside their class and checks the course', async () => {
    const group = await create(zara);
    const stranger = await person('Someone Else');
    await as(stranger).get(`/groups/${group.id}`).expect(404);
    await as(stranger).post(`/groups/${group.id}/join`).expect(404);
    await as(stranger).get(`/classes/${classId}/groups`).expect(404);
    await as(zara).get('/groups/not-an-id').expect(404);
    const wrongCourse = await as(zara)
      .post(`/classes/${classId}/groups`, { ...GROUP, courseId: '6741f0c2a1b2c3d4e5f60c99' })
      .expect(400);
    expect(wrongCourse.body.error.issues[0].path).toBe('courseId');
    await as(zara)
      .post(`/classes/${classId}/groups`, { ...GROUP, courseId: 'x' })
      .expect(400);
    await as(zara)
      .post(`/groups/${group.id}/requests/not-an-id`, { decision: 'approved' })
      .expect(404);
    expect((await as(stranger).get('/groups/mine').expect(200)).body).toEqual([]);
  });
});
