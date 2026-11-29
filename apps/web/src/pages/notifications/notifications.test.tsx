import type { Notification } from '@sabaq/shared';
import { screen, waitFor, within } from '@testing-library/react';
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

const item = (id: number, overrides: Partial<Notification>): Notification => ({
  id: `6741f0c2a1b2c3d4e5f60e${String(id).padStart(2, '0')}`,
  type: 'announcement.created',
  params: {},
  link: '/inbox',
  createdAt: '2026-11-26T04:00:00.000Z',
  deliverAt: '2026-11-26T04:00:00.000Z',
  readAt: null,
  ...overrides,
});

const ITEMS: Notification[] = [
  item(1, {
    params: { title: 'Lab moved to Hall A', className: 'BSCS 5A' },
    link: '/classes/c1?tab=announcements&announcement=a1',
  }),
  item(2, {
    type: 'task.due_soon',
    params: { title: 'Lab 10', course: 'CS-363' },
    link: '/tasks/t1',
    deliverAt: '2026-11-26T02:00:00.000Z',
  }),
  item(3, {
    type: 'study_group.join_requested',
    params: { name: 'Noor Fatima', group: 'Heuristic Hunters' },
    link: '/groups/g1',
    readAt: '2026-11-26T03:00:00.000Z',
  }),
  item(4, {
    type: 'class.role_changed',
    params: { className: 'BSCS 5A', role: 'class_rep' },
    link: '/classes/c1',
    readAt: '2026-11-25T03:00:00.000Z',
    deliverAt: '2026-11-25T03:00:00.000Z',
  }),
];

