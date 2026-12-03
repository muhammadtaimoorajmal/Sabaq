import { dateTimeFormat } from './intl.js';
/**
 * The study planner: blocks of time a student reserves for their work. These functions place
 * slots on a day's grid, move and resize them in whole steps, and find what they clash with.
 * All of them work in the person's time zone, including days when clocks change.
 */
import { addDays, dayKeyOf, type Instant, zonedDateTime } from './time.js';

/** Slots move and resize in steps of this many minutes. */
export const SNAP_MINUTES = 15;
export const MIN_SLOT_MINUTES = 15;
export const MAX_SLOT_MINUTES = 12 * 60;
const MINUTE_MS = 60_000;
const DAY_MINUTES = 24 * 60;

export interface TimeRange {
  start: Instant;
  end: Instant;
}

const ms = (instant: Instant) => new Date(instant).getTime();
const pad = (value: number) => String(value).padStart(2, '0');

/** Whether two ranges share any time (touching ends do not count). */
export function overlaps(a: TimeRange, b: TimeRange): boolean {
  return ms(a.start) < ms(b.end) && ms(b.start) < ms(a.end);
}

/** Rounds minutes to the nearest step. */
export function snapMinutes(minutes: number, step = SNAP_MINUTES): number {
  return Math.round(minutes / step) * step;
}

/** Minutes since midnight of an instant on the wall clock in `timeZone`. */
export function minuteOfDay(instant: Instant, timeZone: string): number {
  const parts = dateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(new Date(instant));
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return value('hour') * 60 + value('minute');
}

/** The instant `minute` minutes into `day` on the wall clock; 1440 or more falls on later days. */
export function instantAt(day: string, minute: number, timeZone: string): Date {
  const days = Math.floor(minute / DAY_MINUTES);
  const rest = minute - days * DAY_MINUTES;
  return zonedDateTime(
    addDays(day, days),
    `${pad(Math.floor(rest / 60))}:${pad(rest % 60)}`,
    timeZone,
  );
}

/**
 * Where a range falls on one day's grid, in minutes from that day's midnight, clipped to the day.
 * `null` when the range does not touch the day. A day when clocks change is 23 or 25 hours long.
 */
export function placeOnDay(
  range: TimeRange,
  day: string,
  timeZone: string,
): { top: number; bottom: number; length: number } | null {
  const dayStart = zonedDateTime(day, '00:00', timeZone).getTime();
  const dayEnd = zonedDateTime(addDays(day, 1), '00:00', timeZone).getTime();
  const length = (dayEnd - dayStart) / MINUTE_MS;
  const top = Math.max(0, (ms(range.start) - dayStart) / MINUTE_MS);
  const bottom = Math.min(length, (ms(range.end) - dayStart) / MINUTE_MS);
  return bottom > top ? { top, bottom, length } : null;
}

/** The length of a range in minutes. */
export const durationMinutes = (range: TimeRange) => (ms(range.end) - ms(range.start)) / MINUTE_MS;

/**
 * Moves a slot by whole days and minutes on the wall clock, keeping its length. Moving "one day
 * later" keeps the same clock time even across a clock change.
 */
export function moveSlot(
  slot: TimeRange,
  by: { days?: number; minutes?: number },
  timeZone: string,
): { start: string; end: string } {
  const day = addDays(dayKeyOf(slot.start, timeZone), by.days ?? 0);
  const start = instantAt(day, minuteOfDay(slot.start, timeZone) + (by.minutes ?? 0), timeZone);
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + durationMinutes(slot) * MINUTE_MS).toISOString(),
  };
}

/** Places a slot at a day and minute, keeping its length. */
export function placeSlot(
  slot: TimeRange,
  day: string,
  minute: number,
  timeZone: string,
): { start: string; end: string } {
  const start = instantAt(day, minute, timeZone);
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + durationMinutes(slot) * MINUTE_MS).toISOString(),
  };
}

/** Lengthens (or with a negative number, shortens) a slot, within the allowed lengths. */
export function resizeSlot(slot: TimeRange, minutes: number): { start: string; end: string } {
  const length = Math.min(
    MAX_SLOT_MINUTES,
    Math.max(MIN_SLOT_MINUTES, durationMinutes(slot) + minutes),
  );
  const start = new Date(slot.start);
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + length * MINUTE_MS).toISOString(),
  };
}

/** The ranges a slot overlaps, such as class meetings or other slots. */
export function conflictsOf<T extends TimeRange>(slot: TimeRange, others: readonly T[]): T[] {
  return others.filter((other) => overlaps(slot, other));
}

/** Total planned minutes for each task, from slots linked to it. */
export function plannedMinutesByTask(
  slots: readonly (TimeRange & { taskId: string | null })[],
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const slot of slots) {
    if (slot.taskId === null) continue;
    totals.set(slot.taskId, (totals.get(slot.taskId) ?? 0) + durationMinutes(slot));
  }
  return totals;
}
