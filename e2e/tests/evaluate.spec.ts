import { expect, test } from '@playwright/test';
import { expectNoViolations, scrollsSideways } from './helpers';

test.describe('self-run evaluation page', () => {
  test('times a task, scores the usability questionnaire and builds the message to send', async ({
    page,
  }) => {
    await page.goto('/evaluate.html');
    await expectNoViolations(page);
    expect(await scrollsSideways(page)).toBe(false);

    await page.getByLabel('Your code').fill('E4');
    await page.getByLabel('Which tools did you use?').fill('WhatsApp and PDF');
    const first = page.locator('.card', { hasText: 'T1 · On Today' });
    await first.getByRole('button', { name: 'Start' }).click();
    await first.getByRole('button', { name: 'Done' }).click();
    await expect(first.getByRole('status')).toContainText('Done in');

    // Answering 3 to every statement gives a SUS score of exactly 50.
    for (let item = 1; item <= 10; item += 1) {
      await page.locator(`input[name="sus${item}"][value="3"]`).check();
    }
    await page.getByLabel('What did you like?').fill('The next deadline first');

    // Answers survive a reload, so switching tabs on a phone loses nothing.
    await page.reload();
    await expect(page.getByLabel('Your code')).toHaveValue('E4');

    await page.getByRole('button', { name: 'Make my message' }).click();
    const message = page.locator('#out');
    await expect(message).toContainText('Sabaq evaluation · E4');
    await expect(message).toContainText('T1: done');
    await expect(message).toContainText('T2: skipped');
    await expect(message).toContainText('B6: skipped');
    await expect(message).toContainText('Usual tools: WhatsApp and PDF');
    await expect(message).toContainText('score 50');
    await expect(message).toContainText('Liked: The next deadline first');
  });
});
