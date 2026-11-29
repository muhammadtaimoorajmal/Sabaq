import { describe, expect, it } from 'vitest';
import {
  conflictsOf,
  durationMinutes,
  instantAt,
  minuteOfDay,
  moveSlot,
  overlaps,
  placeOnDay,
  placeSlot,
  plannedMinutesByTask,
  resizeSlot,
  snapMinutes,
} from './planner.js';

const KARACHI = 'Asia/Karachi';
/** Thursday 26 November 2026, 16:00–18:00 in Karachi (UTC+5). */
const SLOT = { start: '2026-11-26T11:00:00.000Z', end: '2026-11-26T13:00:00.000Z' };

describe('placing slots', () => {
  it('finds the minute of the day and the instant of a minute, in the time zone', () => {
    expect(minuteOfDay(SLOT.start, KARACHI)).toBe(16 * 60);
    expect(instantAt('2026-11-26', 16 * 60, KARACHI).toISOString()).toBe(SLOT.start);
    // Past midnight rolls into the next day.
    expect(instantAt('2026-11-26', 24 * 60 + 30, KARACHI).toISOString()).toBe(
      '2026-11-26T19:30:00.000Z',
    );
  });

  it('places a range on a day, clipped to the day', () => {
    expect(placeOnDay(SLOT, '2026-11-26', KARACHI)).toEqual({
      top: 960,
      bottom: 1080,
      length: 1440,
    });
    const lateNight = { start: '2026-11-26T18:00:00.000Z', end: '2026-11-26T21:00:00.000Z' };
    expect(placeOnDay(lateNight, '2026-11-26', KARACHI)).toEqual({
      top: 1380,
      bottom: 1440,
      length: 1440,
    });
    expect(placeOnDay(lateNight, '2026-11-27', KARACHI)).toEqual({
      top: 0,
      bottom: 120,
      length: 1440,
    });
    expect(placeOnDay(SLOT, '2026-11-27', KARACHI)).toBeNull();
  });

  it('knows that a day when clocks spring forward is 23 hours long', () => {
    const range = { start: '2027-03-14T15:00:00.000Z', end: '2027-03-14T16:00:00.000Z' };
    expect(placeOnDay(range, '2027-03-14', 'America/New_York')?.length).toBe(23 * 60);
  });
});

describe('moving and resizing', () => {
  it('snaps minutes to quarter hours', () => {
    expect(snapMinutes(52)).toBe(45);
    expect(snapMinutes(53)).toBe(60);
    expect(snapMinutes(-8)).toBe(-15);
    expect(snapMinutes(20, 30)).toBe(30);
  });

  it('moves by days and minutes, keeping the length', () => {
    expect(moveSlot(SLOT, { days: 1, minutes: -30 }, KARACHI)).toEqual({
      start: '2026-11-27T10:30:00.000Z',
      end: '2026-11-27T12:30:00.000Z',
    });
    expect(moveSlot(SLOT, {}, KARACHI)).toEqual(SLOT);
  });

  it('keeps the clock time when moving across a clock change', () => {
    // 09:00 on Saturday 13 March 2027 in New York (UTC−5); the next day is UTC−4.
    const before = { start: '2027-03-13T14:00:00.000Z', end: '2027-03-13T15:00:00.000Z' };
    expect(moveSlot(before, { days: 1 }, 'America/New_York')).toEqual({
      start: '2027-03-14T13:00:00.000Z',
      end: '2027-03-14T14:00:00.000Z',
    });
  });

  it('places a slot at a day and minute', () => {
    expect(placeSlot(SLOT, '2026-11-30', 9 * 60, KARACHI)).toEqual({
      start: '2026-11-30T04:00:00.000Z',
      end: '2026-11-30T06:00:00.000Z',
    });
  });

  it('resizes within a quarter hour and twelve hours', () => {
    expect(resizeSlot(SLOT, 15).end).toBe('2026-11-26T13:15:00.000Z');
    expect(resizeSlot(SLOT, -600).end).toBe('2026-11-26T11:15:00.000Z');
    expect(resizeSlot(SLOT, 1000).end).toBe('2026-11-26T23:00:00.000Z');
    expect(durationMinutes(SLOT)).toBe(120);
  });
});

describe('conflicts and totals', () => {
  it('finds overlaps, but not ranges that only touch', () => {
    const lecture = { start: '2026-11-26T12:30:00.000Z', end: '2026-11-26T14:00:00.000Z' };
    const after = { start: '2026-11-26T13:00:00.000Z', end: '2026-11-26T14:00:00.000Z' };
    expect(overlaps(SLOT, lecture)).toBe(true);
    expect(overlaps(SLOT, after)).toBe(false);
    expect(conflictsOf(SLOT, [lecture, after])).toEqual([lecture]);
  });

  it('adds up planned time per task', () => {
    const totals = plannedMinutesByTask([
      { ...SLOT, taskId: 'a' },
      { ...resizeSlot(SLOT, -60), taskId: 'a' },
      { ...SLOT, taskId: null },
      { ...SLOT, taskId: 'b' },
    ]);
    expect([...totals]).toEqual([
      ['a', 180],
      ['b', 120],
    ]);
  });
});
