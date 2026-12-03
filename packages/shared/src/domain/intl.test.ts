import { describe, expect, it } from 'vitest';
import { dateTimeFormat, numberFormat, relativeTimeFormat } from './intl.js';

describe('cached Intl formatters', () => {
  it('reuses one formatter for the same locale and settings', () => {
    const options = { dateStyle: 'medium', timeZone: 'Asia/Karachi' } as const;
    expect(dateTimeFormat('en', options)).toBe(dateTimeFormat('en', { ...options }));
    expect(dateTimeFormat('en', options)).not.toBe(dateTimeFormat('ur', options));
    expect(dateTimeFormat()).toBe(dateTimeFormat(undefined, {}));
  });

  it('formats exactly like a new formatter', () => {
    const when = new Date('2026-12-03T09:30:00Z');
    const options = { weekday: 'long', hour: 'numeric', timeZone: 'Asia/Karachi' } as const;
    expect(dateTimeFormat('en', options).format(when)).toBe(
      new Intl.DateTimeFormat('en', options).format(when),
    );
    expect(relativeTimeFormat('en', { numeric: 'auto' }).format(-1, 'day')).toBe('yesterday');
    expect(numberFormat('en').format(1234.5)).toBe('1,234.5');
    expect(numberFormat('en')).toBe(numberFormat('en'));
  });
});
