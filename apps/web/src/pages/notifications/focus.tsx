import { addDays, dayKeyOf, isFocusing, zonedDateTime } from '@sabaq/shared';
import { BellOff, Moon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button, Card } from '../../components/ui';
import { useNow } from '../../lib/calendar';
import { formatWhen } from '../../lib/dates';
import { clockTime } from '../agenda/AgendaItems';
import { usePreferences } from '../../preferences/PreferencesProvider';

/**
 * Focus mode: notifications wait until it ends (on every device, since it is saved with the
 * person's settings), and unread counts are hidden.
 */
export function useFocus() {
  const { i18n } = useTranslation();
  const { preferences, update } = usePreferences();
  const now = useNow(30_000);
  const { focusUntil, quietHours } = preferences.notifications;
  const focusing = isFocusing({ focusUntil }, now);
  const display = {
    language: i18n.language,
    timeZone: preferences.timeZone,
    timeFormat: preferences.timeFormat,
  };
  /** "11:00 AM" today; with the day when focus lasts past midnight. */
  const label = (iso: string) =>
    dayKeyOf(iso, preferences.timeZone) === dayKeyOf(now, preferences.timeZone)
      ? clockTime(iso, display)
      : formatWhen(iso, i18n.language, preferences.timeZone, preferences.timeFormat, now);

  /** Starts focus for some minutes, or until the morning (when quiet hours end, or 07:00). */
  const start = (minutes: number | 'morning') => {
    const until =
      minutes === 'morning'
        ? zonedDateTime(
            addDays(dayKeyOf(now, preferences.timeZone), 1),
            quietHours.enabled ? quietHours.end : '07:00',
            preferences.timeZone,
          )
        : // On a whole minute, as the banner says it ("until 11:00 AM").
          new Date(Math.round((now.getTime() + minutes * 60_000) / 60_000) * 60_000);
    update({ notifications: { focusUntil: until.toISOString() } });
    return label(until.toISOString());
  };
  const end = () => update({ notifications: { focusUntil: null } });

  return { focusing, until: focusing ? focusUntil : null, label, start, end };
}

/** Choices to start focus mode, or how long it lasts and a way to end it. */
export function FocusControls() {
  const { t } = useTranslation();
  const focus = useFocus();
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-lg font-bold text-text">
        <Moon aria-hidden="true" className="size-5" />
        {t('notifications.focus.title')}
      </h2>
      {focus.until ? (
        <>
          <p className="font-semibold text-text">
            {t('notifications.focus.on', { time: focus.label(focus.until) })}
          </p>
          <p className="text-muted">{t('notifications.focus.onBody')}</p>
          <Button
            variant="secondary"
            className="self-start"
            onClick={() => {
              focus.end();
              toast(t('notifications.focus.ended'));
            }}
          >
            {t('notifications.focus.end')}
          </Button>
        </>
      ) : (
        <>
          <p className="text-muted">{t('notifications.focus.intro')}</p>
          <div className="flex flex-wrap gap-2">
            {([30, 60, 120, 'morning'] as const).map((choice) => (
              <Button
                key={choice}
                variant="secondary"
                size="sm"
                onClick={() =>
                  toast(t('notifications.focus.started', { time: focus.start(choice) }))
                }
              >
                {choice === 'morning'
                  ? t('notifications.focus.untilMorning')
                  : t(`notifications.focus.for${choice}`)}
              </Button>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

/** Shown on every page while focus mode is on, with a way to end it. */
export function FocusBanner() {
  const { t } = useTranslation();
  const focus = useFocus();
  if (!focus.until) return null;
  return (
    <div
      role="region"
      aria-label={t('notifications.focus.title')}
      className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border-default border-primary/40 bg-primary-soft px-4 py-3"
    >
      <BellOff aria-hidden="true" className="size-5 shrink-0 text-primary-text" />
      <p className="min-w-0 flex-1 text-text">
        <span className="font-semibold">
          {t('notifications.focus.on', { time: focus.label(focus.until) })}
        </span>{' '}
        <span className="text-muted">{t('notifications.focus.onBody')}</span>
      </p>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          focus.end();
          toast(t('notifications.focus.ended'));
        }}
      >
        {t('notifications.focus.end')}
      </Button>
    </div>
  );
}
