import { expect, type Page, test } from '@playwright/test';
import { expectNoViolations, NEW_PASSWORD, newEmail } from './helpers';

/**
 * A fresh account that represents a class of its own, so every primary action is available
 * to it, including posting announcements. Shared demo accounts are never changed.
 */
async function newClassRep(page: Page) {
  const register = await page.request.post('/api/auth/register', {
    data: { name: 'Sara Javed', email: newEmail(), password: NEW_PASSWORD },
  });
  expect(register.status()).toBe(201);
  const { accessToken } = (await register.json()) as { accessToken: string };
  const created = await page.request.post('/api/classes', {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      name: 'Power users',
      program: 'BS Computer Science',
      term: 'Fall 2026',
      timeZone: 'Asia/Karachi',
    },
  });
  expect(created.status()).toBe(201);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

async function openPalette(page: Page) {
  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Search and commands' });
  await expect(palette.getByRole('combobox')).toBeFocused();
  return palette;
}

async function runCommand(page: Page, name: string) {
  const palette = await openPalette(page);
  await palette.getByRole('combobox').fill(name);
  await palette.getByRole('option', { name, exact: true }).click();
  await expect(palette).toBeHidden();
}

/** Each primary action, where it lives on screen, and what it opens. */
const ACTIONS = [
  {
    command: 'Add a personal task',
    page: '/',
    button: 'Add a personal task',
    opens: { role: 'dialog', name: 'Add a personal task' },
  },
  {
    command: 'Add study time',
    page: '/planner',
    button: 'Add study time',
    opens: { role: 'dialog', name: 'Add study time' },
  },
  {
    command: 'Post an announcement',
    page: '/inbox',
    button: 'Post announcement',
    opens: { role: 'dialog', name: 'Post an announcement' },
  },
  {
    command: 'Start a study group',
    page: '/groups',
    button: 'Start a group',
    opens: { role: 'dialog', name: 'Start a study group' },
  },
  {
    command: 'Join a class',
    page: '/classes',
    button: 'Join a class',
    opens: { role: 'heading', name: 'Join a class' },
  },
  {
    command: 'Create a class',
    page: '/classes',
    button: 'Create a class',
    opens: { role: 'heading', name: 'Create a class' },
  },
] as const;

test.describe('every primary action is reachable from the interface and the palette', () => {
  for (const action of ACTIONS) {
    test(action.command, async ({ page }) => {
      await newClassRep(page);
      const target = page.getByRole(action.opens.role, { name: action.opens.name, exact: true });

      await page.goto(action.page);
      await page
        .getByRole('main')
        .getByRole(action.page === '/classes' ? 'link' : 'button', {
          name: action.button,
          exact: true,
        })
        .first()
        .click();
      await expect(target.first()).toBeVisible();

      await page.goto('/notifications');
      await expect(page.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible();
      await runCommand(page, action.command);
      await expect(target.first()).toBeVisible();
    });
  }

  test('every page, from the navigation and from the palette', async ({ page }) => {
    await newClassRep(page);
    const pages = [
      ['Timeline', '/timeline'],
      ['Planner', '/planner'],
      ['Inbox', '/inbox'],
      ['Classes', '/classes'],
      ['Study groups', '/groups'],
      ['Notifications', '/notifications'],
      ['Workload', '/workload'],
      ['Settings', '/settings'],
      ['Today', '/'],
    ] as const;
    for (const [name, path] of pages) {
      await runCommand(page, name);
      await expect(page).toHaveURL(new RegExp(`${path === '/' ? '' : path}/?$`));
      // Focus moves to the new page's heading, so screen readers announce where they are.
      await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    }
  });
});

test('the palette, help and the tour work by keyboard and pass axe', async ({ page }) => {
  await newClassRep(page);
  const palette = await openPalette(page);
  await palette.getByRole('combobox').fill('plan');
  await expectNoViolations(page);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/planner$/);

  await page.locator('body').click({ position: { x: 1, y: 1 } });
  await page.keyboard.press('Shift+?');
  const help = page.getByRole('dialog', { name: 'Help' });
  await expect(help).toBeVisible();
  await expect(help.getByText('Drag tasks into the week', { exact: false })).toBeVisible();
  await expectNoViolations(page);
  await help.getByRole('button', { name: 'Take the tour' }).click();

  const tour = page.getByRole('dialog', { name: 'Today comes first' });
  await expect(tour).toBeVisible();
  await expectNoViolations(page);
  for (let step = 0; step < 3; step += 1) await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.keyboard.press('g');
  await page.keyboard.press('i');
  await expect(page).toHaveURL(/\/inbox$/);
});

test('calendar export gives a private address that calendar apps can subscribe to', async ({
  page,
}) => {
  await newClassRep(page);
  await page.goto('/settings#section-calendar');
  const section = page.getByRole('region', { name: 'Calendar' });
  await section.getByRole('button', { name: 'Get a calendar address' }).click();
  const field = section.getByRole('textbox', { name: 'Your calendar address' });
  await expect(field).toHaveValue(/\/api\/calendar\/[\w-]{32}\.ics$/);
  const url = await field.inputValue();

  const feed = await page.request.get(url);
  expect(feed.status()).toBe(200);
  expect(feed.headers()['content-type']).toContain('text/calendar');
  const body = await feed.text();
  expect(body).toMatch(/^BEGIN:VCALENDAR\r\n/);
  expect(body).toContain('END:VCALENDAR');
  await expectNoViolations(page);

  await section.getByRole('button', { name: 'Turn off' }).click();
  await expect(section.getByText('Calendar export is off.')).toBeVisible();
  expect((await page.request.get(url)).status()).toBe(404);
});

test('Sabaq can be installed as an app', async ({ page }) => {
  await page.goto('/sign-in');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBe('/manifest.webmanifest');
  const manifest = (await (await page.request.get(href ?? '')).json()) as {
    name: string;
    display: string;
    start_url: string;
    icons: { src: string; sizes: string; purpose?: string }[];
  };
  expect(manifest).toMatchObject({ name: 'Sabaq', display: 'standalone', start_url: '/' });
  expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );
  expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
  for (const icon of manifest.icons) {
    const response = await page.request.get(icon.src);
    expect(response.status(), icon.src).toBe(200);
  }
});
