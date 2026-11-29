import { describe, expect, it } from 'vitest';
import { NOTIFICATION_TYPES } from '../schemas/notification.js';
import { DEFAULT_PREFERENCES } from '../schemas/user.js';
import { categoryOf, deliverAt, isFocusing, wantsNotification } from './notifications.js';

const KARACHI = 'Asia/Karachi';
const base = DEFAULT_PREFERENCES.notifications;
/** Thursday 26 November 2026, 10:20 in Karachi (UTC+5). */
const NOW = '2026-11-26T05:20:00.000Z';
const quiet = { enabled: true, start: '22:00', end: '07:00' };

describe('categories', () => {
  it('puts every notification type in a category the person can turn off', () => {
    expect(NOTIFICATION_TYPES.map((type) => [type, categoryOf(type)])).toEqual([
      ['announcement.created', 'announcements'],
      ['announcement.updated', 'announcements'],
      ['task.due_soon', 'deadlines'],
      ['task.changed', 'changes'],
      ['study_group.join_requested', 'groups'],
      ['study_group.join_approved', 'groups'],
      ['class.role_changed', 'classes'],
    ]);
    expect(wantsNotification('task.due_soon', base)).toBe(true);
    expect(wantsNotification('task.due_soon', { types: { ...base.types, deadlines: false } })).toBe(
      false,
    );
  });
});

describe('deliverAt', () => {
  it('delivers at once by default', () => {
    expect(deliverAt(NOW, base, KARACHI).toISOString()).toBe(NOW);
  });

  it('waits for focus mode to end, and ignores focus that has ended', () => {
    const focusUntil = '2026-11-26T07:00:00.000Z';
    expect(isFocusing({ focusUntil }, NOW)).toBe(true);
    expect(deliverAt(NOW, { ...base, focusUntil }, KARACHI).toISOString()).toBe(focusUntil);
    expect(isFocusing({ focusUntil: '2026-11-26T05:00:00.000Z' }, NOW)).toBe(false);
    expect(isFocusing({ focusUntil: null }, NOW)).toBe(false);
  });

  it('gathers notifications into hourly and evening digests', () => {
    expect(deliverAt(NOW, { ...base, digest: 'hourly' }, KARACHI).toISOString()).toBe(
      '2026-11-26T06:00:00.000Z',
    );
    // Exactly on the hour stays on the hour.
    expect(
      deliverAt('2026-11-26T06:00:00.000Z', { ...base, digest: 'hourly' }, KARACHI).toISOString(),
    ).toBe('2026-11-26T06:00:00.000Z');
    // 18:00 in Karachi is 13:00 UTC; after it, tomorrow's.
    expect(deliverAt(NOW, { ...base, digest: 'daily' }, KARACHI).toISOString()).toBe(
      '2026-11-26T13:00:00.000Z',
    );
    expect(
      deliverAt('2026-11-26T14:00:00.000Z', { ...base, digest: 'daily' }, KARACHI).toISOString(),
    ).toBe('2026-11-27T13:00:00.000Z');
  });

  it('never delivers during quiet hours, even after focus or a digest', () => {
    // 23:30 in Karachi: held until 07:00.
    expect(
      deliverAt('2026-11-26T18:30:00.000Z', { ...base, quietHours: quiet }, KARACHI).toISOString(),
    ).toBe('2026-11-27T02:00:00.000Z');
    // A daily digest at 18:00 falls inside quiet hours that start at 17:00.
    expect(
      deliverAt(
        NOW,
        { ...base, digest: 'daily', quietHours: { enabled: true, start: '17:00', end: '08:00' } },
        KARACHI,
      ).toISOString(),
    ).toBe('2026-11-27T03:00:00.000Z');
    // Focus ending at 23:00 lands in quiet hours, so it waits for the morning.
    expect(
      deliverAt(
        NOW,
        { ...base, quietHours: quiet, focusUntil: '2026-11-26T18:00:00.000Z' },
        KARACHI,
      ).toISOString(),
    ).toBe('2026-11-27T02:00:00.000Z');
  });
});
