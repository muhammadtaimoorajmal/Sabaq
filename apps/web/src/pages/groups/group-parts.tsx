import { dateTimeFormat } from '@sabaq/shared';
import type { CourseSession, StudyGroupForUser } from '@sabaq/shared';
import { AlertTriangle, CheckCircle2, Clock, MapPin, Users, Video } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { ApiRequestError } from '../../api/client';
import { useGroupMutations } from '../../api/groups';
import { useCurrentUser } from '../../auth/AuthProvider';
import { Badge, Button, CourseTag } from '../../components/ui';
import { errorKey } from '../../i18n';
import { formatDay } from '../../lib/calendar';
import { cn } from '../../lib/cn';

/** Sunday 22 November 2026: adding a weekday number gives that weekday. */
const A_SUNDAY = Date.UTC(2026, 10, 22);

export function weekdayName(dayOfWeek: number, language: string) {
  return formatDay(
    new Date(A_SUNDAY + dayOfWeek * 86_400_000).toISOString().slice(0, 10),
    language,
    {
      weekday: 'long',
    },
  );
}

/** A wall-clock time such as `16:30`, in the person's language and 12- or 24-hour format. */
export function useWallTime() {
  const { i18n } = useTranslation();
  const user = useCurrentUser();
  return (time: string) => {
    const [hours = 0, minutes = 0] = time.split(':').map(Number);
    return dateTimeFormat(i18n.language, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: user.preferences.timeFormat === '12h',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(2026, 0, 1, hours, minutes)));
  };
}

/** "Every Tuesday, 4:00 PM–5:30 PM". */
export function useMeetingText() {
  const { t, i18n } = useTranslation();
  const wall = useWallTime();
  return (meeting: Pick<CourseSession, 'dayOfWeek' | 'start' | 'end'>) =>
    t('groups.every', {
      day: weekdayName(meeting.dayOfWeek, i18n.language),
      time: `${wall(meeting.start)}–${wall(meeting.end)}`,
    });
}

/** How a group fits the person's timetable, in words with an icon. */
export function FitLine({ group }: { group: StudyGroupForUser }) {
  const { t, i18n } = useTranslation();
  const meetingText = useMeetingText();
  if (group.fit.unscheduled) {
    return (
      <span className="flex items-center gap-1.5 text-sm text-muted">
        <Clock aria-hidden="true" className="size-4 shrink-0" />
        {t('groups.unscheduled')}
      </span>
    );
  }
  if (group.fit.clashes.length === 0) {
    return (
      <span className="flex items-center gap-1.5 text-sm font-semibold text-success-text">
        <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
        {t('groups.fits')}
      </span>
    );
  }
  const what = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
    group.fit.clashes.map(
      (clash) =>
        `${clash.kind ? `${clash.label} ${t(`classes.courses.kinds.${clash.kind}`)}` : clash.label} (${meetingText(clash)})`,
    ),
  );
  return (
    <span className="flex items-start gap-1.5 text-sm font-semibold text-warning-text">
      <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {t('groups.clashes', { what })}
    </span>
  );
}

/** Says what went wrong with a group action. */
export function useGroupError() {
  const { t } = useTranslation();
  return (error: unknown) =>
    toast.error(
      error instanceof ApiRequestError && error.code === 'network'
        ? t('agenda.offlineChange')
        : t(errorKey(error instanceof ApiRequestError ? error.code : undefined)),
    );
}

/** Join, ask to join or withdraw, depending on the person's part in the group. */
export function JoinButton({ group }: { group: StudyGroupForUser }) {
  const { t } = useTranslation();
  const { join, cancel } = useGroupMutations();
  const failed = useGroupError();
  const full = group.memberCount >= group.capacity;
  if (group.role === 'owner' || group.role === 'member') return null;
  if (group.role === 'pending') {
    return (
      <Button
        variant="secondary"
        size="sm"
        loading={cancel.isPending}
        onClick={() =>
          cancel.mutate(group.id, {
            onSuccess: () => toast(t('groups.withdrawn')),
            onError: failed,
          })
        }
      >
        {t('groups.cancelRequest')}
      </Button>
    );
  }
  if (full) return <Badge>{t('groups.full')}</Badge>;
  return (
    <Button
      size="sm"
      loading={join.isPending}
      onClick={() =>
        join.mutate(
          { id: group.id },
          {
            onSuccess: (joined) =>
              toast.success(
                joined.role === 'member'
                  ? t('groups.joined', { name: group.name })
                  : t('groups.requestSent'),
              ),
            onError: failed,
          },
        )
      }
    >
      {group.openToJoin ? t('groups.join') : t('groups.request')}
    </Button>
  );
}

/** One group in a list: what it is, when and where it meets, who is in it and how it fits. */
export function GroupCard({
  group,
  showClass = false,
}: {
  group: StudyGroupForUser;
  showClass?: boolean;
}) {
  const { t } = useTranslation();
  const meetingText = useMeetingText();
  const goodFit = !group.fit.unscheduled && group.fit.clashes.length === 0;
  const roleText = group.role === 'none' ? '' : t(`groups.roles.${group.role}`);
  return (
    <article
      aria-labelledby={`group-${group.id}`}
      className={cn(
        'flex flex-col gap-2 rounded-xl border-default bg-surface p-4',
        group.role === 'owner' || group.role === 'member' ? 'border-primary/40' : 'border-border',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id={`group-${group.id}`} className="text-lg font-bold">
            <Link
              to={`/groups/${group.id}`}
              className="text-text underline-offset-2 hover:underline wrap-anywhere"
            >
              {group.name}
            </Link>
          </h3>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <CourseTag code={group.course.code} color={group.course.color} />
            {showClass && <span>{group.className}</span>}
            {roleText && <Badge tone="primary">{roleText}</Badge>}
            {goodFit && group.role === 'none' && (
              <Badge tone="success">{t('groups.goodFit')}</Badge>
            )}
          </span>
        </div>
        <JoinButton group={group} />
      </div>
      {group.topic && <p className="text-text wrap-anywhere">{group.topic}</p>}
      <ul className="flex flex-col gap-1 text-sm text-muted">
        {group.meetings.map((meeting) => (
          <li key={`${meeting.dayOfWeek}-${meeting.start}`} className="flex items-center gap-1.5">
            <Clock aria-hidden="true" className="size-4 shrink-0" />
            {meetingText(meeting)}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          {group.place.kind === 'online' ? (
            <>
              <Video aria-hidden="true" className="size-4 shrink-0" />
              {t('groups.online')}
            </>
          ) : (
            <>
              <MapPin aria-hidden="true" className="size-4 shrink-0" />
              <span className="wrap-anywhere">{group.place.location}</span>
            </>
          )}
        </li>
        <li className="flex items-center gap-1.5">
          <Users aria-hidden="true" className="size-4 shrink-0" />
          {t('groups.members', { count: group.memberCount, capacity: group.capacity })}
          {group.pendingRequests > 0 && (
            <Badge tone="warning">{t('groups.waiting', { count: group.pendingRequests })}</Badge>
          )}
        </li>
      </ul>
      <FitLine group={group} />
    </article>
  );
}
