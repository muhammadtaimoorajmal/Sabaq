import { describe, expect, it } from 'vitest';
import { utf8 } from '../test/file-samples.js';
import { buildCalendar, escapeText, foldLine } from './calendar.js';

const NOW = '2026-11-26T05:00:00.000Z';

describe('buildCalendar', () => {
  it('writes deadlines and class meetings as events, in UTC, with CRLF line endings', () => {
    const text = buildCalendar(
      [
        {
          uid: 'task-1@sabaq',
          title: 'CS-341 · Lab 11 report',
          start: '2026-11-28T18:59:00.000Z',
          description: 'Submit one PDF; name it Lab11, please.\nThanks',
          url: 'https://sabaq.example.com/tasks/1',
          alarmMinutes: 1440,
        },
        {
          uid: 'session-1@sabaq',
          title: 'CS-341 Lecture',
          start: '2026-11-30T04:00:00.000Z',
          end: '2026-11-30T05:30:00.000Z',
          location: 'B-204',
          cancelled: true,
          alarmMinutes: 15,
        },
      ],
      { name: 'Sabaq: Zara', now: NOW },
    );
    expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(text.split('\r\n').slice(0, 6)).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Sabaq//Calendar//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Sabaq: Zara',
    ]);
    expect(text).toContain(
      [
        'BEGIN:VEVENT',
        'UID:task-1@sabaq',
        'DTSTAMP:20261126T050000Z',
        'DTSTART:20261128T185900Z',
        'DTEND:20261128T185900Z',
        'SUMMARY:CS-341 · Lab 11 report',
        'DESCRIPTION:Submit one PDF\\; name it Lab11\\, please.\\nThanks',
        'URL:https://sabaq.example.com/tasks/1',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:CS-341 · Lab 11 report',
        'TRIGGER:-PT1440M',
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n'),
    );
    // A cancelled meeting keeps its place, marked cancelled, without a reminder.
    expect(text).toContain('LOCATION:B-204\r\nSTATUS:CANCELLED\r\nEND:VEVENT');
    expect(text).toContain('DTEND:20261130T053000Z');
  });

  it('writes an empty calendar', () => {
    expect(buildCalendar([], { name: 'Empty', now: NOW })).toContain(
      'X-WR-CALNAME:Empty\r\nEND:VCALENDAR',
    );
  });
});

describe('text rules', () => {
  it('escapes backslashes, semicolons, commas and line breaks', () => {
    expect(escapeText('a\\b;c,d\r\ne\nf')).toBe('a\\\\b\\;c\\,d\\ne\\nf');
  });

  it('folds long lines at 75 octets without splitting a character', () => {
    const line = `SUMMARY:${'a'.repeat(100)}`;
    const folded = foldLine(line).split('\r\n');
    expect(folded[0]).toHaveLength(75);
    expect(folded[1]).toBe(` ${'a'.repeat(33)}`);
    const urdu = foldLine(`SUMMARY:${'س'.repeat(60)}`).split('\r\n');
    // Each Urdu letter is 2 octets: 8 + 33 × 2 = 74, the next letter would pass 75.
    expect(utf8(urdu[0] ?? '').length).toBeLessThanOrEqual(75);
    // Characters outside the basic plane take 4 octets and stay whole too.
    const firstLine = (text: string) => foldLine(text).split('\r\n')[0];
    expect(firstLine(`SUMMARY:${'😀'.repeat(20)}`)).toBe(`SUMMARY:${'😀'.repeat(16)}`);
    expect(firstLine(`SUMMARY:${'€'.repeat(30)}`)).toBe(`SUMMARY:${'€'.repeat(22)}`);
    expect(urdu.join('').replace(/ /g, '')).toBe(`SUMMARY:${'س'.repeat(60)}`);
    expect(foldLine('SHORT')).toBe('SHORT');
  });
});
