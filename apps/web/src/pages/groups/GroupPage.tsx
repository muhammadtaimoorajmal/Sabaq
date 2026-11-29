import { addDays, dayKeyOf, dayOfWeekOf, instantAt, minuteOfDay } from '@sabaq/shared';
import {
  ArrowLeft,
  CalendarPlus,
  ExternalLink,
  FileQuestion,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { useClasses } from '../../api/classes';
import { ApiRequestError } from '../../api/client';
import { useGroup, useGroupMutations } from '../../api/groups';
import { usePlannerMutations } from '../../api/planner';
import { useCurrentUser } from '../../auth/AuthProvider';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  CourseTag,
  Dialog,
  DialogContent,
  EmptyState,
  Field,
  Skeleton,
  Textarea,
} from '../../components/ui';
import { formatWhen } from '../../lib/dates';
import { FitLine, JoinButton, useGroupError, useMeetingText } from './group-parts';
import { GroupSheet } from './GroupSheet';

const minutesOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/** One study group: what it is for, when and where it meets, who is in it, and what you can do. */
export function GroupPage() {
  const { groupId = '' } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const group = useGroup(groupId);
  const classes = useClasses();
  const actions = useGroupMutations();
  const planner = usePlannerMutations();
  const failed = useGroupError();
  const meetingText = useMeetingText();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<'leave' | 'delete' | null>(null);
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState('');

  const back = (
    <Link
      to="/groups"
      className="inline-flex items-center gap-1 self-start text-sm font-semibold text-primary-text underline underline-offset-2 hover:no-underline"
    >
      <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
      {t('groups.allGroups')}
    </Link>
  );

  if (!group.data) {
    if (group.isPending) {
      return (
        <div className="flex flex-col gap-4" aria-busy="true">
          <h1 className="sr-only">{t('groups.title')}</h1>
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-48 w-full" />
        </div>
      );
    }
    const missing = group.error instanceof ApiRequestError && group.error.code === 'not_found';
    return (
      <div className="flex flex-col gap-4">
        {back}
        <h1 className="text-display font-bold tracking-tight text-text">{t('groups.title')}</h1>
        {missing ? (
          <Card>
            <EmptyState icon={<FileQuestion />} title={t('groups.notFoundTitle')}>
              {t('groups.notFoundBody')}
            </EmptyState>
          </Card>
        ) : (
          <Alert tone="danger" title={t('groups.loadFailed')} />
        )}
      </div>
    );
  }

  const item = group.data;
  const owner = item.role === 'owner';
  const member = owner || item.role === 'member';
  const { timeZone } = user.preferences;

  /** The next time the group meets, from now. */
  const nextMeeting = () => {
    const now = new Date();
    const today = dayKeyOf(now, timeZone);
    const nowMinute = minuteOfDay(now, timeZone);
    const options = item.meetings.map((meeting) => {
      let offset = (meeting.dayOfWeek - dayOfWeekOf(today) + 7) % 7;
      if (offset === 0 && minutesOf(meeting.start) <= nowMinute) offset = 7;
      const day = addDays(today, offset);
      return {
        start: instantAt(day, minutesOf(meeting.start), timeZone),
        end: instantAt(day, minutesOf(meeting.end), timeZone),
      };
    });
    return options.sort((a, b) => a.start.getTime() - b.start.getTime())[0];
  };

  const addToPlanner = () => {
    const next = nextMeeting();
    if (!next) return;
    planner.create.mutate(
      {
        title: item.name,
        taskId: null,
        start: next.start.toISOString(),
        end: next.end.toISOString(),
      },
      {
        onSuccess: () =>
          toast.success(
            t('groups.addedToPlanner', {
              when: formatWhen(
                next.start.toISOString(),
                i18n.language,
                timeZone,
                user.preferences.timeFormat,
                new Date(),
              ),
            }),
          ),
        onError: failed,
      },
    );
  };

  const ask = (event: FormEvent) => {
    event.preventDefault();
    actions.join.mutate(
      { id: item.id, message: message.trim() },
      {
        onSuccess: () => {
          toast.success(t('groups.requestSent'));
          setAsking(false);
          setMessage('');
        },
        onError: failed,
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {back}
      <header className="flex flex-col gap-3">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
          <CourseTag code={item.course.code} color={item.course.color} />
          <span>{item.className}</span>
          {item.role !== 'none' && <Badge tone="primary">{t(`groups.roles.${item.role}`)}</Badge>}
        </p>
        <h1 className="text-display font-bold tracking-tight text-text [overflow-wrap:anywhere]">
          {item.name}
        </h1>
        <p className="text-muted">
          {t('groups.members', { count: item.memberCount, capacity: item.capacity })} ·{' '}
          {item.openToJoin ? t('groups.joinPolicy.open') : t('groups.joinPolicy.closed')}
        </p>
        <div className="flex flex-wrap gap-2">
          {item.role === 'none' && !item.openToJoin && item.memberCount < item.capacity ? (
            <Button onClick={() => setAsking(true)}>{t('groups.request')}</Button>
          ) : (
            <JoinButton group={item} />
          )}
          {member && item.meetings.length > 0 && (
            <Button variant="secondary" loading={planner.create.isPending} onClick={addToPlanner}>
              <CalendarPlus aria-hidden="true" />
              {t('groups.addToPlanner')}
            </Button>
          )}
          {owner && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" />
              {t('groups.edit')}
            </Button>
          )}
          {member && (
            <Button variant="ghost" onClick={() => setConfirm('leave')}>
              {t('groups.leave')}
            </Button>
          )}
          {owner && (
            <Button variant="ghost" onClick={() => setConfirm('delete')}>
              <Trash2 aria-hidden="true" />
              {t('groups.delete')}
            </Button>
          )}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="group-when" className="flex flex-col gap-3">
          <h2 id="group-when" className="text-xl font-bold text-text">
            {t('groups.meetingsTitle')}
          </h2>
          <Card className="flex flex-col gap-2">
            {item.meetings.length === 0 ? (
              <p className="text-muted">{t('groups.unscheduled')}</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {item.meetings.map((meeting) => (
                  <li
                    key={`${meeting.dayOfWeek}-${meeting.start}`}
                    className="font-semibold text-text"
                  >
                    {meetingText(meeting)}
                  </li>
                ))}
              </ul>
            )}
            {item.place.kind === 'in_person' ? (
              <p className="flex items-center gap-1.5 text-text">
                <MapPin aria-hidden="true" className="size-4 shrink-0" />
                {item.place.location}
              </p>
            ) : member ? (
              <a
                href={item.place.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 self-start font-semibold text-primary-text underline underline-offset-2 hover:no-underline"
              >
                {t('groups.openLink')}
                <ExternalLink aria-hidden="true" className="size-4" />
              </a>
            ) : (
              <p className="text-text">{t('groups.online')}</p>
            )}
            <FitLine group={item} />
          </Card>
          {item.topic && (
            <>
              <h2 className="text-xl font-bold text-text">{t('groups.aboutTitle')}</h2>
              <p className="whitespace-pre-line text-text [overflow-wrap:anywhere]">{item.topic}</p>
            </>
          )}
        </section>

        <section aria-labelledby="group-members" className="flex flex-col gap-3">
          <h2 id="group-members" className="text-xl font-bold text-text">
            {t('groups.membersTitle')}
          </h2>
          <ul className="flex flex-col gap-2">
            {item.members.map((person) => (
              <li
                key={person.id}
                className="flex items-center gap-3 rounded-lg border-default border-border bg-surface p-2"
              >
                <Avatar name={person.name} src={person.avatarUrl} size="sm" decorative />
                <span className="min-w-0 flex-1 text-text [overflow-wrap:anywhere]">
                  {person.name}
                  {person.id === user.id && (
                    <span className="text-muted"> ({t('groups.you')})</span>
                  )}
                </span>
                {person.id === item.owner.id && <Badge>{t('groups.organiser')}</Badge>}
                {owner && person.id !== user.id && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={t('groups.removeName', { name: person.name })}
                    onClick={() =>
                      actions.removeMember.mutate(
                        { id: item.id, memberId: person.id },
                        {
                          onSuccess: () => toast(t('groups.removed', { name: person.name })),
                          onError: failed,
                        },
                      )
                    }
                  >
                    {t('groups.remove')}
                  </Button>
                )}
              </li>
            ))}
          </ul>

          {owner && (
            <>
              <h2 className="text-xl font-bold text-text">{t('groups.requests')}</h2>
              {item.requests.length === 0 ? (
                <p className="text-muted">{t('groups.noRequests')}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {item.requests.map((request) => (
                    <li
                      key={request.id}
                      className="flex flex-col gap-2 rounded-lg border-default border-warning/50 bg-warning-soft p-3"
                    >
                      <span className="flex items-center gap-2 font-semibold text-text">
                        <Avatar
                          name={request.user.name}
                          src={request.user.avatarUrl}
                          size="sm"
                          decorative
                        />
                        {request.user.name}
                      </span>
                      {request.message && (
                        <p className="text-text [overflow-wrap:anywhere]">{request.message}</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {(['approved', 'declined'] as const).map((decision) => (
                          <Button
                            key={decision}
                            size="sm"
                            variant={decision === 'approved' ? 'primary' : 'secondary'}
                            aria-label={t(
                              decision === 'approved' ? 'groups.acceptName' : 'groups.declineName',
                              {
                                name: request.user.name,
                              },
                            )}
                            onClick={() =>
                              actions.decide.mutate(
                                { id: item.id, requestId: request.id, decision },
                                {
                                  onSuccess: () =>
                                    toast(
                                      decision === 'approved'
                                        ? t('groups.accepted', { name: request.user.name })
                                        : t('groups.declined'),
                                    ),
                                  onError: failed,
                                },
                              )
                            }
                          >
                            {decision === 'approved' ? t('groups.accept') : t('groups.decline')}
                          </Button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      </div>

      {editing && (
        <GroupSheet
          open
          onOpenChange={setEditing}
          classes={(classes.data ?? []).filter((cls) => cls.id === item.classId)}
          group={item}
        />
      )}

      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent title={t('groups.askTitle', { name: item.name })}>
          <form onSubmit={ask} className="flex flex-col gap-4">
            <Field
              id="group-message"
              label={t('groups.messageLabel')}
              hint={t('groups.messageHint')}
              optional
            >
              <Textarea
                rows={3}
                maxLength={300}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
            </Field>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setAsking(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" loading={actions.join.isPending}>
                {t('groups.send')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm === 'delete'
            ? t('groups.deleteTitle', { name: item.name })
            : t('groups.leaveTitle', { name: item.name })
        }
        body={
          confirm === 'delete'
            ? t('groups.deleteBody')
            : owner && item.memberCount > 1
              ? t('groups.leaveOwnerBody')
              : t('groups.leaveBody')
        }
        confirmLabel={confirm === 'delete' ? t('groups.delete') : t('groups.leave')}
        pending={actions.leave.isPending || actions.remove.isPending}
        onConfirm={() => {
          const done = () => {
            setConfirm(null);
            void navigate('/groups');
          };
          if (confirm === 'delete') {
            actions.remove.mutate(item.id, {
              onSuccess: () => {
                toast(t('groups.deleted'));
                done();
              },
              onError: failed,
            });
          } else {
            actions.leave.mutate(item.id, {
              onSuccess: () => {
                toast(t('groups.left', { name: item.name }));
                done();
              },
              onError: failed,
            });
          }
        }}
      />
    </div>
  );
}
