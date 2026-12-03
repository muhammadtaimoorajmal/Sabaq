import { randomBytes } from 'node:crypto';
import {
  addDays,
  buildCalendar,
  type CalendarEvent,
  dayKeyOf,
  plannedSessions,
  zonedDateTime,
} from '@sabaq/shared';
import { Types } from 'mongoose';
import {
  AnnouncementModel,
  ClassModel,
  CourseModel,
  MembershipModel,
  StudySlotModel,
  TaskCompletionModel,
  TaskModel,
  UserModel,
} from '../db/models/index.js';
import { AppError } from '../lib/errors.js';

/** How far back and ahead the feed reaches, in days. */
export const FEED_PAST_DAYS = 30;
export const FEED_FUTURE_DAYS = 120;
/** Deadlines remind a day before. */
const DEADLINE_ALARM_MINUTES = 24 * 60;

const notFound = () => new AppError('not_found', 'This calendar address is not valid any more.');

/**
 * A private calendar feed for each person: their deadlines, class meetings (with announced
 * cancellations and room changes) and planned study time, for Google Calendar, Outlook or
 * Apple Calendar. The address holds a secret token that can be replaced or turned off.
 */
export class CalendarService {
  private readonly now: () => Date;
  private readonly appUrl: string;

  constructor({ now = () => new Date(), appUrl = '' }: { now?: () => Date; appUrl?: string } = {}) {
    this.now = now;
    this.appUrl = appUrl;
  }

  feedUrl(token: string | null): string | null {
    return token ? `${this.appUrl}/api/calendar/${token}.ics` : null;
  }

  async address(userId: string): Promise<{ url: string | null }> {
    const user = await UserModel.findById(userId, { calendarToken: 1 });
    return { url: this.feedUrl(user?.calendarToken ?? null) };
  }

  /** Creates the address, or replaces it so the old one stops working. */
  async renew(userId: string): Promise<{ url: string | null }> {
    const token = randomBytes(24).toString('base64url');
    await UserModel.updateOne({ _id: userId }, { calendarToken: token });
    return { url: this.feedUrl(token) };
  }

  async turnOff(userId: string): Promise<void> {
    await UserModel.updateOne({ _id: userId }, { calendarToken: null });
  }

  /** The calendar for a feed address. */
  async feed(token: string): Promise<string> {
    if (!/^[\w-]{20,64}$/.test(token)) throw notFound();
    const user = await UserModel.findOne({ calendarToken: token });
    if (!user) throw notFound();
    const userId = String(user._id);
    const timeZone = user.preferences.timeZone;
    const now = this.now();
    const today = dayKeyOf(now, timeZone);
    const from = addDays(today, -FEED_PAST_DAYS);
    const to = addDays(today, FEED_FUTURE_DAYS);
    const start = zonedDateTime(from, '00:00', timeZone);
    const end = zonedDateTime(addDays(to, 1), '00:00', timeZone);

    const memberships = await MembershipModel.find({ userId });
    const classes = await ClassModel.find({
      _id: { $in: memberships.map((item) => item.classId) },
      archivedAt: null,
    });
    const classIds = classes.map((item) => item._id);
    const [courses, tasks, changes, slots] = await Promise.all([
      CourseModel.find({ classId: { $in: classIds } }),
      TaskModel.find({
        $or: [{ classId: { $in: classIds } }, { ownerId: new Types.ObjectId(userId) }],
        dueAt: { $gte: start, $lt: end },
      }),
      AnnouncementModel.find({
        classId: { $in: classIds },
        type: { $in: ['cancellation', 'venue_change'] },
        startsAt: { $gte: start, $lt: end },
      }),
      StudySlotModel.find({ userId, start: { $lt: end }, end: { $gt: start } }),
    ]);
    const done = new Set(
      (
        await TaskCompletionModel.find({ userId, taskId: { $in: tasks.map((task) => task._id) } })
      ).map((item) => String(item.taskId)),
    );
    const courseOf = new Map(courses.map((course) => [String(course._id), course]));
    const classOf = new Map(classes.map((item) => [String(item._id), item]));

    const events: CalendarEvent[] = [];
    for (const task of tasks) {
      const code = task.courseId ? courseOf.get(String(task.courseId))?.code : undefined;
      const finished = done.has(String(task._id));
      events.push({
        uid: `task-${String(task._id)}@sabaq`,
        title: `${finished ? '✓ ' : ''}${code ? `${code} · ` : ''}${task.title}`,
        start: task.dueAt,
        description: task.description || undefined,
        url: `${this.appUrl}/tasks/${String(task._id)}`,
        alarmMinutes: finished ? undefined : DEADLINE_ALARM_MINUTES,
      });
    }

    const sessions = plannedSessions(
      courses.map((course) => ({
        id: String(course._id),
        classId: String(course.classId),
        timeZone: classOf.get(String(course.classId))?.timeZone ?? timeZone,
        schedule: course.schedule.map(({ kind, dayOfWeek, start: begin, end: finish, venue }) => ({
          kind,
          dayOfWeek,
          start: begin,
          end: finish,
          venue,
        })),
      })),
      changes.flatMap((change) =>
        change.startsAt && (change.type === 'cancellation' || change.type === 'venue_change')
          ? [
              {
                id: String(change._id),
                classId: String(change.classId),
                courseId: change.courseId ? String(change.courseId) : null,
                type: change.type,
                startsAt: change.startsAt.toISOString(),
                venue: change.venue,
              },
            ]
          : [],
      ),
      from,
      to,
      timeZone,
    );
    for (const session of sessions) {
      const course = courseOf.get(session.courseId);
      events.push({
        uid: `session-${session.courseId}-${session.startsAt}@sabaq`,
        title: `${course?.code ?? ''} ${session.kind}`.trim(),
        start: session.startsAt,
        end: session.endsAt,
        location: session.venue,
        description: course?.title,
        cancelled: session.status === 'cancelled',
      });
    }

    for (const slot of slots) {
      events.push({
        uid: `study-${String(slot._id)}@sabaq`,
        title: slot.title,
        start: slot.start,
        end: slot.end,
        url: `${this.appUrl}/planner`,
      });
    }

    return buildCalendar(events, { name: `Sabaq: ${user.name}`, now });
  }
}
