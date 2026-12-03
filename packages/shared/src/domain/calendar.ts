/**
 * Calendar export in the iCalendar format (RFC 5545), which Google Calendar, Outlook and Apple
 * Calendar read: deadlines and class meetings become events, so they show up where people
 * already look. Times are written in UTC, so no time-zone definitions are needed.
 */
import type { Instant } from './time.js';

export interface CalendarEvent {
  /** Stable across exports, so a subscribed calendar updates events instead of duplicating them. */
  uid: string;
  title: string;
  start: Instant;
  /** Defaults to the start: a deadline is a moment. */
  end?: Instant;
  description?: string;
  location?: string | null;
  /** A link back to the item in Sabaq. */
  url?: string;
  /** Marks a class meeting that will not take place. */
  cancelled?: boolean;
  /** Minutes before the start to remind, for example 1440 for a day before. */
  alarmMinutes?: number;
}

const CRLF = '\r\n';

/** Octets a character takes in UTF-8. */
function utf8Length(character: string): number {
  const code = character.codePointAt(0) as number;
  return code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
}

/** Compact UTC form, such as 20261126T185900Z. */
function stamp(instant: Instant): string {
  return new Date(instant)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

/** Escapes text as the format requires: backslashes, semicolons, commas and line breaks. */
export function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Folds a content line so no line exceeds 75 octets, as the format requires; continuation lines
 * start with a space. Never splits a multi-byte character.
 */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let current = '';
  let size = 0;
  for (const character of line) {
    const bytes = utf8Length(character);
    const limit = parts.length === 0 ? 75 : 74;
    if (size + bytes > limit) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += character;
    size += bytes;
  }
  parts.push(current);
  return parts.join(`${CRLF} `);
}

/** A whole calendar, ready to serve as `text/calendar`. */
export function buildCalendar(
  events: readonly CalendarEvent[],
  { name, now }: { name: string; now: Instant },
): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sabaq//Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(name)}`,
  ];
  for (const event of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(event.start)}`,
      `DTEND:${stamp(event.end ?? event.start)}`,
      `SUMMARY:${escapeText(event.title)}`,
    );
    if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`);
    if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);
    if (event.url) lines.push(`URL:${event.url}`);
    if (event.cancelled) lines.push('STATUS:CANCELLED');
    if (event.alarmMinutes !== undefined && !event.cancelled) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeText(event.title)}`,
        `TRIGGER:-PT${event.alarmMinutes}M`,
        'END:VALARM',
      );
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join(CRLF) + CRLF;
}
