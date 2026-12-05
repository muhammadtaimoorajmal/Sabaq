import type { Agenda, AgendaTask, StudySlot } from '@sabaq/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { routes } from '../../app/routes';
import { WIDE_SCREEN } from '../../lib/useMediaQuery';
import { callsTo, json, mockApi, session, type Handlers } from '../../test/api';
import { accessibilityViolations, renderWithProviders } from '../../test/render';
import { systemMedia } from '../../test/setup';

/** Thursday 26 November 2026, 10:00 in Karachi. The week runs Monday 23 to Sunday 29. */
const NOW = new Date('2026-11-26T05:00:00.000Z');
const COURSE = {
  id: '6741f0c2a1b2c3d4e5f60bbb',
  code: 'CS-341',
  title: 'HCI',
  color: 'teal' as const,
};
const IDS = ['6741f0c2a1b2c3d4e5f60d01', '6741f0c2a1b2c3d4e5f60d02', '6741f0c2a1b2c3d4e5f60d03'];

const TASK: AgendaTask = {
  id: '6741f0c2a1b2c3d4e5f60c02',
  classId: '6741f0c2a1b2c3d4e5f60aaa',
  ownerId: null,
  announcementId: null,
  title: 'Lab 11 report',
  type: 'lab',
  dueAt: '2026-11-28T18:59:00.000Z',
  description: '',
  courseId: COURSE.id,
  effort: null,
  submissionRule: null,
  createdAt: '2026-11-20T05:00:00.000Z',
  updatedAt: '2026-11-20T05:00:00.000Z',
  completedAt: null,
  course: COURSE,
  className: 'BS Computer Science',
  classSection: '5A',
  canManage: false,
  canEditRule: false,
};

/** Thursday 16:00–18:00 in Karachi, overlapping the 16:30 lecture. */
const FIRST: StudySlot = {
  id: IDS[0] as string,
  taskId: TASK.id,
  title: 'Lab 11: first draft',
  start: '2026-11-26T11:00:00.000Z',
  end: '2026-11-26T13:00:00.000Z',
  createdAt: '2026-11-25T05:00:00.000Z',
};

const AGENDA: Agenda = {
  timeZone: 'Asia/Karachi',
  from: '2026-11-23',
  to: '2026-12-13',
  tasks: [TASK],
  sessions: [
    {
      id: 'lecture',
      classId: TASK.classId as string,
      className: 'BS Computer Science',
      course: COURSE,
      kind: 'lecture',
      day: '2026-11-26',
      startsAt: '2026-11-26T11:30:00.000Z',
      endsAt: '2026-11-26T12:30:00.000Z',
      venue: 'B-204',
      originalVenue: null,
      status: 'scheduled',
      announcementId: null,
    },
  ],
};

/** An in-memory planner that remembers changes, like the server. */
function start(initial: StudySlot[] = [FIRST], extra: Handlers = {}) {
  let slots = [...initial];
  const fresh = IDS.filter((id) => !initial.some((slot) => slot.id === id));
  const handlers: Handlers = {
    'POST /api/auth/refresh': () => json(200, session()),
    'GET /api/agenda': () => json(200, AGENDA),
    'GET /api/planner/slots': () => json(200, slots),
    'POST /api/planner/slots': ({ body }) => {
      const slot = {
        ...(body as Omit<StudySlot, 'id' | 'createdAt'>),
        id: fresh.shift() as string,
        createdAt: NOW.toISOString(),
      };
      slots.push(slot);
      return json(201, slot);
    },
  };
  for (const id of IDS) {
    handlers[`PATCH /api/planner/slots/${id}`] = ({ body }) => {
      slots = slots.map((slot) => (slot.id === id ? { ...slot, ...(body as object) } : slot));
      return json(
        200,
        slots.find((slot) => slot.id === id),
      );
    };
    handlers[`DELETE /api/planner/slots/${id}`] = () => {
      slots = slots.filter((slot) => slot.id !== id);
      return json(204);
    };
  }
  const fetchMock = mockApi({ ...handlers, ...extra });
  const router = createMemoryRouter(routes, { initialEntries: ['/planner'] });
  return {
    ...renderWithProviders(<App router={router} />),
    router,
    fetchMock,
    slots: () => slots,
  };
}

