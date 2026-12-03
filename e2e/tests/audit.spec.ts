import { expect, type Page, test } from '@playwright/test';
import { expectNoViolations, NEW_PASSWORD, newEmail, scrollsSideways } from './helpers';

/**
 * The accessibility audit: every page of Sabaq, checked in a real browser for WCAG 2.2 A and
 * AA (axe, including colour contrast) in every display, for reflow at 200% and 400% zoom, in
 * right-to-left Urdu, with the WCAG text-spacing overrides, and for a visible focus indicator on
 * every Tab stop. The manual screen-reader pass is recorded in docs/testing/accessibility-audit.md.
 */

const DEMO_CODE = 'NRTH-5A26';
const ADMIN = { email: 'admin@northfield.example', password: 'sabaq-demo' };

interface Student {
  classId: string;
  taskId: string;
  groupId: string;
}

/**
 * A fresh student in the demo class, so class, task and group pages have real content, with the
 * given display preferences. Signs this browser in; never changes the shared demo accounts.
 */
async function newStudent(page: Page, preferences: Record<string, unknown> = {}): Promise<Student> {
  const registered = await page.request.post('/api/auth/register', {
    data: {
      name: 'Sara Javed',
      email: newEmail(),
      password: NEW_PASSWORD,
      preferences: { timeZone: 'Asia/Karachi', ...preferences },
    },
  });
  expect(registered.status()).toBe(201);
  const { accessToken } = (await registered.json()) as { accessToken: string };
  const headers = { Authorization: `Bearer ${accessToken}` };
  const joined = await page.request.post('/api/classes/join', {
    headers,
    data: { code: DEMO_CODE },
  });
  expect(joined.status()).toBe(201);
  const classId = String(((await joined.json()) as { id: string }).id);
  const day = (offset: number) =>
    new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const range = `from=${day(-30)}&to=${day(30)}`;
  const agendaResponse = await page.request.get(`/api/agenda?${range}`, { headers });
  expect(agendaResponse.status()).toBe(200);
  const agenda = (await agendaResponse.json()) as { tasks: { id: string }[] };
  const groups = (await (
    await page.request.get(`/api/classes/${classId}/groups`, { headers })
  ).json()) as { id: string }[];
  expect(agenda.tasks.length, 'the demo class has tasks').toBeGreaterThan(0);
  expect(groups.length, 'the demo class has study groups').toBeGreaterThan(0);
  // Finish the welcome steps so pages open directly.
  await page.request.post('/api/account/onboarding', { headers });
  return { classId, taskId: agenda.tasks[0]?.id ?? '', groupId: groups[0]?.id ?? '' };
}

/** Every page a student can open, with real content. */
const studentPages = ({ classId, taskId, groupId }: Student) => [
  '/',
  '/timeline',
  '/timeline?view=week',
  '/timeline?view=month',
  '/planner',
  '/inbox',
  '/classes',
  `/classes/${classId}`,
  `/classes/${classId}?tab=courses`,
  `/classes/${classId}?tab=members`,
  `/classes/${classId}?tab=workload`,
  `/classes/${classId}?tab=groups`,
  '/groups',
  `/groups/${groupId}`,
  '/workload',
  `/tasks/${taskId}`,
  '/notifications',
  '/settings',
  '/welcome',
  '/join',
  '/classes/new',
];

/** Pages for people who are not signed in. */
const PUBLIC_PAGES = [
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/design-system',
  '/no-such-page',
];

/** Opens a page and waits until its content (not a loading placeholder) is on screen. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 10_000 });
}

const DISPLAYS = [
  { name: 'light', preferences: { theme: 'light' } },
  { name: 'dark and compact', preferences: { theme: 'dark', density: 'compact' } },
  { name: 'high contrast at 150%', preferences: { theme: 'high-contrast', textScale: 1.5 } },
  { name: 'Urdu, right to left', preferences: { language: 'ur' } },
];

test.describe('WCAG 2.2 AA on every page, in every display', () => {
  test.setTimeout(300_000);
  for (const display of DISPLAYS) {
    test(`signed-in pages (${display.name})`, async ({ page }) => {
      const student = await newStudent(page, display.preferences);
      for (const path of studentPages(student)) {
        await test.step(path, async () => {
          await open(page, path);
          await expectNoViolations(page);
        });
      }
    });

    test(`public pages (${display.name})`, async ({ page }) => {
      await page.addInitScript((saved) => {
        window.localStorage.setItem('sabaq.preferences', JSON.stringify(saved));
      }, display.preferences);
      for (const path of PUBLIC_PAGES) {
        await test.step(path, async () => {
          await open(page, path);
          await expectNoViolations(page);
        });
      }
    });
  }

  test('the admin console', async ({ page }) => {
    await page.goto('/sign-in');
    await page.locator('#sign-in-email').fill(ADMIN.email);
    await page.locator('#sign-in-password').fill(ADMIN.password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Sign in');
    for (const path of ['/admin', '/admin?tab=people', '/admin?tab=classes']) {
      await test.step(path, async () => {
        await open(page, path);
        await expectNoViolations(page);
        expect(await scrollsSideways(page)).toBe(false);
      });
    }
  });
});

test.describe('reflow', () => {
  test.setTimeout(300_000);

  test('every page at 200% zoom (1280 × 800 seen as 640 × 400)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    const student = await newStudent(page);
    for (const path of studentPages(student)) {
      await test.step(path, async () => {
        await open(page, path);
        expect(await scrollsSideways(page), path).toBe(false);
      });
    }
  });

  test('every page at 400% zoom in Urdu (320 px wide, right to left)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const student = await newStudent(page, { language: 'ur' });
    for (const path of [...studentPages(student), ...PUBLIC_PAGES]) {
      await test.step(path, async () => {
        await open(page, path);
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
        expect(await scrollsSideways(page), path).toBe(false);
      });
    }
  });

  test('every page with the WCAG text-spacing overrides (1.4.12)', async ({ page }) => {
    const student = await newStudent(page);
    for (const path of studentPages(student)) {
      await test.step(path, async () => {
        await open(page, path);
        await page.addStyleTag({
          content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
            word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`,
        });
        expect(await scrollsSideways(page), path).toBe(false);
      });
    }
  });
});

test.describe('keyboard', () => {
  test.setTimeout(300_000);

  test('every Tab stop on every page shows where focus is', async ({ page }) => {
    const student = await newStudent(page);
    for (const path of studentPages(student)) {
      await test.step(path, async () => {
        await open(page, path);
        const problems: string[] = [];
        for (let stop = 0; stop < 40; stop += 1) {
          await page.keyboard.press('Tab');
          const focus = await page.evaluate(() => {
            const element = document.activeElement as HTMLElement | null;
            if (!element || element === document.body) return null;
            const style = getComputedStyle(element);
            const outlined = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
            const ringed = style.boxShadow !== 'none';
            return {
              name:
                element.getAttribute('aria-label') ??
                element.textContent?.trim().slice(0, 40) ??
                element.tagName,
              visible: outlined || ringed,
              inView: element.getBoundingClientRect().height > 0,
            };
          });
          if (focus && (!focus.visible || !focus.inView)) problems.push(focus.name);
        }
        expect(problems, `${path}: focus not visible on`).toEqual([]);
      });
    }
  });
});
