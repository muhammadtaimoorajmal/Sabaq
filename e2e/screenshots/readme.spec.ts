/**
 * Captures the screenshots and tour frames shown in the README, from the real app with the demo
 * class. Run with `npm run screenshots`; images are written to docs/assets/screenshots.
 * Each capture signs up a fresh student, so the shared demo accounts never change.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { API_URL } from '../playwright.config';
import { NEW_PASSWORD, newEmail } from '../tests/helpers';

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../docs/assets/screenshots',
);
const DEMO_CODE = 'NRTH-5A26';

interface Student {
  classId: string;
  taskId: string;
}

async function newStudent(page: Page, preferences: Record<string, unknown> = {}): Promise<Student> {
  const email = newEmail();
  const registered = await page.request.post('/api/auth/register', {
    data: {
      name: 'Sara Javed',
      email,
      password: NEW_PASSWORD,
      preferences: { timeZone: 'Asia/Karachi', motion: 'reduce', ...preferences },
    },
  });
  expect(registered.status()).toBe(201);
  const { accessToken } = (await registered.json()) as { accessToken: string };
  const headers = { Authorization: `Bearer ${accessToken}` };
  // A settled account, as after the first week: address confirmed, student ID set, tour seen.
  const mail = (await (
    await page.request.get(`${API_URL}/api/dev/mail?to=${encodeURIComponent(email)}`)
  ).json()) as { text: string }[];
  const token = /#token=([\w-]+)/.exec(mail.map((message) => message.text).join(' '))?.[1];
  expect(token, 'the confirmation e-mail').toBeTruthy();
  await page.request.post('/api/auth/verify-email', { data: { token } });
  await page.request.patch('/api/account/profile', { headers, data: { studentId: '70412' } });
  await page.addInitScript(() => window.localStorage.setItem('sabaq.tourOffer', 'dismissed'));
  const joined = await page.request.post('/api/classes/join', {
    headers,
    data: { code: DEMO_CODE },
  });
  expect(joined.status()).toBe(201);
  const classId = String(((await joined.json()) as { id: string }).id);
  const day = (offset: number) =>
    new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const agenda = (await (
    await page.request.get(`/api/agenda?from=${day(0)}&to=${day(30)}`, { headers })
  ).json()) as { tasks: { id: string; submissionRule: unknown }[] };
  await page.request.post('/api/account/onboarding', { headers });
  const task = agenda.tasks.find((item) => item.submissionRule) ?? agenda.tasks[0];
  return { classId, taskId: task?.id ?? '' };
}

/** Opens a page and waits until it has settled: data loaded, nothing busy, fonts ready. */
async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 10_000 });
  await page.evaluate(() => document.fonts.ready);
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
}

test.beforeAll(async () => {
  await mkdir(path.join(OUT, 'tour'), { recursive: true });
});

test('desktop screens and the tour', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { classId, taskId } = await newStudent(page, { theme: 'light' });

  const screens: [string, string][] = [
    ['today', '/'],
    ['timeline', '/timeline'],
    ['inbox', '/inbox'],
    ['task', `/tasks/${taskId}`],
    ['workload', '/workload'],
    ['planner', '/planner'],
    ['groups', '/groups'],
    ['class', `/classes/${classId}`],
  ];
  let frame = 0;
  for (const [name, url] of screens) {
    await open(page, url);
    await shot(page, `desktop-${name}`);
    await page.screenshot({
      path: path.join(OUT, 'tour', `${String(frame++).padStart(2, '0')}.png`),
    });
  }

  await open(page, '/');
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('lab');
  await page.waitForTimeout(800);
  await shot(page, 'desktop-palette');
  await page.screenshot({
    path: path.join(OUT, 'tour', `${String(frame++).padStart(2, '0')}.png`),
  });
});

test('desktop in dark and in Urdu', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await newStudent(page, { theme: 'dark' });
  await open(page, '/');
  await shot(page, 'desktop-today-dark');
});

test('desktop in Urdu, right to left', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await newStudent(page, { language: 'ur' });
  await open(page, '/');
  await shot(page, 'desktop-today-urdu');
});

test('phone screens', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const { taskId } = await newStudent(page, { theme: 'light' });
  for (const [name, url] of [
    ['today', '/'],
    ['inbox', '/inbox'],
    ['task', `/tasks/${taskId}`],
    ['workload', '/workload'],
  ] as const) {
    await open(page, url);
    await shot(page, `phone-${name}`);
  }
  await context.close();
});

test('phone in dark', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await newStudent(page, { theme: 'dark' });
  await open(page, '/timeline');
  await shot(page, 'phone-timeline-dark');
  await context.close();
});
