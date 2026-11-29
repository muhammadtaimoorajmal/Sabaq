import type { TFunction } from 'i18next';

/** "1 h 30 min", "45 min", "2 h", in the interface language. */
export function formatDuration(minutes: number, t: TFunction): string {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return [
    hours > 0 ? t('planner.hours', { count: hours }) : null,
    rest > 0 || hours === 0 ? t('planner.minutes', { count: rest }) : null,
  ]
    .filter(Boolean)
    .join(' ');
}
