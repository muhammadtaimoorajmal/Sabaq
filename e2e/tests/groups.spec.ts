import { type Browser, expect, type Page, test } from '@playwright/test';
import { expectNoViolations, NEW_PASSWORD, newEmail, scrollsSideways } from './helpers';

/** The demo class's join code (see the API's demo data). */
const DEMO_CODE = 'NRTH-5A26';

async function newStudent(browser: Browser, name: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  const response = await page.request.post('/api/auth/register', {
    data: {
      name,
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
  return page;
}

test('a student starts a group, and a classmate finds and joins it in seconds', async ({
  browser,
}) => {
  const name = `HCI circle ${Date.now()}`;

  // The organiser starts an open group for a course, using a time that is free for the class.
  const organiser = await newStudent(browser, 'Ayesha Tariq');
  await organiser.goto('/classes');
  await organiser.getByRole('main').getByRole('link', { name: 'Study groups' }).click();
  await expect(organiser.getByRole('heading', { level: 1, name: 'Study groups' })).toBeVisible();
  await organiser.getByRole('button', { name: 'Start a group' }).first().click();
  const sheet = organiser.getByRole('dialog', { name: 'Start a study group' });
  await sheet.getByLabel(/^Course/).selectOption({ label: 'CS-341 · Human-Computer Interaction' });
  await sheet.getByLabel(/^Group name/).fill(name);
  await sheet.getByLabel(/^Place/).fill('Library, group room 3');
  await sheet
    .getByRole('button', { name: /^Use Every / })
    .first()
    .click();
  await expectNoViolations(organiser);
  await sheet.getByRole('button', { name: 'Start group' }).click();
  await expect(organiser.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(organiser.getByText('You organise this group')).toBeVisible();
  await expect(organiser.getByText('Fits your timetable')).toBeVisible();

  // A classmate looks for a CS-341 group and joins it.
  const student = await newStudent(browser, 'Bilal Khan');
  const started = Date.now();
  await student.goto('/groups');
  await student.getByLabel('Course').selectOption({ label: 'CS-341 · Human-Computer Interaction' });
  const card = student.getByRole('article', { name });
  await expect(card).toContainText('Fits your timetable');
  await card.getByRole('button', { name: 'Join' }).click();
  await expect(student.getByText(`You joined “${name}”.`)).toBeVisible();
  expect(Date.now() - started).toBeLessThan(15_000);
  await expect(
    student.getByRole('region', { name: /^Your groups/ }).getByRole('article', { name }),
  ).toBeVisible();
  await expectNoViolations(student);
  expect(await scrollsSideways(student)).toBe(false);

  // The group page lists both, and the next meeting goes into the planner.
  await student.getByRole('link', { name }).first().click();
  await expect(student.getByText('2 of 6 members · Anyone in the class can join.')).toBeVisible();
  await student.getByRole('button', { name: 'Add the next meeting to my planner' }).click();
  await expect(student.getByText(/^Added to your planner: /)).toBeVisible();
  await expectNoViolations(student);
});

test('a closed group asks the organiser, who accepts', async ({ browser }) => {
  const name = `SQL sprint ${Date.now()}`;
  const organiser = await newStudent(browser, 'Hira Malik');
  await organiser.goto('/groups');
  await organiser.getByRole('button', { name: 'Start a group' }).first().click();
  const sheet = organiser.getByRole('dialog', { name: 'Start a study group' });
  await sheet.getByLabel(/^Course/).selectOption({ index: 1 });
  await sheet.getByLabel(/^Group name/).fill(name);
  await sheet.getByRole('radio', { name: 'Online' }).click();
  await sheet.getByLabel(/^Meeting link/).fill('https://meet.example.com/sql');
  await sheet.getByRole('switch', { name: 'Anyone in the class can join' }).click();
  await sheet.getByRole('button', { name: 'Start group' }).click();
  await expect(organiser.getByRole('heading', { level: 1, name })).toBeVisible();
  const groupUrl = organiser.url();

  const student = await newStudent(browser, 'Usman Tariq');
  await student.goto(groupUrl);
  await student.getByRole('button', { name: 'Ask to join' }).click();
  const dialog = student.getByRole('dialog', { name: `Ask to join “${name}”` });
  await dialog.getByLabel(/^Message to the organiser/).fill('I have the practice sheet.');
  await dialog.getByRole('button', { name: 'Send request' }).click();
  await expect(student.getByRole('button', { name: 'Withdraw request' })).toBeVisible();

  await organiser.reload();
  await expect(organiser.getByText('I have the practice sheet.')).toBeVisible();
  await organiser.getByRole('button', { name: 'Accept Usman Tariq' }).click();
  await expect(organiser.getByText('Usman Tariq is now in the group.')).toBeVisible();
  await student.reload();
  await expect(student.getByText('You are a member')).toBeVisible();
  await expect(student.getByRole('link', { name: 'Open the meeting link' })).toBeVisible();
});
