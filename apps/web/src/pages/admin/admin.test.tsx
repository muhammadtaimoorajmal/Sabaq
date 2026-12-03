import type { AdminClass, AdminOverview, AdminPage, AdminUser, User } from '@sabaq/shared';
import { screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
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
import { systemMedia } from '../../test/setup';
import { WIDE_SCREEN } from '../../lib/useMediaQuery';

const ADMIN: User = { ...TEST_USER, name: 'Sana Malik', platformRole: 'admin' };

const OVERVIEW: AdminOverview = {
  users: { total: 112, verified: 98, admins: 2, suspended: 1, newThisWeek: 7, activeThisWeek: 64 },
  classes: { total: 4, archived: 1 },
  announcements: 37,
  tasks: 52,
  groups: 9,
};

const person = (overrides: Partial<AdminUser>): AdminUser => ({
  id: '6741f0c2a1b2c3d4e5f60aa1',
  name: 'Hamza Khan',
  email: 'hamza.khan@northfield.example',
  emailVerified: true,
  platformRole: 'user',
  suspendedAt: null,
  lastLoginAt: '2026-11-25T09:00:00.000Z',
  createdAt: '2026-09-01T09:00:00.000Z',
  classCount: 1,
  ...overrides,
});

const HAMZA = person({});
const ME = person({ id: ADMIN.id, name: 'Sana Malik', email: ADMIN.email, platformRole: 'admin' });
const page = <Item,>(items: Item[], total = items.length, at = 1): AdminPage<Item> => ({
  items,
  total,
  page: at,
  pageSize: 25,
});

const CLASS: AdminClass = {
  id: '6741f0c2a1b2c3d4e5f60bb1',
  name: 'BS Computer Science',
  section: '5A',
  program: 'BS Computer Science',
  term: 'Fall 2026',
  institution: 'Northfield University',
  memberCount: 31,
  managers: ['Dr. Ayesha Siddiqui', 'Hamza Khan'],
  archivedAt: null,
  createdAt: '2026-09-01T09:00:00.000Z',
};

function start(path: string, handlers: Handlers = {}, user = ADMIN) {
  const fetchMock = mockApi({
    'POST /api/auth/refresh': () => json(200, session(user)),
    'GET /api/admin/overview': () => json(200, OVERVIEW),
    'GET /api/admin/users': () => json(200, page([ME, HAMZA])),
    'GET /api/admin/classes': () => json(200, page([CLASS])),
    ...handlers,
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { ...renderWithProviders(<App router={router} />), router, fetchMock };
}

describe('admin console', () => {
  it('shows the platform at a glance', async () => {
    const { container } = start('/admin');
    expect(await screen.findByRole('heading', { level: 1, name: 'Admin' })).toBeInTheDocument();
    const people = await screen.findByRole('region', { name: 'People' });
    expect(within(people).getByText('Accounts').nextElementSibling).toHaveTextContent('112');
    expect(within(people).getByText('Suspended').nextElementSibling).toHaveTextContent('1');
    const content = screen.getByRole('region', { name: 'Classes and content' });
    expect(within(content).getByText('Announcements').nextElementSibling).toHaveTextContent('37');
    expect(await accessibilityViolations(container)).toEqual([]);
  });

  it('is offered to admins only', async () => {
    systemMedia.set(WIDE_SCREEN, true);
    const { unmount } = start('/');
    const nav = await screen.findByRole('navigation', { name: 'Main navigation' });
    expect(within(nav).getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
    unmount();

    start('/admin', {}, TEST_USER);
    expect(await screen.findByText('Only admins can open this page.')).toBeInTheDocument();
    const nav2 = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(within(nav2).queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('finds people, and suspends an account after asking', async () => {
    let suspended = false;
    const { user, fetchMock, container } = start('/admin?tab=people', {
      'GET /api/admin/users': () =>
        json(200, page([ME, person({ suspendedAt: suspended ? '2026-11-26T05:00:00Z' : null })])),
      [`PATCH /api/admin/users/${HAMZA.id}`]: () => {
        suspended = true;
        return json(200, person({ suspendedAt: '2026-11-26T05:00:00Z' }));
      },
    });
    const list = await screen.findByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(await screen.findByText('1–2 of 2')).toBeInTheDocument();
    // There is nothing to do to your own account here.
    expect(
      screen.queryByRole('button', { name: 'Actions for Sana Malik' }),
    ).not.toBeInTheDocument();
    expect(await accessibilityViolations(container)).toEqual([]);

    await user.type(screen.getByRole('searchbox', { name: /Search/ }), 'hamza');
    await waitFor(() =>
      expect(
        callsTo(fetchMock, 'GET', '/api/admin/users').some(([input]) =>
          String(input).includes('q=hamza'),
        ),
      ).toBe(true),
    );

    await user.click(screen.getByRole('button', { name: 'Actions for Hamza Khan' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Suspend account' }));
    const confirm = await screen.findByRole('dialog', { name: 'Suspend Hamza Khan?' });
    await user.click(within(confirm).getByRole('button', { name: 'Suspend account' }));
    expect(
      await screen.findByText('Hamza Khan is suspended and signed out everywhere.'),
    ).toBeInTheDocument();
    const [, init] = callsTo(fetchMock, 'PATCH', `/api/admin/users/${HAMZA.id}`)[0] ?? [];
    expect(JSON.parse(String(init?.body))).toEqual({ suspended: true });
    expect(await screen.findByText('Suspended', { selector: 'span *, span' })).toBeInTheDocument();
  });

  it('explains a refused change', async () => {
    const { user } = start('/admin?tab=people', {
      [`PATCH /api/admin/users/${HAMZA.id}`]: () => apiError(409, 'last_admin'),
    });
    await user.click(await screen.findByRole('button', { name: 'Actions for Hamza Khan' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Make admin' }));
    const confirm = await screen.findByRole('dialog', { name: 'Make Hamza Khan an admin?' });
    await user.click(within(confirm).getByRole('button', { name: 'Make admin' }));
    expect(
      await screen.findByText(
        'Sabaq needs at least one active admin, so this change was not made.',
      ),
    ).toBeInTheDocument();
  });

  it('pages through long lists', async () => {
    const { user, fetchMock } = start('/admin?tab=people', {
      'GET /api/admin/users': () => json(200, page([HAMZA], 30)),
    });
    expect(await screen.findByText('1–25 of 30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() =>
      expect(
        callsTo(fetchMock, 'GET', '/api/admin/users').some(([input]) =>
          String(input).includes('page=2'),
        ),
      ).toBe(true),
    );
  });

  it('archives a class after asking', async () => {
    const { user, fetchMock } = start('/admin?tab=classes', {
      [`PATCH /api/admin/classes/${CLASS.id}`]: () =>
        json(200, { ...CLASS, archivedAt: '2026-11-26T05:00:00Z' }),
    });
    const item = (await screen.findByText('BS Computer Science · 5A')).closest('li');
    if (!item) throw new Error('The class is missing.');
    expect(within(item).getByText('Run by Dr. Ayesha Siddiqui and Hamza Khan')).toBeInTheDocument();
    expect(within(item).getByText('31 members')).toBeInTheDocument();
    await user.click(within(item).getByRole('button', { name: /^Archive/ }));
    const confirm = await screen.findByRole('dialog', { name: 'Archive BS Computer Science?' });
    await user.click(within(confirm).getByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('BS Computer Science is archived.')).toBeInTheDocument();
    const [, init] = callsTo(fetchMock, 'PATCH', `/api/admin/classes/${CLASS.id}`)[0] ?? [];
    expect(JSON.parse(String(init?.body))).toEqual({ archived: true });
  });

  it('says when nothing matches', async () => {
    start('/admin?tab=classes', {
      'GET /api/admin/classes': () => json(200, page([])),
    });
    expect(await screen.findByText('No classes match.')).toBeInTheDocument();
  });

  it('keeps the tab in the address, and filters people by role and status', async () => {
    const { user, router, fetchMock } = start('/admin');
    await user.click(await screen.findByRole('tab', { name: 'People' }));
    await waitFor(() => expect(router.state.location.search).toBe('?tab=people'));
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Role' }), 'admin');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'suspended');
    await waitFor(() =>
      expect(
        callsTo(fetchMock, 'GET', '/api/admin/users').some(([input]) =>
          String(input).includes('role=admin&status=suspended'),
        ),
      ).toBe(true),
    );
    await user.click(screen.getByRole('tab', { name: 'Overview' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
  });

  it('searches and filters classes, and restores an archived one', async () => {
    const archived = { ...CLASS, archivedAt: '2026-11-20T05:00:00Z', managers: [] };
    const { user, fetchMock } = start('/admin?tab=classes', {
      'GET /api/admin/classes': () => json(200, page([archived])),
      [`PATCH /api/admin/classes/${CLASS.id}`]: () => json(200, { ...CLASS }),
    });
    expect(await screen.findByText('No instructor or class representative')).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: /Search/ }), 'north');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'archived');
    await waitFor(() =>
      expect(
        callsTo(fetchMock, 'GET', '/api/admin/classes').some(([input]) =>
          String(input).includes('q=north&status=archived'),
        ),
      ).toBe(true),
    );
    await user.click(screen.getByRole('button', { name: /^Restore/ }));
    const confirm = await screen.findByRole('dialog', { name: 'Restore BS Computer Science?' });
    await user.click(within(confirm).getByRole('button', { name: 'Restore' }));
    expect(await screen.findByText('BS Computer Science is restored.')).toBeInTheDocument();
  });

  it('explains when a list or a change fails', async () => {
    const { user } = start('/admin?tab=classes', {
      'GET /api/admin/users': () => apiError(500, 'internal_error'),
      [`PATCH /api/admin/classes/${CLASS.id}`]: () => apiError(404, 'not_found'),
    });
    await user.click(await screen.findByRole('button', { name: /^Archive/ }));
    const confirm = await screen.findByRole('dialog', { name: 'Archive BS Computer Science?' });
    await user.click(within(confirm).getByRole('button', { name: 'Archive' }));
    expect(
      await screen.findByText('We could not find what you were looking for.'),
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('tab', { name: 'People' }));
    expect(
      await screen.findByText('Accounts could not be loaded.', {}, { timeout: 8000 }),
    ).toBeInTheDocument();
  });
});
