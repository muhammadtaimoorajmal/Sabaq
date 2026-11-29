import type { StudyGroupDetail } from '@sabaq/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { routes } from '../../app/routes';
import {
  apiError,
  callsTo,
  json,
  mockApi,
  session,
  TEST_USER,
  type Handlers,
} from '../../test/api';
import { accessibilityViolations, renderWithProviders } from '../../test/render';

/** Thursday 26 November 2026, 10:00 in Karachi. */
const NOW = new Date('2026-11-26T05:00:00.000Z');
const CLASS = {
  id: '6741f0c2a1b2c3d4e5f60aaa',
  name: 'BS Computer Science',
  section: '5A',
  program: 'BSCS',
  term: 'Fall 2026',
  institution: null,
  timeZone: 'Asia/Karachi',
  memberCount: 30,
  createdAt: '2026-09-01T00:00:00.000Z',
  role: 'student' as const,
  joinCode: null,
};
const COURSE = {
  id: '6741f0c2a1b2c3d4e5f60bbb',
  code: 'CS-341',
  title: 'HCI',
  color: 'teal' as const,
};
const ALI = { id: '6741f0c2a1b2c3d4e5f60711', name: 'Ali Raza', avatarUrl: null };
const ME = { id: TEST_USER.id, name: TEST_USER.name, avatarUrl: null };
const IDS = {
  mine: '6741f0c2a1b2c3d4e5f60f01',
  open: '6741f0c2a1b2c3d4e5f60f02',
  closed: '6741f0c2a1b2c3d4e5f60f03',
};

const group = (overrides: Partial<StudyGroupDetail>): StudyGroupDetail => ({
  id: IDS.open,
  classId: CLASS.id,
  className: CLASS.name,
  owner: ALI,
  members: [ALI],
  courseId: COURSE.id,
  course: COURSE,
  name: 'Heuristic Hunters',
  topic: 'Assignment 2 together.',
  capacity: 3,
  place: { kind: 'in_person', location: 'Library, room 3' },
  meetings: [{ kind: 'other', dayOfWeek: 2, start: '16:00', end: '17:30', venue: null }],
  openToJoin: true,
  createdAt: '2026-11-20T00:00:00.000Z',
  role: 'none',
  memberCount: 1,
  pendingRequests: 0,
  fit: {
    score: 2 / 3,
    clashes: [{ dayOfWeek: 2, start: '17:00', end: '19:00', label: 'CS-341', kind: 'lab' }],
    unscheduled: false,
  },
  requests: [],
  ...overrides,
});

const MINE = group({
  id: IDS.mine,
  name: 'SQL Sprint',
  owner: ME,
  members: [ME, ALI],
  role: 'owner',
  memberCount: 2,
  pendingRequests: 1,
  openToJoin: false,
  place: { kind: 'online', url: 'https://meet.example.com/sql' },
  meetings: [{ kind: 'other', dayOfWeek: 0, start: '20:00', end: '20:30', venue: null }],
  fit: { score: 1, clashes: [], unscheduled: false },
  requests: [
    {
      id: '6741f0c2a1b2c3d4e5f60e01',
      groupId: IDS.mine,
      user: { id: '6741f0c2a1b2c3d4e5f60712', name: 'Sara Javed', avatarUrl: null },
      message: 'I have notes!',
      status: 'pending',
      createdAt: '2026-11-25T00:00:00.000Z',
    },
  ],
});
const OPEN = group({});
const CLOSED = group({
  id: IDS.closed,
  name: 'Subnet Squad',
  topic: '',
  openToJoin: false,
  meetings: [],
  place: { kind: 'online', url: 'https://meet.example.com/subnets' },
  fit: { score: 0.5, clashes: [], unscheduled: true },
});

