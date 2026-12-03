/**
 * Cached `Intl` formatters. Creating a formatter is slow (it loads locale and time-zone data),
 * while using one is fast, and formatters never change once created. Lists of tasks and
 * announcements format many dates with the same few settings, so they share formatters.
 */

const cache = new Map<string, object>();

function cached<Formatter extends object>(
  kind: string,
  locales: string | undefined,
  options: object,
  create: () => Formatter,
): Formatter {
  const key = `${kind}|${locales ?? ''}|${JSON.stringify(options)}`;
  let formatter = cache.get(key) as Formatter | undefined;
  if (!formatter) {
    formatter = create();
    cache.set(key, formatter);
  }
  return formatter;
}

export function dateTimeFormat(
  locales?: string,
  options: Intl.DateTimeFormatOptions = {},
): Intl.DateTimeFormat {
  return cached('date', locales, options, () => new Intl.DateTimeFormat(locales, options));
}

export function relativeTimeFormat(
  locales?: string,
  options: Intl.RelativeTimeFormatOptions = {},
): Intl.RelativeTimeFormat {
  return cached('relative', locales, options, () => new Intl.RelativeTimeFormat(locales, options));
}

export function numberFormat(
  locales?: string,
  options: Intl.NumberFormatOptions = {},
): Intl.NumberFormat {
  return cached('number', locales, options, () => new Intl.NumberFormat(locales, options));
}