function start(path: string, handlers: Handlers = {}, user = TEST_USER) {
  const fetchMock = mockApi({
    'POST /api/auth/refresh': () => json(200, session(user)),
    'GET /api/notifications': () => json(200, { items: ITEMS, nextBefore: null }),
    'GET /api/notifications/unread': () => json(200, { unread: 2 }),
    'POST /api/notifications/read': () => json(200, { unread: 0 }),
    'PATCH /api/account/preferences': ({ body }) =>
      json(200, { ...user, preferences: { ...user.preferences, ...(body as object) } }),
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

describe('the notification center', () => {
  it('lists every notification in words, newest first, each linking to its source', async () => {
    start('/notifications');
    const list = await screen.findByRole('region', { name: 'Notifications' });
    const links = await within(list).findAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(
      [
        'New: New announcement: Lab moved to HallABSCS 5A · 1 hour agoNew',
        'New: Due soon: Lab 10CS-363 · 3 hours agoNew',
        'Noor Fatima asked to join Heuristic Hunters1 hour ago',
        'You are now Class representative in BSCS 5Ayesterday',
      ].map((text) => text.replace('HallA', 'Hall A')),
    );
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/classes/c1?tab=announcements&announcement=a1',
      '/tasks/t1',
      '/groups/g1',
      '/classes/c1',
    ]);
    expect(
      screen.getByRole('link', { name: 'Choose what you are notified about' }),
    ).toHaveAttribute('href', '/settings#section-notifications');
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('marks a notification read when it is opened, or all at once', async () => {
    const { user, fetchMock, router } = start('/notifications', {
      'GET /api/tasks/t1': () => apiError(404, 'not_found'),
    });
    await user.click(await screen.findByRole('button', { name: 'Mark all as read' }));
    expect(await screen.findAllByText('All notifications marked as read.')).not.toHaveLength(0);
    expect(
      JSON.parse(String(callsTo(fetchMock, 'POST', '/api/notifications/read')[0]?.[1]?.body)),
    ).toEqual({});

    await user.click(screen.getByRole('link', { name: /Due soon: Lab 10/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/tasks/t1'));
    expect(
      JSON.parse(String(callsTo(fetchMock, 'POST', '/api/notifications/read')[1]?.[1]?.body)),
    ).toEqual({ ids: [ITEMS[1]?.id] });
  });

  it('loads older notifications, and says when there are none or they cannot be loaded', async () => {
    let calls = 0;
    const { user } = start('/notifications', {
      'GET /api/notifications': () => {
        calls += 1;
        return calls === 1
          ? json(200, { items: ITEMS.slice(0, 2), nextBefore: '2026-11-26T02:00:00.000Z' })
          : json(200, { items: ITEMS.slice(2), nextBefore: null });
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Show older' }));
    expect(await screen.findByText('Noor Fatima asked to join Heuristic Hunters')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Show older' })).not.toBeInTheDocument();
  });

  it('explains an empty center and a failed load', async () => {
    start('/notifications', {
      'GET /api/notifications': () => json(200, { items: [], nextBefore: null }),
    });
    expect(await screen.findByRole('heading', { name: 'No notifications yet' })).toBeVisible();
  });

  it('says when notifications cannot be loaded', async () => {
    start('/notifications', { 'GET /api/notifications': () => apiError(403, 'forbidden') });
    expect(await screen.findByText('Notifications could not be loaded.')).toBeVisible();
  });

  it('shows the unread count on the bell', async () => {
    start('/');
    expect(await screen.findByRole('link', { name: 'Notifications (2 unread)' })).toHaveAttribute(
      'href',
      '/notifications',
    );
  });
});

describe('focus mode', () => {
  it('holds notifications for a while, hides counts, and ends from any page', async () => {
    const { user, fetchMock } = start('/notifications');
    await user.click(await screen.findByRole('button', { name: 'For 1 hour' }));
    const banner = await screen.findByRole('region', { name: 'Focus mode' });
    expect(banner).toHaveTextContent(/^Focus mode is on until 11:00 AM /);
    // Counts are hidden while focusing.
    expect(screen.getByRole('link', { name: 'Notifications' })).toBeVisible();
    await waitFor(() =>
      expect(callsTo(fetchMock, 'PATCH', '/api/account/preferences').length).toBeGreaterThan(0),
    );
    expect(
      JSON.parse(String(callsTo(fetchMock, 'PATCH', '/api/account/preferences').at(-1)?.[1]?.body)),
    ).toEqual({ notifications: { focusUntil: '2026-11-26T06:00:00.000Z' } });
    expect(await accessibilityViolations()).toEqual([]);

    await user.click(within(banner).getByRole('button', { name: 'End focus' }));
    expect(screen.queryByRole('region', { name: 'Focus mode' })).not.toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Notifications (2 unread)' })).toBeVisible();
  });

  it('focuses until tomorrow morning, when quiet hours end', async () => {
    const quiet = {
      ...TEST_USER,
      preferences: {
        ...TEST_USER.preferences,
        notifications: {
          ...TEST_USER.preferences.notifications,
          quietHours: { enabled: true, start: '23:00', end: '08:00' },
        },
      },
    };
    const { user, fetchMock } = start('/notifications', {}, quiet);
    await user.click(await screen.findByRole('button', { name: 'Until tomorrow morning' }));
    await waitFor(() =>
      expect(callsTo(fetchMock, 'PATCH', '/api/account/preferences').length).toBeGreaterThan(0),
    );
    // 08:00 tomorrow in Karachi.
    expect(
      JSON.parse(String(callsTo(fetchMock, 'PATCH', '/api/account/preferences').at(-1)?.[1]?.body)),
    ).toEqual({ notifications: { focusUntil: '2026-11-27T03:00:00.000Z' } });
    await user.click(screen.getAllByRole('button', { name: 'End focus' })[0] as HTMLElement);
    expect(await screen.findAllByText('Focus mode ended.')).not.toHaveLength(0);
  });
});

describe('notification settings', () => {
  it('turns kinds of notification on and off', async () => {
    const { user, fetchMock } = start('/settings');
    const deadlines = await screen.findByRole('switch', {
      name: 'Deadlines coming up (a day before)',
    });
    expect(deadlines).toBeChecked();
    await user.click(deadlines);
    expect(deadlines).not.toBeChecked();
    await waitFor(() =>
      expect(
        callsTo(fetchMock, 'PATCH', '/api/account/preferences').some((call) =>
          String(call[1]?.body).includes('"deadlines":false'),
        ),
      ).toBe(true),
    );
  });
});
