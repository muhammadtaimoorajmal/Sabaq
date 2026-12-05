import type { SearchResults } from '@sabaq/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { callsTo, json, mockApi, session, type Handlers } from '../../test/api';
import { accessibilityViolations, renderWithProviders } from '../../test/render';
import { systemMedia } from '../../test/setup';
import { App } from '../App';
import { routes } from '../routes';
import { type Command, matches } from './CommandPalette';
import { pageOf } from './HelpAndTour';
import { NARROW_HEADER } from './ShellParts';

const NO_RESULTS: SearchResults = {
  tasks: [],
  announcements: [],
  classes: [],
  courses: [],
  groups: [],
};

function start(path = '/', handlers: Handlers = {}) {
  const fetchMock = mockApi({
    'POST /api/auth/refresh': () => json(200, session()),
    'GET /api/search': () => json(200, NO_RESULTS),
    ...handlers,
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { ...renderWithProviders(<App router={router} />), router, fetchMock };
}

const command = (label: string, keywords?: string): Command => ({
  id: label,
  label,
  group: 'Go to',
  keywords,
  run: () => undefined,
});

describe('matches', () => {
  it('needs every typed word in the label, keywords or detail, in any case', () => {
    expect(matches(command('Planner', 'study schedule'), 'plan')).toBe(true);
    expect(matches(command('Planner', 'study schedule'), 'STUDY plan')).toBe(true);
    expect(matches(command('Planner', 'study schedule'), 'plan inbox')).toBe(false);
    expect(matches(command('Planner'), '   ')).toBe(true);
  });
});

describe('pageOf', () => {
  it('names the page from the first part of the address', () => {
    expect(pageOf('/')).toBe('today');
    expect(pageOf('/planner')).toBe('planner');
    expect(pageOf('/classes/abc/announcements')).toBe('classes');
    expect(pageOf('/tasks/abc')).toBe('tasks');
    expect(pageOf('/design-system')).toBe('other');
  });
});

describe('command palette', () => {
  it('opens with Ctrl+K, finds a page by typing and opens it with Enter', async () => {
    const { user, router, container } = start();
    await screen.findByRole('heading', { level: 1 });
    await user.keyboard('{Control>}k{/Control}');
    const palette = await screen.findByRole('dialog', { name: 'Search and commands' });
    const input = within(palette).getByRole('combobox', {
      name: 'Search Sabaq or choose a command',
    });
    expect(input).toHaveFocus();
    expect(await accessibilityViolations(container.ownerDocument.body)).toEqual([]);

    await user.type(input, 'plann');
    const options = within(palette).getAllByRole('option');
    expect(options[0]).toHaveTextContent('Planner');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(within(palette).getByRole('group', { name: 'Go to' })).toBeInTheDocument();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/planner'));
    expect(screen.queryByRole('dialog', { name: 'Search and commands' })).not.toBeInTheDocument();
  });

  it('opens from the header button and runs actions such as adding a task', async () => {
    const { user, router } = start();
    await user.click(await screen.findByRole('button', { name: /Search and commands/ }));
    const palette = await screen.findByRole('dialog', { name: 'Search and commands' });
    await user.type(within(palette).getByRole('combobox'), 'personal task');
    await user.click(within(palette).getByRole('option', { name: 'Add a personal task' }));
    expect(await screen.findByRole('dialog', { name: 'Add a personal task' })).toBeInTheDocument();
    // The address that opened the form is tidied away, so going back does not open it again.
    await waitFor(() => expect(router.state.location.search).toBe(''));
  });

  it('has a Close button, for touch screens without an Escape key', async () => {
    const { user } = start();
    await user.click(await screen.findByRole('button', { name: /Search and commands/ }));
    const palette = await screen.findByRole('dialog', { name: 'Search and commands' });
    await user.click(within(palette).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Search and commands' })).not.toBeInTheDocument();
  });

  it('searches tasks, announcements and more in the person’s classes', async () => {
    const results: SearchResults = {
      ...NO_RESULTS,
      tasks: [{ id: 't1', title: 'Lab 11 report', detail: 'CS-310', link: '/tasks/t1' }],
      groups: [{ id: 'g1', title: 'Lab partners', detail: null, link: '/groups/g1' }],
    };
    const { user, router, fetchMock } = start('/', {
      'GET /api/search': () => json(200, results),
    });
    await screen.findByRole('heading', { level: 1 });
    await user.keyboard('{Control>}k{/Control}');
    const palette = await screen.findByRole('dialog', { name: 'Search and commands' });
    await user.type(within(palette).getByRole('combobox'), 'lab');
    const task = await within(palette).findByRole('option', { name: /Lab 11 report/ });
    expect(within(palette).getByRole('group', { name: 'Tasks' })).toContainElement(task);
    expect(within(palette).getByRole('group', { name: 'Study groups' })).toBeInTheDocument();
    const [input] = callsTo(fetchMock, 'GET', '/api/search').at(-1) ?? [];
    expect(String(input)).toContain('q=lab');
    await user.click(task);
    await waitFor(() => expect(router.state.location.pathname).toBe('/tasks/t1'));
  });

  it('says when nothing matches', async () => {
    const { user } = start();
    await screen.findByRole('heading', { level: 1 });
    await user.keyboard('{Control>}k{/Control}');
    const palette = await screen.findByRole('dialog', { name: 'Search and commands' });
    await user.type(within(palette).getByRole('combobox'), 'zzzz');
    expect(await within(palette).findByText('Nothing matches “zzzz”.')).toBeInTheDocument();
  });
});

describe('keyboard shortcuts and help', () => {
  it('opens help with ?, goes to pages with g then a letter, and can turn single keys off', async () => {
    const { user, router } = start();
    await screen.findByRole('heading', { level: 1 });
    await user.keyboard('gp');
    await waitFor(() => expect(router.state.location.pathname).toBe('/planner'));
    await user.keyboard('gt');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));

    await user.keyboard('?');
    const help = await screen.findByRole('dialog', { name: 'Help' });
    expect(within(help).getByText('Go to Planner')).toBeInTheDocument();
    await user.click(within(help).getByRole('switch', { name: /Single-key shortcuts/ }));
    expect(within(help).queryByText('Go to Planner')).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Help' })).toBeNull());

    await user.keyboard('gp?');
    expect(router.state.location.pathname).toBe('/');
    expect(screen.queryByRole('dialog', { name: 'Help' })).not.toBeInTheDocument();
    // Ctrl+K still works.
    await user.keyboard('{Control>}k{/Control}');
    expect(await screen.findByRole('dialog', { name: 'Search and commands' })).toBeInTheDocument();
  });

  it('ignores single keys while typing in a field', async () => {
    const { user, router } = start();
    await user.click(await screen.findByRole('button', { name: 'Add a personal task' }));
    const sheet = await screen.findByRole('dialog', { name: 'Add a personal task' });
    await user.type(within(sheet).getByLabelText(/What do you need to do/), 'gp?');
    expect(router.state.location.pathname).toBe('/');
    expect(screen.queryByRole('dialog', { name: 'Help' })).not.toBeInTheDocument();
  });

  it('opens help and the tour from the account menu; the tour outlines what it describes', async () => {
    const { user } = start();
    await user.click(await screen.findByRole('button', { name: /Account menu for/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Take the tour' }));
    let tour = await screen.findByRole('dialog', { name: 'Today comes first' });
    expect(tour).toHaveAccessibleDescription('Step 1 of 4');
    expect(document.querySelector('main h1')).toHaveAttribute('data-tour-highlight');

    await user.click(within(tour).getByRole('button', { name: 'Next' }));
    await user.click(within(tour).getByRole('button', { name: 'Next' }));
    tour = await screen.findByRole('dialog', { name: 'Search and commands' });
    // The page behind the dialog is hidden from assistive technology, so find it directly.
    expect(document.querySelector('[data-tour="palette"]')).toHaveAttribute('data-tour-highlight');
    await user.click(within(tour).getByRole('button', { name: 'Back' }));
    await user.click(within(tour).getByRole('button', { name: 'Next' }));
    await user.click(within(tour).getByRole('button', { name: 'Next' }));
    await user.click(within(tour).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.querySelector('[data-tour-highlight]')).toBeNull();

    await user.click(screen.getByRole('button', { name: /Account menu for/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Help' }));
    expect(await screen.findByRole('dialog', { name: 'Help' })).toBeInTheDocument();
  });
});

describe('tour offer', () => {
  it('is offered on Today until it is taken or put off', async () => {
    const { user, unmount } = start();
    const offer = await screen.findByRole('region', { name: 'New to Sabaq?' });
    await user.click(within(offer).getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('region', { name: 'New to Sabaq?' })).not.toBeInTheDocument();
    unmount();

    start();
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('region', { name: 'New to Sabaq?' })).not.toBeInTheDocument();
  });

  it('starts the tour', async () => {
    const { user } = start();
    const offer = await screen.findByRole('region', { name: 'New to Sabaq?' });
    await user.click(within(offer).getByRole('button', { name: 'Take the tour' }));
    expect(await screen.findByRole('dialog', { name: 'Today comes first' })).toBeInTheDocument();
  });
});

describe('narrow screens', () => {
  it('puts Settings one tap away in the header on phones', async () => {
    const { user } = start();
    await screen.findByRole('heading', { level: 1 });
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
  });

  it('move display settings from the header into the account menu', async () => {
    systemMedia.set(NARROW_HEADER, true);
    const { user } = start();
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('button', { name: 'Display settings' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Account menu for/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Display settings' }));
    expect(await screen.findByRole('dialog', { name: 'Display' })).toBeInTheDocument();
  });
});

describe('installing the app', () => {
  /** What the browser fires when Sabaq can be installed. */
  function offerInstall(outcome: 'accepted' | 'dismissed') {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(() => Promise.resolve()),
      userChoice: Promise.resolve({ outcome }),
    });
    act(() => {
      window.dispatchEvent(event);
    });
    return event;
  }

  it('is offered on Today and in the palette once the browser allows it', async () => {
    const { user } = start();
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('region', { name: 'Install Sabaq' })).not.toBeInTheDocument();
    const event = offerInstall('accepted');
    expect(event.defaultPrevented).toBe(true);
    const offer = await screen.findByRole('region', { name: 'Install Sabaq' });

    await user.keyboard('{Control>}k{/Control}');
    const palette = await screen.findByRole('dialog', { name: 'Search and commands' });
    await user.type(within(palette).getByRole('combobox'), 'install');
    expect(
      within(palette).getByRole('option', { name: 'Install Sabaq on this device' }),
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(within(offer).getByRole('button', { name: 'Install' }));
    expect(event.prompt).toHaveBeenCalled();
    expect(await screen.findByText('Sabaq is installed on this device.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Install Sabaq' })).not.toBeInTheDocument();
  });

  it('can be put off', async () => {
    const { user } = start();
    await screen.findByRole('heading', { level: 1 });
    offerInstall('dismissed');
    const offer = await screen.findByRole('region', { name: 'Install Sabaq' });
    await user.click(within(offer).getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('region', { name: 'Install Sabaq' })).not.toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
  });
});

describe('links to part of a page', () => {
  it('fall back to the page heading when that part never appears', async () => {
    const { router } = start();
    await screen.findByRole('heading', { level: 1 });
    await act(() => router.navigate('/notifications#nowhere'));
    await waitFor(
      () => expect(screen.getByRole('heading', { level: 1, name: 'Notifications' })).toHaveFocus(),
      { timeout: 4000 },
    );
  });
});

describe('connection banner', () => {
  it('floats over the page instead of pushing it down while the server wakes', async () => {
    const waiting: ((response: Response) => void)[] = [];
    const hang = () => new Promise<Response>((resolve) => waiting.push(resolve));
    start('/sign-in', { 'GET /api/health': hang, 'POST /api/auth/refresh': hang });
    const banner = await screen.findByText('Waking up the server…', {}, { timeout: 5000 });
    const card = banner.closest('[role="status"]');
    expect(card).toHaveClass('fixed');
    // Answer the held requests, so no later test inherits a session request still waiting.
    await act(async () => {
      for (const resolve of waiting) resolve(json(401, { error: { code: 'unauthorized' } }));
    });
  }, 10_000);
});

describe('offline banner', () => {
  it('says how old the data on screen is', async () => {
    start('/');
    // The signed-in page has loaded data from the server.
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('Opening Sabaq'),
    );
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(await screen.findByText(/You are seeing what was saved/)).toBeInTheDocument();
  });
});