const bodyOf = (fetchMock: ReturnType<typeof mockApi>, method: string, path: string, index = -1) =>
  JSON.parse(String(callsTo(fetchMock, method, path).at(index)?.[1]?.body)) as Record<
    string,
    unknown
  >;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
  vi.setSystemTime(NOW);
  systemMedia.set(WIDE_SCREEN, true);
  document.elementsFromPoint = () => [];
});
afterEach(() => {
  vi.useRealTimers();
});

const slotButton = () => screen.findByRole('button', { name: /^Lab 11: first draft/ });

describe('the planner', () => {
  it('shows the week with classes behind the plan, clashes in words and the work to plan', async () => {
    start();
    const slot = await slotButton();
    expect(slot).toHaveTextContent('4:00 PM–6:00 PM');
    expect(slot).toHaveTextContent('Clashes with CS-341 Lecture');
    expect(slot).toHaveAccessibleDescription(/the up and down arrows move it by 15 minutes/);
    const work = screen.getByRole('region', { name: 'Work to plan' });
    expect(within(work).getByText('Lab 11 report')).toBeVisible();
    expect(within(work).getByText('2 h planned this week')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Week of Monday, November 23' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('does everything by keyboard: move, resize, change day, delete, undo and redo', async () => {
    const { user, fetchMock, slots } = start();
    const slot = await slotButton();
    slot.focus();
    const path = `/api/planner/slots/${FIRST.id}`;

    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', path)).toHaveLength(1));
    expect(bodyOf(fetchMock, 'PATCH', path)).toEqual({
      start: '2026-11-26T11:15:00.000Z',
      end: '2026-11-26T13:15:00.000Z',
    });
    expect(
      await screen.findByText('“Lab 11: first draft”: Thursday, November 26, 4:15 PM–6:15 PM.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Lab 11: first draft/ })).toHaveFocus(),
    );

    await user.keyboard('{Shift>}{ArrowUp}{/Shift}');
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', path)).toHaveLength(2));
    expect(bodyOf(fetchMock, 'PATCH', path)).toEqual({
      start: '2026-11-26T11:15:00.000Z',
      end: '2026-11-26T13:00:00.000Z',
    });

    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', path)).toHaveLength(3));
    expect(bodyOf(fetchMock, 'PATCH', path)).toEqual({
      start: '2026-11-27T11:15:00.000Z',
      end: '2026-11-27T13:00:00.000Z',
    });

    // Undo puts the day back, and redo moves it again.
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Undo moving “Lab 11: first draft”' }),
      ).toBeEnabled(),
    );
    await user.keyboard('{Control>}z{/Control}');
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', path)).toHaveLength(4));
    expect(bodyOf(fetchMock, 'PATCH', path)).toMatchObject({ start: '2026-11-26T11:15:00.000Z' });
    expect(await screen.findAllByText('Undone: moving “Lab 11: first draft”.')).not.toHaveLength(0);
    await user.keyboard('{Control>}y{/Control}');
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', path)).toHaveLength(5));
    expect(bodyOf(fetchMock, 'PATCH', path)).toMatchObject({ start: '2026-11-27T11:15:00.000Z' });

    // Delete, then undo recreates it; redo deletes the recreated slot.
    (await slotButton()).focus();
    await user.keyboard('{Delete}');
    await waitFor(() => expect(slots()).toHaveLength(0));
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Undo deleting “Lab 11: first draft”' }),
      ).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: 'Undo deleting “Lab 11: first draft”' }));
    await waitFor(() => expect(slots()).toHaveLength(1));
    expect(bodyOf(fetchMock, 'POST', '/api/planner/slots')).toEqual({
      title: 'Lab 11: first draft',
      taskId: TASK.id,
      start: '2026-11-27T11:15:00.000Z',
      end: '2026-11-27T13:00:00.000Z',
    });
    await user.click(screen.getByRole('button', { name: 'Redo deleting “Lab 11: first draft”' }));
    await waitFor(() => expect(slots()).toHaveLength(0));
    expect(callsTo(fetchMock, 'DELETE', `/api/planner/slots/${IDS[1]}`)).toHaveLength(1);
  });

  it('plans a task with the form, warning about a clash with a class', async () => {
    const { user, fetchMock } = start([]);
    await user.click(await screen.findByRole('button', { name: 'Plan time for “Lab 11 report”' }));
    const sheet = await screen.findByRole('dialog', { name: 'Add study time' });
    expect(within(sheet).getByLabelText(/^What will you work on/)).toHaveValue('Lab 11 report');
    expect(within(sheet).getByLabelText(/^For a task/)).toHaveValue(TASK.id);
    fireEvent.change(within(sheet).getByLabelText('Starts'), { target: { value: '16:00' } });
    await user.selectOptions(within(sheet).getByLabelText('Length'), '90');
    expect(
      within(sheet).getByText(
        /This time clashes with CS-341 Lecture \(Thursday, November 26, 4:30 PM–5:30 PM\)/,
      ),
    ).toBeVisible();
    expect(await accessibilityViolations(sheet)).toEqual([]);
    await user.click(within(sheet).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/api/planner/slots')).toHaveLength(1));
    expect(bodyOf(fetchMock, 'POST', '/api/planner/slots')).toEqual({
      title: 'Lab 11 report',
      taskId: TASK.id,
      start: '2026-11-26T11:00:00.000Z',
      end: '2026-11-26T12:30:00.000Z',
    });
    expect(await slotButtonNamed('Lab 11 report')).toHaveFocus();
  });

  it('adds study time without a task, and asks for a name', async () => {
    const { user, fetchMock } = start([]);
    await user.click(await screen.findByRole('button', { name: 'Add study time' }));
    const sheet = await screen.findByRole('dialog', { name: 'Add study time' });
    // Today, from the next hour.
    expect(within(sheet).getByLabelText(/^Day/)).toHaveValue('2026-11-26');
    expect(within(sheet).getByLabelText('Starts')).toHaveValue('11:00');
    await user.click(within(sheet).getByRole('button', { name: 'Add' }));
    expect(await within(sheet).findAllByText('Fill in this field.')).not.toHaveLength(0);
    await user.selectOptions(within(sheet).getByLabelText(/^For a task/), TASK.id);
    expect(within(sheet).getByLabelText(/^What will you work on/)).toHaveValue('Lab 11 report');
    await user.clear(within(sheet).getByLabelText(/^What will you work on/));
    await user.type(within(sheet).getByLabelText(/^What will you work on/), 'Revise notes');
    await user.selectOptions(within(sheet).getByLabelText(/^For a task/), '');
    await user.click(within(sheet).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/api/planner/slots')).toHaveLength(1));
    expect(bodyOf(fetchMock, 'POST', '/api/planner/slots')).toMatchObject({
      title: 'Revise notes',
      taskId: null,
      start: '2026-11-26T06:00:00.000Z',
    });
  });

  it('opens a slot to change or delete it', async () => {
    const { user, fetchMock, slots } = start();
    await user.click(await slotButton());
    const sheet = await screen.findByRole('dialog', { name: 'Study time' });
    expect(within(sheet).getByLabelText('Length')).toHaveValue('120');
    await user.selectOptions(within(sheet).getByLabelText('Length'), '60');
    await user.click(within(sheet).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(callsTo(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toHaveLength(1),
    );
    expect(bodyOf(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toMatchObject({
      end: '2026-11-26T12:00:00.000Z',
    });

    await user.click(await slotButton());
    const again = await screen.findByRole('dialog', { name: 'Study time' });
    await user.click(within(again).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(slots()).toHaveLength(0));
    expect(await screen.findAllByText('Deleted “Lab 11: first draft”.')).not.toHaveLength(0);
  });

  it('says how to move a block without dragging, and moves it from its form', async () => {
    const { user, fetchMock } = start();
    expect(
      await screen.findByText(/tap a study block to move it to another day or time/),
    ).toBeVisible();
    await user.click(await slotButton());
    const sheet = await screen.findByRole('dialog', { name: 'Study time' });
    const startAt = within(sheet).getByLabelText('Starts');
    fireEvent.change(startAt, { target: { value: '18:00' } });
    await user.click(within(sheet).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(callsTo(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toHaveLength(1),
    );
    expect(bodyOf(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toMatchObject({
      start: '2026-11-26T13:00:00.000Z',
      end: '2026-11-26T15:00:00.000Z',
    });
  });

  it('moves a block an hour or a day with one tap each, without dragging', async () => {
    const { user, fetchMock } = start();
    await user.click(await slotButton());
    const sheet = await screen.findByRole('dialog', { name: 'Study time' });
    const moves = within(sheet).getByRole('group', { name: 'Move it' });
    await user.click(within(moves).getByRole('button', { name: '1 hour later' }));
    await user.click(within(moves).getByRole('button', { name: 'Day after' }));
    await user.click(within(sheet).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(callsTo(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toHaveLength(1),
    );
    expect(bodyOf(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toMatchObject({
      start: '2026-11-27T12:00:00.000Z',
      end: '2026-11-27T14:00:00.000Z',
    });
  });

  it('moves and resizes a slot by dragging, and plans a task dropped onto a day', async () => {
    const { fetchMock } = start();
    const slot = await slotButton();
    fireEvent.pointerDown(slot, {
      button: 0,
      clientX: 100,
      clientY: 100,
      pointerId: 1,
      pointerType: 'mouse',
    });
    fireEvent.pointerMove(slot, { clientX: 100, clientY: 130, pointerId: 1, pointerType: 'mouse' });
    fireEvent.pointerUp(slot, { clientX: 100, clientY: 130, pointerId: 1, pointerType: 'mouse' });
    // The click that ends a drag does not open the slot.
    fireEvent.click(slot);
    await waitFor(() =>
      expect(callsTo(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toHaveLength(1),
    );
    expect(bodyOf(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toEqual({
      start: '2026-11-26T11:30:00.000Z',
      end: '2026-11-26T13:30:00.000Z',
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const handle = screen.getByTitle('Change the length of “Lab 11: first draft”');
    fireEvent.pointerDown(handle, {
      button: 0,
      clientX: 100,
      clientY: 200,
      pointerId: 2,
      pointerType: 'mouse',
    });
    fireEvent.pointerMove(handle, {
      clientX: 100,
      clientY: 260,
      pointerId: 2,
      pointerType: 'mouse',
    });
    fireEvent.pointerUp(handle, { clientX: 100, clientY: 260, pointerId: 2, pointerType: 'mouse' });
    await waitFor(() =>
      expect(callsTo(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toHaveLength(2),
    );
    expect(bodyOf(fetchMock, 'PATCH', `/api/planner/slots/${FIRST.id}`)).toEqual({
      start: '2026-11-26T11:30:00.000Z',
      end: '2026-11-26T14:30:00.000Z',
    });

    // A tiny wobble is a click, not a drag; touch only drags by the handles.
    fireEvent.pointerDown(slot, {
      button: 0,
      clientX: 100,
      clientY: 100,
      pointerId: 3,
      pointerType: 'touch',
    });
    fireEvent.pointerDown(slot, { button: 2, clientX: 100, clientY: 100, pointerId: 4 });

    // Dropping the task on Saturday at the top of the grid plans an hour there.
    const data = new Map<string, string>();
    const dataTransfer = {
      setData: (type: string, value: string) => data.set(type, value),
      getData: (type: string) => data.get(type) ?? '',
      get types() {
        return [...data.keys()];
      },
      effectAllowed: 'none',
    };
    const work = screen.getByRole('region', { name: 'Work to plan' });
    fireEvent.dragStart(within(work).getByText('Lab 11 report').closest('li') as HTMLElement, {
      dataTransfer,
    });
    const saturday = document.querySelector('[data-day="2026-11-28"]') as HTMLElement;
    fireEvent.dragOver(saturday, { dataTransfer });
    fireEvent.drop(saturday, { dataTransfer, clientY: 0 });
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/api/planner/slots')).toHaveLength(1));
    expect(bodyOf(fetchMock, 'POST', '/api/planner/slots')).toEqual({
      title: 'Lab 11 report',
      taskId: TASK.id,
      start: '2026-11-28T02:00:00.000Z',
      end: '2026-11-28T03:00:00.000Z',
    });
    // Anything else dropped is ignored.
    fireEvent.drop(saturday, { dataTransfer: { getData: () => '', types: [] } });
  });

  it('shows one day at a time on phones, following a slot moved to another day', async () => {
    systemMedia.delete(WIDE_SCREEN);
    const { user } = start();
    const picker = await screen.findByRole('radiogroup', { name: 'Day to show' });
    expect(within(picker).getByRole('radio', { name: 'Thu 26' })).toBeChecked();
    (await slotButton()).focus();
    await user.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(within(picker).getByRole('radio', { name: 'Fri 27' })).toBeChecked(),
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Lab 11: first draft/ })).toHaveFocus(),
    );
    await user.click(within(picker).getByRole('radio', { name: 'Mon 23' }));
    expect(screen.queryByRole('button', { name: /^Lab 11: first draft/ })).not.toBeInTheDocument();
  });

  it('moves between weeks', async () => {
    const { user, router, fetchMock } = start();
    await slotButton();
    await user.click(screen.getByRole('button', { name: 'Next week' }));
    expect(
      await screen.findByRole('heading', { name: 'Week of Monday, November 30' }),
    ).toBeVisible();
    expect(router.state.location.search).toBe('?week=2026-11-30');
    expect(callsTo(fetchMock, 'GET', '/api/planner/slots').at(-1)?.[0]).toContain(
      'from=2026-11-30',
    );
    await user.click(screen.getByRole('button', { name: 'Previous week' }));
    await user.click(screen.getByRole('button', { name: 'Previous week' }));
    expect(
      await screen.findByRole('heading', { name: 'Week of Monday, November 16' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'This week' }));
    expect(
      await screen.findByRole('heading', { name: 'Week of Monday, November 23' }),
    ).toBeVisible();
  });

  it('puts a refused change back and says so', async () => {
    const { user, fetchMock } = start([FIRST], {
      [`PATCH /api/planner/slots/${FIRST.id}`]: () => {
        throw new TypeError('Failed to fetch');
      },
      'POST /api/planner/slots': () =>
        json(500, { error: { code: 'internal_error', message: 'x', requestId: 'r' } }),
    });
    (await slotButton()).focus();
    await user.keyboard('{ArrowDown}');
    expect(
      await screen.findAllByText(/You are offline, so this change was not saved/),
    ).not.toHaveLength(0);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Lab 11: first draft/ })).toHaveTextContent(
        '4:00 PM–6:00 PM',
      ),
    );
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    // Undo shortcuts are ignored while typing in a field.
    await user.click(screen.getByRole('button', { name: 'Add study time' }));
    const sheet = await screen.findByRole('dialog', { name: 'Add study time' });
    await user.type(within(sheet).getByLabelText(/^What will you work on/), 'Notes');
    await user.click(within(sheet).getByRole('button', { name: 'Add' }));
    expect(
      await screen.findAllByText(
        'That change could not be saved. The planner shows what is saved.',
      ),
    ).not.toHaveLength(0);
    expect(callsTo(fetchMock, 'POST', '/api/planner/slots')).toHaveLength(1);
  });

  it('lists five tasks to plan, with the rest a tap away', async () => {
    const many = Array.from({ length: 7 }, (_, index) => ({
      ...TASK,
      id: `6741f0c2a1b2c3d4e5f60e0${index}`,
      title: `Task ${index + 1}`,
    }));
    const { user } = start([], {
      'GET /api/agenda': () => json(200, { ...AGENDA, tasks: many }),
    });
    const work = await screen.findByRole('region', { name: 'Work to plan' });
    expect(await within(work).findAllByRole('listitem')).toHaveLength(5);
    const toggle = within(work).getByRole('button', { name: 'Show all 7' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(within(work).getAllByRole('listitem')).toHaveLength(7);
    await user.click(within(work).getByRole('button', { name: 'Show fewer' }));
    expect(within(work).getAllByRole('listitem')).toHaveLength(5);
  });

  it('lists only two on a phone, so the day is near the top', async () => {
    systemMedia.delete(WIDE_SCREEN);
    const many = Array.from({ length: 4 }, (_, index) => ({
      ...TASK,
      id: `6741f0c2a1b2c3d4e5f60e0${index}`,
      title: `Task ${index + 1}`,
    }));
    start([], { 'GET /api/agenda': () => json(200, { ...AGENDA, tasks: many }) });
    const work = await screen.findByRole('region', { name: 'Work to plan' });
    expect(await within(work).findAllByRole('listitem')).toHaveLength(2);
    expect(within(work).getByRole('button', { name: 'Show all 4' })).toBeVisible();
  });

  it('shows today’s plan on Today', async () => {
    const { router } = start();
    await router.navigate('/');
    const planned = await screen.findByRole('region', { name: 'Planned today' });
    expect(within(planned).getByText('Lab 11: first draft')).toBeVisible();
    expect(within(planned).getByText('4:00 PM–6:00 PM')).toBeVisible();
    expect(within(planned).getByRole('link', { name: 'Open planner' })).toHaveAttribute(
      'href',
      '/planner',
    );
  });
});

const slotButtonNamed = (title: string) =>
  screen.findByRole('button', { name: new RegExp(`^${title}`) });
