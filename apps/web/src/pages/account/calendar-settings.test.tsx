import { screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { routes } from '../../app/routes';
import { callsTo, json, mockApi, session, type Handlers } from '../../test/api';
import { accessibilityViolations, renderWithProviders } from '../../test/render';

const FIRST = 'http://localhost/api/calendar/first-secret-token.ics';
const SECOND = 'http://localhost/api/calendar/second-secret-token.ics';

function start(path: string, handlers: Handlers) {
  const fetchMock = mockApi({
    'POST /api/auth/refresh': () => json(200, session()),
    'GET /api/auth/sessions': () => json(200, []),
    ...handlers,
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { ...renderWithProviders(<App router={router} />), router, fetchMock };
}

describe('calendar settings', () => {
  it('turns calendar export on, copies the address, replaces it and turns it off', async () => {
    let url: string | null = null;
    const { user, fetchMock, container } = start('/settings', {
      'GET /api/account/calendar': () => json(200, { url }),
      'POST /api/account/calendar': () => {
        url = url ? SECOND : FIRST;
        return json(200, { url });
      },
      'DELETE /api/account/calendar': () => {
        url = null;
        return json(204);
      },
    });
    const section = await screen.findByRole('region', { name: 'Calendar' });
    expect(await within(section).findByText('Calendar export is off.')).toBeInTheDocument();
    await user.click(within(section).getByRole('button', { name: 'Get a calendar address' }));

    const field = await within(section).findByRole('textbox', { name: 'Your calendar address' });
    expect(field).toHaveValue(FIRST);
    expect(field).toHaveAccessibleDescription(/Keep it private/);
    expect(within(section).getByRole('link', { name: 'Download a copy (.ics)' })).toHaveAttribute(
      'href',
      FIRST,
    );
    expect(await accessibilityViolations(container)).toEqual([]);

    await user.click(within(section).getByRole('button', { name: 'Copy address' }));
    expect(await navigator.clipboard.readText()).toBe(FIRST);
    expect(await screen.findByText('Calendar address copied.')).toBeInTheDocument();

    await user.click(within(section).getByRole('button', { name: 'Get a new address' }));
    const confirm = await screen.findByRole('dialog', { name: 'Replace the calendar address?' });
    await user.click(within(confirm).getByRole('button', { name: 'Get a new address' }));
    await waitFor(() => expect(field).toHaveValue(SECOND));
    expect(await screen.findByText('New calendar address ready.')).toBeInTheDocument();
    expect(callsTo(fetchMock, 'POST', '/api/account/calendar')).toHaveLength(2);

    await user.click(within(section).getByRole('button', { name: 'Turn off' }));
    expect(await within(section).findByText('Calendar export is off.')).toBeInTheDocument();
    expect(callsTo(fetchMock, 'DELETE', '/api/account/calendar')).toHaveLength(1);
  });

  it('opens at the calendar section from the command palette', async () => {
    const { user, router } = start('/', {
      'GET /api/account/calendar': () => json(200, { url: null }),
    });
    await screen.findByRole('heading', { level: 1 });
    await user.keyboard('{Control>}k{/Control}');
    const palette = await screen.findByRole('dialog', { name: 'Search and commands' });
    await user.type(within(palette).getByRole('combobox'), 'calendar app');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings'));
    expect(router.state.location.hash).toBe('#section-calendar');
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 2, name: 'Calendar' })).toHaveFocus(),
    );
  });

  it('says when the settings could not be loaded', async () => {
    start('/settings', {
      'GET /api/account/calendar': () => json(500, { error: { code: 'internal' } }),
    });
    expect(
      await screen.findByText('Calendar settings could not be loaded.', {}, { timeout: 8000 }),
    ).toBeInTheDocument();
  });
});
