import { expect, test } from '@playwright/test';
import { expectNoViolations, NEW_PASSWORD, newEmail } from './helpers';

/** The demo admin (see the API's demo data). Only fresh accounts are changed here. */
const ADMIN = { email: 'admin@northfield.example', password: 'sabaq-demo' };

test('an admin finds an account, suspends it at once and lifts the suspension', async ({
  page,
  browser,
}) => {
  const email = newEmail();
  const name = `Student ${Math.random().toString(36).slice(2, 8)}`;
  const registered = await page.request.post('/api/auth/register', {
    data: { name, email, password: NEW_PASSWORD },
  });
  expect(registered.status()).toBe(201);
  // The account is signed in elsewhere, in its own browser.
  const elsewhere = await browser.newContext();
  const theirPage = await elsewhere.newPage();
  await theirPage.goto('/sign-in');
  await theirPage.locator('#sign-in-email').fill(email);
  await theirPage.locator('#sign-in-password').fill(NEW_PASSWORD);
  await theirPage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(theirPage.getByRole('heading', { level: 1 })).not.toHaveText('Sign in');

  await page.context().clearCookies();
  await page.goto('/sign-in');
  await page.locator('#sign-in-email').fill(ADMIN.email);
  await page.locator('#sign-in-password').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Sign in');

  await page.goto('/admin');
  await expect(page.getByRole('region', { name: 'People' })).toBeVisible();
  await expectNoViolations(page);

  await page.getByRole('tab', { name: 'People' }).click();
  await page.getByRole('searchbox', { name: /Search/ }).fill(email);
  const row = page.getByRole('listitem').filter({ hasText: email });
  await expect(row).toHaveCount(1);
  await expectNoViolations(page);
  await row.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Suspend account' }).click();
  await page
    .getByRole('dialog', { name: `Suspend ${name}?` })
    .getByRole('button', { name: 'Suspend account' })
    .click();
  await expect(row.getByText('Suspended', { exact: true })).toBeVisible();

  // Signed out on the other device, and sign-in explains why.
  await theirPage.reload();
  await expect(theirPage.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  await theirPage.locator('#sign-in-email').fill(email);
  await theirPage.locator('#sign-in-password').fill(NEW_PASSWORD);
  await theirPage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(theirPage.getByRole('alert')).toContainText('This account has been suspended.');

  await row.getByRole('button', { name: `Actions for ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Lift suspension' }).click();
  await page
    .getByRole('dialog', { name: `Lift the suspension of ${name}?` })
    .getByRole('button', { name: 'Lift suspension' })
    .click();
  await expect(row.getByText('Suspended', { exact: true })).toHaveCount(0);
  await theirPage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(theirPage.getByRole('heading', { level: 1 })).not.toHaveText('Sign in');
  await elsewhere.close();
});

test('people who are not admins cannot open the admin console', async ({ page }) => {
  const registered = await page.request.post('/api/auth/register', {
    data: { name: 'Sara Javed', email: newEmail(), password: NEW_PASSWORD },
  });
  expect(registered.status()).toBe(201);
  await page.goto('/admin');
  await expect(page.getByText('Only admins can open this page.')).toBeVisible();
  expect((await page.request.get('/api/admin/overview')).status()).toBe(401);
});
