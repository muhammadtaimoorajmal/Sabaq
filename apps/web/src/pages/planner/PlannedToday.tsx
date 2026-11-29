import { placeOnDay } from '@sabaq/shared';
import { CalendarClock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePlannerSlots } from '../../api/planner';
import { buttonVariants } from '../../components/ui';
import { clockTime } from '../agenda/AgendaItems';
import type { DisplaySettings } from '../announcements/meta';

/** The study time planned for today, on Today; nothing at all when none is planned. */
export function PlannedToday({ day, display }: { day: string; display: DisplaySettings }) {
  const { t } = useTranslation();
  const slots = (usePlannerSlots(day, day).data ?? []).filter((slot) =>
    placeOnDay(slot, day, display.timeZone),
  );
  if (slots.length === 0) return null;
  return (
    <section aria-labelledby="today-planned" className="flex flex-col gap-3">
      <h2 id="today-planned" className="text-xl font-bold text-text">
        {t('planner.today.title')}
      </h2>
      <ul className="flex flex-col gap-2">
        {slots.map((slot) => (
          <li
            key={slot.id}
            className="flex flex-col gap-0.5 rounded-lg border-default border-primary/40 bg-primary-soft p-3"
          >
            <span className="font-semibold text-text tabular-nums">
              {t('planner.time', {
                start: clockTime(slot.start, display),
                end: clockTime(slot.end, display),
              })}
            </span>
            <span className="text-text [overflow-wrap:anywhere]">{slot.title}</span>
          </li>
        ))}
      </ul>
      <Link
        to="/planner"
        className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'self-start' })}
      >
        <CalendarClock aria-hidden="true" />
        {t('planner.today.open')}
      </Link>
    </section>
  );
}
