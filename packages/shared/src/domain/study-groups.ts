/**
 * Study groups: how well a group's weekly meetings fit someone's timetable, and which weekly
 * times are free for a new group. Times are wall-clock times in the class's time zone, the same
 * way course timetables are stored.
 */

/** A recurring weekly block, such as a lecture or a group meeting. */
export interface WeeklyBlock {
  /** 0 is Sunday … 6 is Saturday. */
  dayOfWeek: number;
  /** `HH:mm`. */
  start: string;
  end: string;
}

const minutesOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};
const pad = (value: number) => String(value).padStart(2, '0');
const timeOf = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** How many minutes two weekly blocks share (0 on different days). */
export function overlapMinutes(a: WeeklyBlock, b: WeeklyBlock): number {
  if (a.dayOfWeek !== b.dayOfWeek) return 0;
  return Math.max(
    0,
    Math.min(minutesOf(a.end), minutesOf(b.end)) - Math.max(minutesOf(a.start), minutesOf(b.start)),
  );
}

export interface GroupFit<Busy extends WeeklyBlock = WeeklyBlock> {
  /** Share of the group's meeting time that is free for this person, from 0 to 1. */
  score: number;
  /** The person's commitments that a meeting overlaps. */
  clashes: Busy[];
  /** The group has not set meeting times yet. */
  unscheduled: boolean;
}

/** How well a group's meetings fit around someone's commitments. */
export function groupFit<Busy extends WeeklyBlock>(
  meetings: readonly WeeklyBlock[],
  busy: readonly Busy[],
): GroupFit<Busy> {
  if (meetings.length === 0) return { score: 0.5, clashes: [], unscheduled: true };
  let total = 0;
  let blocked = 0;
  const clashes = new Set<Busy>();
  for (const meeting of meetings) {
    const length = minutesOf(meeting.end) - minutesOf(meeting.start);
    total += length;
    // Overlapping commitments may overlap each other; never count more than the meeting itself.
    let taken = 0;
    for (const item of busy) {
      const shared = overlapMinutes(meeting, item);
      if (shared > 0) {
        clashes.add(item);
        taken += shared;
      }
    }
    blocked += Math.min(length, taken);
  }
  return { score: (total - blocked) / total, clashes: [...clashes], unscheduled: false };
}

export interface RankableGroup {
  memberCount: number;
  capacity: number;
  fit: GroupFit;
}

/**
 * Orders groups for someone looking for one: groups with room first, then those that fit their
 * timetable best, then those with the most room.
 */
export function rankGroups<T extends RankableGroup>(groups: readonly T[]): T[] {
  const room = (group: T) => group.capacity - group.memberCount;
  return [...groups].sort(
    (a, b) =>
      Number(room(b) > 0) - Number(room(a) > 0) || b.fit.score - a.fit.score || room(b) - room(a),
  );
}

export interface MeetingTimeOptions {
  durationMinutes: number;
  /** Days to consider, in order of preference. Default Monday to Saturday, then Sunday. */
  days?: readonly number[];
  /** Earliest start and latest end, `HH:mm`. Default 08:00 to 21:00. */
  earliest?: string;
  latest?: string;
  /** Preferred earliest start, such as after classes. Default 15:00. */
  preferredFrom?: string;
  /** Step between candidate starts, in minutes. Default 30. */
  step?: number;
  /** At most this many suggestions. Default 4. */
  max?: number;
}

/**
 * Weekly times that are free of every busy block: on each day, the first free window from the
 * preferred time (after classes), or else the first free window of the day. One per day.
 */
export function suggestMeetingTimes(
  busy: readonly WeeklyBlock[],
  options: MeetingTimeOptions,
): WeeklyBlock[] {
  const {
    durationMinutes,
    days = [1, 2, 3, 4, 5, 6, 0],
    earliest = '08:00',
    latest = '21:00',
    preferredFrom = '15:00',
    step = 30,
    max = 4,
  } = options;
  const first = minutesOf(earliest);
  const last = minutesOf(latest) - durationMinutes;
  const free = (dayOfWeek: number, start: number) => {
    const block = { dayOfWeek, start: timeOf(start), end: timeOf(start + durationMinutes) };
    return busy.every((item) => overlapMinutes(block, item) === 0) ? block : null;
  };
  const firstFree = (dayOfWeek: number, from: number) => {
    for (let start = Math.ceil(from / step) * step; start <= last; start += step) {
      const block = free(dayOfWeek, start);
      if (block) return block;
    }
    return null;
  };

  const suggestions: WeeklyBlock[] = [];
  for (const dayOfWeek of days) {
    const block =
      firstFree(dayOfWeek, Math.max(first, minutesOf(preferredFrom))) ??
      firstFree(dayOfWeek, first);
    if (block) suggestions.push(block);
    if (suggestions.length === max) break;
  }
  return suggestions;
}
