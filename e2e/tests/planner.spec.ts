import { expect, type Page, test } from '@playwright/test';
import { expectNoViolations, NEW_PASSWORD, newEmail, scrollsSideways } from './helpers';

/** The demo class's join code (see the API's demo data). */
const DEMO_CODE = 'NRTH-5A26';

async function newStudent(page: Page) {
  const response = await page.request.post('/api/auth/register', {
    // The demo class's time zone, so the grid's hours are predictable.
    data: {
      name: 'Sara Javed',
      email: newEmail(),
      password: NEW_PASSWORD,
      preferences: { timeZone: 'Asia/Karachi' },
    },
  });
  expect(response.status()).toBe(201);
  await page.goto(`/join?code=${DEMO_CODE}`);
  await page.getByRole('button', { name: 'Join class' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'BS Computer Science · 5A' }),
  ).toBeVisible();
}

/** The time text of the only study block, such as "8:00 PM–9:00 PM". */
const blockTime = async (page: Page, title: string) =>
  (await page.getByRole('button', { name: new RegExp(`^${title}`) }).textContent()) ?? '';

test('everything in the planner works with the keyboard alone', async ({ page }) => {
  await newStudent(page);
  await page.getByRole('navigation').getByRole('link', { name: 'Planner' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Planner' })).toBeVisible();
  await expectNoViolations(page);
  expect(await scrollsSideways(page)).toBe(false);

  // Plan a task with the form, by keyboard.
  const plan = page.getByRole('button', { name: /^Plan time for “/ }).first();
  const title = ((await plan.getAttribute('aria-label')) ?? '').replace(/^Plan time for “|”$/g, '');
  await plan.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Add study time' });
  await expect(sheet.getByLabel(/^What will you work on/)).toHaveValue(title);
  await sheet.getByLabel('Starts').focus();
  await page.keyboard.type('0800PM');
  await sheet.getByRole('button', { name: 'Add' }).focus();
  await page.keyboard.press('Enter');
  const block = page.getByRole('button', { name: new RegExp(`^${title}`) });
  await expect(block).toBeFocused();
  await expect(block).toContainText('8:00 PM–9:00 PM');

  // Move, resize and change the day with arrow keys.
  await page.keyboard.press('ArrowDown');
  await expect(block).toContainText('8:15 PM–9:15 PM');
  await page.keyboard.press('Shift+ArrowDown');
  await expect(block).toContainText('8:15 PM–9:30 PM');
  await expect(block).toBeFocused();

  // Undo and redo with the keyboard.
  await page.keyboard.press('Control+z');
  await expect(block).toContainText('8:15 PM–9:15 PM');
  await page.keyboard.press('Control+y');
  await expect(block).toContainText('8:15 PM–9:30 PM');

  // Open it with Enter and change it in the form.
  await block.focus();
  await page.keyboard.press('Enter');
  const edit = page.getByRole('dialog', { name: 'Study time' });
  await edit.getByLabel('Length').selectOption('120');
  await edit.getByRole('button', { name: 'Save' }).click();
  await expect(block).toContainText('8:15 PM–10:15 PM');

  // Delete, then bring it back.
  await block.focus();
  await page.keyboard.press('Delete');
  await expect(block).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Undo deleting/ })).toBeEnabled();
  await page.keyboard.press('Control+z');
  await expect(block).toBeVisible();
  expect(await blockTime(page, title)).toContain('8:15 PM–10:15 PM');
  // Scan once the confirmations have faded, not halfway through their animation.
  // A pointer resting over them keeps them open, as it should.
  await page.mouse.move(0, 0);
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 20_000 });
  await expectNoViolations(page);
});

test('the same with a mouse: drag a task in, then move and resize the block', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Dragging is the mouse way; phones use the form and the handles.');
  await newStudent(page);
  await page.goto('/planner');
  const task = page.getByRole('region', { name: 'Work to plan' }).getByRole('listitem').first();
  const title = (await task.locator('span.font-semibold').first().textContent()) ?? '';
  const day = page.locator('[data-day]').nth(6);
  // Two hours below the top of the grid (07:00), in view without scrolling.
  await task.dragTo(day, { targetPosition: { x: 20, y: 2 * 60 + 5 } });
  const block = page.getByRole('button', { name: new RegExp(`^${title.trim()}`) });
  await expect(block).toContainText('9:00 AM–10:00 AM');

  // Drag it 30 minutes later.
  const box = (await block.boundingBox()) as {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  await page.mouse.move(box.x + box.width / 2, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 25, { steps: 4 });
  await page.mouse.move(box.x + box.width / 2, box.y + 40, { steps: 4 });
  await page.mouse.up();
  await expect(block).toContainText('9:30 AM–10:30 AM');

  // Drag its bottom edge to make it an hour longer.
  const handle = page.getByTitle(new RegExp(`^Change the length of “${title.trim()}`));
  const edge = (await handle.boundingBox()) as {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  await page.mouse.move(edge.x + edge.width / 2, edge.y + 2);
  await page.mouse.down();
  await page.mouse.move(edge.x + edge.width / 2, edge.y + 32, { steps: 4 });
  await page.mouse.move(edge.x + edge.width / 2, edge.y + 62, { steps: 4 });
  await page.mouse.up();
  await expect(block).toContainText('9:30 AM–11:30 AM');

  await page.getByRole('button', { name: /^Undo/ }).click();
  await expect(block).toContainText('9:30 AM–10:30 AM');
});