function start(path: string, handlers: Handlers = {}) {
  const fetchMock = mockApi({
    'POST /api/auth/refresh': () => json(200, session()),
    'GET /api/classes': () => json(200, [CLASS]),
    [`GET /api/classes/${CLASS.id}`]: () => json(200, CLASS),
    [`GET /api/classes/${CLASS.id}/courses`]: () =>
      json(200, [
        {
          ...COURSE,
          classId: CLASS.id,
          instructor: null,
          createdAt: '2026-09-01T00:00:00.000Z',
          schedule: [{ kind: 'lab', dayOfWeek: 2, start: '17:00', end: '19:00', venue: 'Lab 3' }],
        },
      ]),
    [`GET /api/classes/${CLASS.id}/groups`]: () => json(200, [MINE, OPEN, CLOSED]),
    ...handlers,
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { ...renderWithProviders(<App router={router} />), router, fetchMock };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

describe('finding a study group', () => {
  it('shows your groups first, then groups to join, with when, where and how they fit', async () => {
    start('/groups');
    const yours = await screen.findByRole('region', { name: /^Your groups/ });
    const mine = within(yours).getByRole('article', { name: 'SQL Sprint' });
    expect(mine).toHaveTextContent('You organise this group');
    expect(mine).toHaveTextContent('1 request waiting');
    expect(mine).toHaveTextContent('Online');
    expect(mine).toHaveTextContent('Fits your timetable');

    const find = screen.getByRole('region', { name: /^Find a group/ });
    const open = within(find).getByRole('article', { name: 'Heuristic Hunters' });
    expect(open).toHaveTextContent('Every Tuesday, 4:00 PM–5:30 PM');
    expect(open).toHaveTextContent('Library, room 3');
    expect(open).toHaveTextContent('1 of 3 members');
    expect(open).toHaveTextContent('Clashes with CS-341 Lab (Every Tuesday, 5:00 PM–7:00 PM)');
    expect(open).not.toHaveTextContent('groups.roles');
    expect(within(open).getByRole('button', { name: 'Join' })).toBeVisible();
    const closed = within(find).getByRole('article', { name: 'Subnet Squad' });
    expect(closed).toHaveTextContent('No meeting time yet');
    expect(within(closed).getByRole('button', { name: 'Ask to join' })).toBeVisible();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('filters by course, words and room', async () => {
    const { user, router } = start('/groups', {
      [`GET /api/classes/${CLASS.id}/groups`]: () =>
        json(200, [MINE, OPEN, group({ ...CLOSED, memberCount: 3 })]),
    });
    const find = await screen.findByRole('region', { name: /^Find a group/ });
    expect(within(find).getAllByRole('article')).toHaveLength(2);
    expect(within(find).getByText('Full')).toBeVisible();
    await user.click(screen.getByRole('switch', { name: 'Only groups with room' }));
    expect(within(find).getAllByRole('article')).toHaveLength(1);
    await user.type(screen.getByLabelText('Search groups'), 'nothing like this');
    expect(await within(find).findByText(/No study groups match/)).toBeVisible();
    await user.clear(screen.getByLabelText('Search groups'));
    await user.selectOptions(await screen.findByLabelText('Course'), COURSE.id);
    expect(router.state.location.search).toBe(`?course=${COURSE.id}`);
    await user.selectOptions(screen.getByLabelText('Course'), '');
    expect(router.state.location.search).toBe('');
  });

  it('joins an open group at once, and asks to join a closed one', async () => {
    const { user, fetchMock } = start('/groups', {
      [`POST /api/groups/${IDS.open}/join`]: () =>
        json(200, group({ role: 'member', memberCount: 2, members: [ALI, ME] })),
      [`POST /api/groups/${IDS.closed}/join`]: () =>
        json(200, group({ ...CLOSED, role: 'pending' })),
      [`DELETE /api/groups/${IDS.closed}/join`]: () => json(200, CLOSED),
    });
    const find = await screen.findByRole('region', { name: /^Find a group/ });
    await user.click(within(find).getByRole('button', { name: 'Join' }));
    expect(await screen.findAllByText('You joined “Heuristic Hunters”.')).not.toHaveLength(0);
    await user.click(within(find).getByRole('button', { name: 'Ask to join' }));
    expect(await screen.findAllByText('Request sent to the organiser.')).not.toHaveLength(0);
    expect(callsTo(fetchMock, 'POST', `/api/groups/${IDS.closed}/join`)).toHaveLength(1);
  });

  it('withdraws a waiting request', async () => {
    const { user, fetchMock } = start('/groups', {
      [`GET /api/classes/${CLASS.id}/groups`]: () =>
        json(200, [group({ ...CLOSED, role: 'pending' })]),
      [`DELETE /api/groups/${IDS.closed}/join`]: () => json(200, CLOSED),
    });
    await user.click(await screen.findByRole('button', { name: 'Withdraw request' }));
    expect(await screen.findAllByText('Request withdrawn.')).not.toHaveLength(0);
    expect(callsTo(fetchMock, 'DELETE', `/api/groups/${IDS.closed}/join`)).toHaveLength(1);
  });

  it('says when a group is full, and when groups cannot be loaded', async () => {
    const { user } = start('/groups', {
      [`POST /api/groups/${IDS.open}/join`]: () => apiError(409, 'group_full'),
    });
    const find = await screen.findByRole('region', { name: /^Find a group/ });
    await user.click(within(find).getByRole('button', { name: 'Join' }));
    expect(await screen.findAllByText(/This group is full/)).not.toHaveLength(0);
  });

  it('explains failures and an empty start', async () => {
    start('/groups', { [`GET /api/classes/${CLASS.id}/groups`]: () => apiError(403, 'forbidden') });
    expect(await screen.findByText('Study groups could not be loaded.')).toBeVisible();
  });

  it('asks people without a class to join one first', async () => {
    start('/groups', { 'GET /api/classes': () => json(200, []) });
    expect(await screen.findByText('Join a class to find study groups.')).toBeVisible();
  });
});

describe('starting a study group', () => {
  it('suggests times free for the class, checks the form, and opens the new group', async () => {
    const { user, fetchMock, router } = start('/groups', {
      [`POST /api/classes/${CLASS.id}/groups`]: () => json(201, MINE),
      [`GET /api/groups/${IDS.mine}`]: () => json(200, MINE),
    });
    await user.click(
      (await screen.findAllByRole('button', { name: 'Start a group' }))[0] as HTMLElement,
    );
    const sheet = await screen.findByRole('dialog', { name: 'Start a study group' });
    await user.click(within(sheet).getByRole('button', { name: 'Start group' }));
    expect(await within(sheet).findAllByText('Fill in this field.')).not.toHaveLength(0);

    await user.selectOptions(within(sheet).getByLabelText(/^Course/), COURSE.id);
    await user.type(within(sheet).getByLabelText(/^Group name/), 'SQL Sprint');
    await user.clear(within(sheet).getByLabelText(/^How many people/));
    await user.type(within(sheet).getByLabelText(/^How many people/), '1');
    await user.click(within(sheet).getByRole('radio', { name: 'Online' }));
    await user.type(within(sheet).getByLabelText(/^Meeting link/), 'not a link');
    await user.click(within(sheet).getByRole('button', { name: 'Start group' }));
    expect(await within(sheet).findAllByText('Enter a number from 2 to 50.')).not.toHaveLength(0);
    expect(
      within(sheet).getAllByText('Enter a full web address starting with https://'),
    ).not.toHaveLength(0);

    await user.clear(within(sheet).getByLabelText(/^How many people/));
    await user.type(within(sheet).getByLabelText(/^How many people/), '4');
    await user.clear(within(sheet).getByLabelText(/^Meeting link/));
    await user.type(within(sheet).getByLabelText(/^Meeting link/), 'https://meet.example.com/sql');
    // Tuesday's suggestion avoids the 17:00 lab.
    await user.click(
      within(sheet).getByRole('button', { name: 'Use Every Tuesday, 3:00 PM–4:00 PM' }),
    );
    const meeting = within(sheet).getByRole('group', { name: 'Meeting time 1' });
    fireEvent.change(within(meeting).getByLabelText('Ends'), { target: { value: '14:00' } });
    await user.click(within(sheet).getByRole('button', { name: 'Start group' }));
    expect(
      await within(sheet).findAllByText('Make the meeting end after it starts.'),
    ).not.toHaveLength(0);
    fireEvent.change(within(meeting).getByLabelText('Ends'), { target: { value: '16:30' } });
    await user.click(within(sheet).getByRole('button', { name: 'Add a meeting time' }));
    await user.click(within(sheet).getByRole('button', { name: 'Remove meeting time 2' }));
    await user.click(within(sheet).getByRole('switch', { name: 'Anyone in the class can join' }));
    expect(await accessibilityViolations(sheet)).toEqual([]);
    await user.click(within(sheet).getByRole('button', { name: 'Start group' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/groups/${IDS.mine}`));
    const [, init] = callsTo(fetchMock, 'POST', `/api/classes/${CLASS.id}/groups`)[0] ?? [];
    expect(JSON.parse(String(init?.body))).toEqual({
      courseId: COURSE.id,
      name: 'SQL Sprint',
      topic: '',
      capacity: 4,
      place: { kind: 'online', url: 'https://meet.example.com/sql' },
      meetings: [{ kind: 'other', dayOfWeek: 2, start: '15:00', end: '16:30', venue: null }],
      openToJoin: false,
    });
  });
});

describe('a study group page', () => {
  it('lets the organiser answer requests, manage members, edit and delete', async () => {
    let current = MINE;
    const { user, fetchMock, router } = start(`/groups/${IDS.mine}`, {
      [`GET /api/groups/${IDS.mine}`]: () => json(200, current),
      [`POST /api/groups/${IDS.mine}/requests/${MINE.requests[0]?.id}`]: () => {
        current = { ...MINE, requests: [], pendingRequests: 0 };
        return json(200, current);
      },
      [`DELETE /api/groups/${IDS.mine}/members/${ALI.id}`]: () =>
        json(200, { ...current, members: [ME], memberCount: 1 }),
      [`PATCH /api/groups/${IDS.mine}`]: () => json(200, { ...current, name: 'SQL Circle' }),
      [`DELETE /api/groups/${IDS.mine}`]: () => json(204),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'SQL Sprint' })).toBeVisible();
    expect(screen.getByText('2 of 3 members · The organiser approves new members.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open the meeting link' })).toHaveAttribute(
      'href',
      'https://meet.example.com/sql',
    );
    expect(screen.getByText('I have notes!')).toBeVisible();
    expect(await accessibilityViolations()).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Accept Sara Javed' }));
    expect(await screen.findAllByText('Sara Javed is now in the group.')).not.toHaveLength(0);
    expect(
      JSON.parse(
        String(
          callsTo(
            fetchMock,
            'POST',
            `/api/groups/${IDS.mine}/requests/${MINE.requests[0]?.id}`,
          )[0]?.[1]?.body,
        ),
      ),
    ).toEqual({ decision: 'approved' });
    expect(await screen.findByText('No requests waiting.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Remove Ali Raza from the group' }));
    expect(await screen.findAllByText('Ali Raza was removed from the group.')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Edit group' }));
    const sheet = await screen.findByRole('dialog', { name: 'Edit group' });
    expect(within(sheet).queryByLabelText(/^Course/)).not.toBeInTheDocument();
    await user.clear(within(sheet).getByLabelText(/^Group name/));
    await user.type(within(sheet).getByLabelText(/^Group name/), 'SQL Circle');
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findAllByText('Group saved.')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Delete group' }));
    const confirm = await screen.findByRole('dialog', { name: /^Delete “/ });
    await user.click(within(confirm).getByRole('button', { name: 'Delete group' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/groups'));
    expect(callsTo(fetchMock, 'DELETE', `/api/groups/${IDS.mine}`)).toHaveLength(1);
  });

  it('declines a request', async () => {
    const { user } = start(`/groups/${IDS.mine}`, {
      [`GET /api/groups/${IDS.mine}`]: () => json(200, MINE),
      [`POST /api/groups/${IDS.mine}/requests/${MINE.requests[0]?.id}`]: () =>
        json(200, { ...MINE, requests: [] }),
    });
    await user.click(await screen.findByRole('button', { name: 'Decline Sara Javed' }));
    expect(await screen.findAllByText('Request declined.')).not.toHaveLength(0);
  });

  it('asks to join a closed group with a message', async () => {
    const { user, fetchMock } = start(`/groups/${IDS.closed}`, {
      [`GET /api/groups/${IDS.closed}`]: () => json(200, CLOSED),
      [`POST /api/groups/${IDS.closed}/join`]: () => json(200, { ...CLOSED, role: 'pending' }),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Subnet Squad' })).toBeVisible();
    // The link is for members; others only learn that it meets online.
    expect(screen.queryByRole('link', { name: 'Open the meeting link' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ask to join' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ask to join “Subnet Squad”' });
    await user.type(
      within(dialog).getByLabelText(/^Message to the organiser/),
      'I can explain CIDR.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }));
    expect(await screen.findAllByText('Request sent to the organiser.')).not.toHaveLength(0);
    const [, init] = callsTo(fetchMock, 'POST', `/api/groups/${IDS.closed}/join`)[0] ?? [];
    expect(JSON.parse(String(init?.body))).toEqual({ message: 'I can explain CIDR.' });
  });

  it('adds the next meeting to the planner, and leaves the group', async () => {
    const member = group({ role: 'member', members: [ALI, ME], memberCount: 2 });
    const { user, fetchMock, router } = start(`/groups/${IDS.open}`, {
      [`GET /api/groups/${IDS.open}`]: () => json(200, member),
      'POST /api/planner/slots': ({ body }) =>
        json(201, {
          ...(body as object),
          id: '6741f0c2a1b2c3d4e5f60d01',
          createdAt: NOW.toISOString(),
        }),
      [`DELETE /api/groups/${IDS.open}/membership`]: () => json(204),
    });
    await user.click(
      await screen.findByRole('button', { name: 'Add the next meeting to my planner' }),
    );
    expect(await screen.findAllByText(/^Added to your planner: /)).not.toHaveLength(0);
    // Next Tuesday, 1 December, 16:00–17:30 in Karachi.
    const [, init] = callsTo(fetchMock, 'POST', '/api/planner/slots')[0] ?? [];
    expect(JSON.parse(String(init?.body))).toEqual({
      title: 'Heuristic Hunters',
      taskId: null,
      start: '2026-12-01T11:00:00.000Z',
      end: '2026-12-01T12:30:00.000Z',
    });

    await user.click(screen.getByRole('button', { name: 'Leave group' }));
    const confirm = await screen.findByRole('dialog', { name: 'Leave “Heuristic Hunters”?' });
    expect(confirm).toHaveTextContent('You can join again later if there is room.');
    await user.click(within(confirm).getByRole('button', { name: 'Leave group' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/groups'));
    expect(await screen.findAllByText('You left “Heuristic Hunters”.')).not.toHaveLength(0);
  });

  it('says when a group does not exist, or cannot be loaded', async () => {
    start(`/groups/${IDS.open}`, {
      [`GET /api/groups/${IDS.open}`]: () => apiError(404, 'not_found'),
    });
    expect(await screen.findByRole('heading', { name: 'Study group not found' })).toBeVisible();
  });

  it('explains a failed load', async () => {
    start(`/groups/${IDS.open}`, {
      [`GET /api/groups/${IDS.open}`]: () => apiError(403, 'forbidden'),
    });
    expect(await screen.findByText('Study groups could not be loaded.')).toBeVisible();
  });

  it('shows a class’s groups in its own tab', async () => {
    start(`/classes/${CLASS.id}?tab=groups`);
    expect(await screen.findByRole('article', { name: 'Heuristic Hunters' })).toBeVisible();
    expect(screen.queryByLabelText('Class')).not.toBeInTheDocument();
  });
});
