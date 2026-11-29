import type { Notification, NotificationType } from '@sabaq/shared';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  FilePen,
  Megaphone,
  Settings2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { useMarkNotificationsRead, useNotifications } from '../../api/notifications';
import { Alert, Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { cn } from '../../lib/cn';
import { relativeTime } from '../../lib/dates';
import { useNow } from '../../lib/calendar';
import { FocusControls } from './focus';
import { useNotificationText } from './notification-text';

const ICONS: Record<NotificationType, typeof Bell> = {
  'announcement.created': Megaphone,
  'announcement.updated': FilePen,
  'task.due_soon': CalendarClock,
  'task.changed': FilePen,
  'study_group.join_requested': Users,
  'study_group.join_approved': Users,
  'class.role_changed': ShieldCheck,
};

/** One notification: what happened, when, and a link to what it is about. */
function NotificationItem({
  item,
  onOpen,
}: {
  item: Notification;
  onOpen: (item: Notification) => void;
}) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const describe = useNotificationText();
  const { text, detail } = describe(item);
  const Icon = ICONS[item.type];
  const unread = item.readAt === null;
  return (
    <li>
      <Link
        to={item.link}
        onClick={() => onOpen(item)}
        className={cn(
          'flex items-start gap-3 rounded-lg border-default p-3 hover:bg-surface-sunken',
          unread ? 'border-primary/40 bg-primary-soft' : 'border-border bg-surface',
        )}
      >
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-primary-text"
        >
          <Icon className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn('text-text [overflow-wrap:anywhere]', unread && 'font-semibold')}>
            {unread && <span className="sr-only">{t('notifications.new')}: </span>}
            {text}
          </span>
          <span className="text-sm text-muted">
            {[detail, relativeTime(item.deliverAt, i18n.language, now.getTime())]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        {unread && (
          <span
            aria-hidden="true"
            className="mt-1 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-fg"
          >
            {t('notifications.new')}
          </span>
        )}
      </Link>
    </li>
  );
}

/**
 * The notification center: everything Sabaq has told the person, newest first; each item opens
 * its source and is marked read. Focus mode and notification settings are one step away.
 */
export function NotificationsPage() {
  const { t } = useTranslation();
  const feed = useNotifications();
  const markRead = useMarkNotificationsRead();
  const items = feed.data?.pages.flatMap((page) => page.items) ?? [];
  const unread = items.filter((item) => item.readAt === null).length;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-display font-bold tracking-tight text-text">
            {t('notifications.title')}
          </h1>
          <p className="text-muted">{t('notifications.intro')}</p>
        </div>
        <Link
          to="/settings#section-notifications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-text underline underline-offset-2 hover:no-underline"
        >
          <Settings2 aria-hidden="true" className="size-4" />
          {t('notifications.settings')}
        </Link>
      </header>

      <FocusControls />

      <section aria-labelledby="notifications-list" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="notifications-list" className="text-xl font-bold text-text">
            {t('notifications.title')}
          </h2>
          {unread > 0 && (
            <Button
              variant="secondary"
              size="sm"
              loading={markRead.isPending}
              onClick={() =>
                markRead.mutate(undefined, { onSuccess: () => toast(t('notifications.allRead')) })
              }
            >
              <CheckCheck aria-hidden="true" />
              {t('notifications.markAllRead')}
            </Button>
          )}
        </div>
        {feed.isError && !feed.data ? (
          <Alert tone="danger" title={t('notifications.loadFailed')} />
        ) : !feed.data ? (
          <Skeleton className="h-48 w-full" />
        ) : items.length === 0 ? (
          <Card>
            <EmptyState icon={<Bell />} title={t('notifications.emptyTitle')} headingLevel={3}>
              {t('notifications.emptyBody')}
            </EmptyState>
          </Card>
        ) : (
          <>
            <ul className="flex flex-col gap-2">
              {items.map((item) => (
                <NotificationItem
                  key={item.id}
                  item={item}
                  onOpen={(opened) => opened.readAt === null && markRead.mutate([opened.id])}
                />
              ))}
            </ul>
            {feed.hasNextPage && (
              <Button
                variant="secondary"
                className="self-start"
                loading={feed.isFetchingNextPage}
                onClick={() => void feed.fetchNextPage()}
              >
                {t('notifications.older')}
              </Button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
