import { describe, expect, it } from 'vitest';
import { groupFit, overlapMinutes, rankGroups, suggestMeetingTimes } from './study-groups.js';

const block = (dayOfWeek: number, start: string, end: string) => ({ dayOfWeek, start, end });
const LECTURE = { ...block(2, '16:30', '18:00'), label: 'CS-341 lecture' };
const LAB = { ...block(2, '17:00', '19:00'), label: 'CS-363 lab' };

describe('overlapMinutes', () => {
  it('counts shared minutes on the same day only', () => {
    expect(overlapMinutes(block(2, '16:00', '17:30'), LECTURE)).toBe(60);
    expect(overlapMinutes(block(2, '16:00', '16:30'), LECTURE)).toBe(0);
    expect(overlapMinutes(block(3, '16:00', '17:30'), LECTURE)).toBe(0);
  });
});

describe('groupFit', () => {
  it('scores the share of meeting time that is free, and names the clashes', () => {
    const fit = groupFit([block(2, '16:00', '17:30'), block(4, '10:00', '11:00')], [LECTURE]);
    expect(fit.score).toBeCloseTo(1.5 / 2.5);
    expect(fit.clashes).toEqual([LECTURE]);
    expect(fit.unscheduled).toBe(false);
  });

  it('never counts more than a meeting when commitments overlap each other', () => {
    expect(groupFit([block(2, '17:00', '18:00')], [LECTURE, LAB])).toEqual({
      score: 0,
      clashes: [LECTURE, LAB],
      unscheduled: false,
    });
  });

  it('is neutral about groups without meeting times, and perfect when all is free', () => {
    expect(groupFit([], [LECTURE])).toEqual({ score: 0.5, clashes: [], unscheduled: true });
    expect(groupFit([block(5, '15:00', '16:00')], [LECTURE]).score).toBe(1);
  });
});

describe('rankGroups', () => {
  const group = (name: string, memberCount: number, capacity: number, score: number) => ({
    name,
    memberCount,
    capacity,
    fit: { score, clashes: [], unscheduled: false },
  });

  it('puts groups with room first, then the best fit, then the most room', () => {
    const ranked = rankGroups([
      group('full but perfect', 4, 4, 1),
      group('half fit', 2, 6, 0.5),
      group('perfect, little room', 5, 6, 1),
      group('perfect, lots of room', 1, 6, 1),
    ]);
    expect(ranked.map((item) => item.name)).toEqual([
      'perfect, lots of room',
      'perfect, little room',
      'half fit',
      'full but perfect',
    ]);
  });
});

describe('suggestMeetingTimes', () => {
  const timetable = [
    block(1, '09:00', '17:00'),
    LECTURE,
    block(3, '08:00', '21:00'),
    block(4, '15:00', '21:00'),
  ];

  it('offers the first free time after classes on each day, one per day', () => {
    expect(suggestMeetingTimes(timetable, { durationMinutes: 90 })).toEqual([
      block(1, '17:00', '18:30'),
      // Right before the 16:30 lecture is free.
      block(2, '15:00', '16:30'),
      // Wednesday is busy all day; Thursday afternoon is busy, so the morning is offered.
      block(4, '08:00', '09:30'),
      block(5, '15:00', '16:30'),
    ]);
  });

  it('respects the days, hours, step and number asked for', () => {
    expect(
      suggestMeetingTimes(timetable, {
        durationMinutes: 60,
        days: [3, 0],
        earliest: '07:00',
        latest: '22:00',
        preferredFrom: '20:15',
        step: 15,
        max: 1,
      }),
    ).toEqual([block(3, '21:00', '22:00')]);
    expect(
      suggestMeetingTimes([block(6, '08:00', '21:00')], { durationMinutes: 60, days: [6] }),
    ).toEqual([]);
  });
});
