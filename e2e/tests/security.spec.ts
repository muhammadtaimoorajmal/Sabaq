import { type APIRequestContext, expect, test } from '@playwright/test';
import { NEW_PASSWORD, newEmail, signUp } from './helpers';

/**
 * Security controls seen from the outside, as an attacker would probe them. The full review,
 * against the OWASP Top 10, is in docs/testing/security-review.md.
 */

async function register(request: APIRequestContext) {
  const response = await request.post('/api/auth/register', {
    data: { name: 'Sara Javed', email: newEmail(), password: NEW_PASSWORD },
  });
  expect(response.status()).toBe(201);
  const { accessToken } = (await response.json()) as { accessToken: string };
  return { Authorization: `Bearer ${accessToken}` };
}

test.describe('the web app', () => {
  test('has a Content Security Policy that blocks injected scripts and nothing else', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const seen: string[] = [];
      (window as unknown as { cspViolations: string[] }).cspViolations = seen;
      document.addEventListener('securitypolicyviolation', (event) => {
        seen.push(`${event.violatedDirective} ${event.blockedURI}`);
      });
    });
    await signUp(page);
    for (const path of ['/', '/timeline', '/planner', '/classes', '/settings', '/inbox']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    }
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');

    const policy = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(
      await page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations),
    ).toEqual([]);

    // Markup injected the way a cross-site scripting attack would: its handler must not run.
    const ran = await page.evaluate(async () => {
      const marker = window as unknown as { injected?: boolean };
      document.body.insertAdjacentHTML(
        'beforeend',
        '<img src="data:," onerror="window.injected = true" alt="">',
      );
      await new Promise((resolve) => setTimeout(resolve, 300));
      return marker.injected === true;
    });
    expect(ran).toBe(false);
  });
});

test.describe('the API', () => {
  test('sends security headers and hides what it runs on', async ({ request }) => {
    const response = await request.get('/api/health');
    const headers = response.headers();
    expect(headers['x-powered-by']).toBeUndefined();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['content-security-policy']).toContain("default-src 'none'");
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['referrer-policy']).toBe('no-referrer');
    expect(headers['cache-control']).toContain('no-store');
  });

  test('keeps the session cookie out of reach of scripts and other sites', async ({ request }) => {
    const response = await request.post('/api/auth/register', {
      data: { name: 'Sara Javed', email: newEmail(), password: NEW_PASSWORD },
    });
    const cookie = response.headers()['set-cookie'] ?? '';
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api\/auth/i);
    expect(await response.text()).not.toContain('passwordHash');
  });

  test('refuses query operators where text is expected', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: { email: { $ne: null }, password: { $ne: null } },
    });
    expect(response.status()).toBe(400);
  });

  test('never lets one student see or change another student’s work', async ({ request }) => {
    const owner = await register(request);
    const created = await request.post('/api/tasks', {
      headers: owner,
      data: {
        title: 'Private reading notes',
        type: 'assignment',
        dueAt: new Date(Date.now() + 86_400_000).toISOString(),
      },
    });
    expect(created.status()).toBe(201);
    const { id } = (await created.json()) as { id: string };

    const stranger = await register(request);
    const read = await request.get(`/api/tasks/${id}`, { headers: stranger });
    expect(read.status()).toBe(404);
    const changed = await request.patch(`/api/tasks/${id}`, {
      headers: stranger,
      data: { title: 'Changed' },
    });
    expect(changed.status()).toBe(404);
    const removed = await request.delete(`/api/tasks/${id}`, { headers: stranger });
    expect(removed.status()).toBe(404);
    expect((await request.get(`/api/tasks/${id}`, { headers: owner })).status()).toBe(200);
  });

  test('keeps the admin console to admins', async ({ request }) => {
    const student = await register(request);
    expect((await request.get('/api/admin/overview', { headers: student })).status()).toBe(403);
    expect((await request.get('/api/admin/overview')).status()).toBe(401);
  });

  test('rejects forged and tampered access tokens', async ({ request }) => {
    const { Authorization } = await register(request);
    const [header, payload] = Authorization.replace('Bearer ', '').split('.');
    const unsigned = `${header}.${payload}.`;
    const none = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${payload}.`;
    for (const token of [unsigned, none, 'not-a-token']) {
      const response = await request.get('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(response.status(), token).toBe(401);
    }
  });
});
