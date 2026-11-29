/**
 * When a notification reaches someone, and whether it does at all. Three things can hold one
 * back: focus mode (until the person ends it), a digest (notifications gathered into one batch
 * every hour or every evening) and quiet hours (never delivered at night, for example).
 */
import type { NotificationType } from '../schemas/notification.js';
import type { NotificationCategory, Preferences } from '../schemas/user.js';
import { deliveryTime } from './announcements.js';
import { addDays, dayKeyOf, type Instant, zonedDateTime } from './time.js';

/** Daily digests arrive at this time, in the person's time zone. */
export const DAILY_DIGEST_TIME = '18:00';

const CATEGORY: Record<NotificationType, NotificationCategory> = {
  'announcement.created': 'announcements',
  'announcement.updated': 'announcements',
  'task.due_soon': 'deadlines',
  'task.changed': 'changes',
  'study_group.join_requested': 'groups',
  'study_group.join_approved': 'groups',
  'class.role_changed': 'classes',
};

/** What a notification is about, for turning kinds of notification on and off. */
export const categoryOf = (type: NotificationType): NotificationCategory => CATEGORY[type];

type NotificationPreferences = Preferences['notifications'];

/** Whether the person wants this kind of notification at all. */
export function wantsNotification(
  type: NotificationType,
  preferences: Pick<NotificationPreferences, 'types'>,
): boolean {
  return preferences.types[categoryOf(type)];
}

/** Whether focus mode is on at this moment. */
export function isFocusing(
  preferences: Pick<NotificationPreferences, 'focusUntil'>,
  now: Instant,
): boolean {
  return (
    preferences.focusUntil !== null &&
    new Date(preferences.focusUntil).getTime() > new Date(now).getTime()
  );
}

const HOUR_MS = 3_600_000;

/** The next digest moment at or after `instant`. */
function nextDigest(
  instant: Date,
  digest: NotificationPreferences['digest'],
  timeZone: string,
): Date {
  if (digest === 'immediate') return instant;
  if (digest === 'hourly') return new Date(Math.ceil(instant.getTime() / HOUR_MS) * HOUR_MS);
  const today = dayKeyOf(instant, timeZone);
  const tonight = zonedDateTime(today, DAILY_DIGEST_TIME, timeZone);
  return tonight.getTime() >= instant.getTime()
    ? tonight
    : zonedDateTime(addDays(today, 1), DAILY_DIGEST_TIME, timeZone);
}

/**
 * The moment a notification created `now` may be shown: after focus mode ends, at the next
 * digest, and never during quiet hours.
 */
export function deliverAt(
  now: Instant,
  preferences: Pick<NotificationPreferences, 'quietHours' | 'focusUntil' | 'digest'>,
  timeZone: string,
): Date {
  let instant = new Date(now);
  if (isFocusing(preferences, instant)) instant = new Date(preferences.focusUntil as string);
  instant = nextDigest(instant, preferences.digest, timeZone);
  return deliveryTime(instant, preferences.quietHours, timeZone);
}
