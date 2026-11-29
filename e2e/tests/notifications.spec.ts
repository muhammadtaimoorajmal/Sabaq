import { type Browser, expect, type Page, test } from '@playwright/test';
import { expectNoViolations, NEW_PASSWORD, newEmail, scrollsSideways } from './helpers';

/** The demo class's join code (see the API's demo data). */
const DEMO_CODE = 'NRTH-5A26';

/** A wall-clock time in UTC, `minutes` from now, as HH:mm. */
const utcTime = (minutes: number) =>
  new Date(Date.now() + minutes * 60_000).toISOString().slice(11, 16);

async function newStudent(browser: Browser, preferences: Record<string, unknown>): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  const response = await page.request.post('/api/auth/register', {
    data: { name: 'Sara Javed', email: newEmail(), password: NEW_PASSWORD, preferences },
  });
  expect(response.status()).toBe(201);
  await page.goto(`/join?code=${DEMO_CODE}`);
  await page.getByRole('button', { name: 'Join class' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'BS Computer Science · 5A' }),
  ).toBeVisible();
  return page;
}

test('every notification opens what it is about', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Student' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Zara');
  await page.getByRole('link', { name: /^Notifications/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible();
  await expectNoViolations(page);
  expect(await scrollsSideways(page)).toBe(false);

  const list = page.getByRole('region', { name: 'Notifications' });
  const hrefs = await list
    .getByRole('link')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThan(3);
  for (const href of hrefs) {
    expect(href.startsWith('/'), href).toBe(true);
    await page.goto(href);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Page not found' }), href).toHaveCount(0);
    await expect(page.getByText(/does not exist, or you cannot see it|not found/i)).toHaveCount(0);
  }
});

test('nothing arrives during quiet hours, and focus mode holds everything', async ({ browser }) => {
  // Quiet hours around now, in UTC.
  const student = await newStudent(browser, {
    timeZone: 'UTC',
    notifications: { quietHours: { enabled: true, start: utcTime(-60), end: utcTime(60) } },
  });
  const title = `Essay ${Date.now()}`;

  // The class representative posts while the student's quiet hours are on.
  const rep = await (await browser.newContext()).newPage();
  await rep.goto('/sign-in');
  await rep.getByRole('button', { name: 'Class representative' }).click();
  await expect(rep.getByRole('heading', { level: 1 })).toContainText('Hamza');
  await rep.getByRole('link', { name: 'Classes' }).first().click();
  await rep.getByRole('link', { name: /BS Computer Science/ }).click();
  await rep.getByRole('button', { name: 'Post announcement' }).click();
  const composer = rep.getByRole('dialog', { name: 'Post an announcement' });
  await composer.getByLabel(/^Title/).fill(title);
  await composer.getByRole('button', { name: 'Tomorrow' }).click();
  await composer.getByRole('button', { name: 'Post announcement' }).click();
  await expect(rep.getByText(/Posted to BS Computer Science/)).toBeVisible();

  // The announcement is in the class, but no notification reaches the student yet.
  await student.goto('/notifications');
  await expect(student.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible();
  await expect(student.getByText(`New announcement: ${title}`)).toHaveCount(0);

  // Focus mode: a banner on every page, unread counts hidden, and a way to end it.
  await student.getByRole('button', { name: 'For 1 hour' }).click();
  const banner = student.getByRole('region', { name: 'Focus mode' });
  await expect(banner).toContainText('Focus mode is on until');
  await student.getByRole('link', { name: 'Today' }).first().click();
  await expect(student.getByRole('heading', { level: 1 })).toContainText('Good');
  await expect(banner).toBeVisible();
  await expect(student.getByRole('link', { name: 'Notifications', exact: true })).toBeVisible();
  await expectNoViolations(student);
  await banner.getByRole('button', { name: 'End focus' }).click();
  await expect(banner).toHaveCount(0);
});
