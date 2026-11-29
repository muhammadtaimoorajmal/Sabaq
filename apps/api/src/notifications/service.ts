import {
  deliverAt,
  deliveryTime,
  isFocusing,
  type MarkNotificationsReadInput,
  type Notification,
  type NotificationFeedQuery,
  type NotificationPage,
  type NotificationType,
  wantsNotification,
} from '@sabaq/shared';
import { type HydratedDocument, Types } from 'mongoose';
import type { Logger } from 'pino';
import {
  ClassModel,
  CourseModel,
  MembershipModel,
  NotificationModel,
  type NotificationRecord,
  TaskCompletionModel,
  TaskModel,
  UserModel,
} from '../db/models/index.js';
import { renderDigest } from '../mail/digest.js';
import type { Mailer } from '../mail/mailer.js';

/** MongoDB's error code for a write refused by a unique index. */
const DUPLICATE_KEY = 11000;

/** Reminders are created for work due within this many hours. */
export const DUE_SOON_HOURS = 24;

type Params = Record<string, string | number | null>;
type Recipient = Types.ObjectId | string;

export function serializeNotification(item: HydratedDocument<NotificationRecord>): Notification {
  return {
    id: String(item._id),
    type: item.type,
    params: item.params,
    link: item.link,
    createdAt: item.createdAt.toISOString(),
    deliverAt: item.deliverAt.toISOString(),
    readAt: item.readAt?.toISOString() ?? null,
  };
}

/**
 * Every notification goes through here: it is created only for people who want that kind, and
 * shown only once their focus mode, digest and quiet hours allow. Notifications are stored as a
 * type with parameters, so each person reads them in their own language.
 */
export class NotificationService {
  private readonly now: () => Date;
  private readonly mailer?: Mailer;
  private readonly logger?: Logger;
  private readonly appUrl: string;

  constructor({
    now = () => new Date(),
    mailer,
    logger,
    appUrl = '',
  }: { now?: () => Date; mailer?: Mailer; logger?: Logger; appUrl?: string } = {}) {
    this.now = now;
    this.mailer = mailer;
    this.logger = logger;
    this.appUrl = appUrl;
  }

  /** Sends one notification to each recipient who wants this kind, timed for each of them. */
  async send(recipients: Recipient[], type: NotificationType, params: Params, link: string) {
    if (recipients.length === 0) return;
    const users = await UserModel.find(
      { _id: { $in: recipients.map((id) => new Types.ObjectId(String(id))) } },
      { preferences: 1 },
    ).lean();
    const now = this.now();
    const documents = users
      .filter((user) => wantsNotification(type, user.preferences.notifications))
      .map((user) => ({
        userId: user._id,
        type,
        params,
        link,
        deliverAt: deliverAt(now, user.preferences.notifications, user.preferences.timeZone),
        readAt: null,
      }));
    if (documents.length > 0) await NotificationModel.insertMany(documents);
  }

  /** Delivered notifications, newest first. */
  async feed(userId: string, { before, limit }: NotificationFeedQuery): Promise<NotificationPage> {
    await this.remindDueSoon(userId);
    const now = this.now();
    const until = before && new Date(before) < now ? new Date(before) : now;
    const items = await NotificationModel.find({
      userId,
      deliverAt: before ? { $lt: until } : { $lte: until },
    })
      .sort({ deliverAt: -1, _id: -1 })
      .limit(limit + 1);
    const page = items.slice(0, limit);
    return {
      items: page.map(serializeNotification),
      nextBefore: items.length > limit ? (page.at(-1)?.deliverAt.toISOString() ?? null) : null,
    };
  }

  async unread(userId: string): Promise<{ unread: number }> {
    await this.remindDueSoon(userId);
    return {
      unread: await NotificationModel.countDocuments({
        userId,
        readAt: null,
        deliverAt: { $lte: this.now() },
      }),
    };
  }

  async markRead(userId: string, { ids }: MarkNotificationsReadInput): Promise<{ unread: number }> {
    await NotificationModel.updateMany(
      {
        userId,
        readAt: null,
        deliverAt: { $lte: this.now() },
        ...(ids && { _id: { $in: ids.map((id) => new Types.ObjectId(id)) } }),
      },
      { readAt: this.now() },
    );
    return this.unread(userId);
  }

  /**
   * Reminds the person of unfinished work due within a day, once per task. Runs when they look
   * at their notifications and before e-mail digests, so no background clock is needed.
   */
  async remindDueSoon(userId: string): Promise<void> {
    const now = this.now();
    const soon = new Date(now.getTime() + DUE_SOON_HOURS * 3_600_000);
    const memberships = await MembershipModel.find({ userId }, { classId: 1 });
    const classes = await ClassModel.find({
      _id: { $in: memberships.map((item) => item.classId) },
      archivedAt: null,
    });
    const tasks = await TaskModel.find({
      $or: [
        { classId: { $in: classes.map((item) => item._id) } },
        { ownerId: new Types.ObjectId(userId) },
      ],
      dueAt: { $gt: now, $lte: soon },
    });
    if (tasks.length === 0) return;
    const [done, reminded] = await Promise.all([
      TaskCompletionModel.find({ userId, taskId: { $in: tasks.map((task) => task._id) } }),
      NotificationModel.find(
        {
          userId,
          type: 'task.due_soon',
          'params.taskId': { $in: tasks.map((task) => String(task._id)) },
        },
        { params: 1 },
      ).lean(),
    ]);
    const skip = new Set([
      ...done.map((item) => String(item.taskId)),
      ...reminded.map((item) => String(item.params.taskId)),
    ]);
    const due = tasks.filter((task) => !skip.has(String(task._id)));
    if (due.length === 0) return;
    const courses = await CourseModel.find(
      { _id: { $in: due.flatMap((task) => (task.courseId ? [task.courseId] : [])) } },
      { code: 1 },
    );
    const code = new Map(courses.map((course) => [String(course._id), course.code]));
    const user = await UserModel.findById(userId, { preferences: 1 }).lean();
    if (!user || !wantsNotification('task.due_soon', user.preferences.notifications)) return;
    const when = deliverAt(now, user.preferences.notifications, user.preferences.timeZone);
    for (const task of due) {
      const taskId = String(task._id);
      try {
        // One reminder per person and task, even when two requests arrive together: the
        // database refuses a second one (see the notification model's unique index).
        await NotificationModel.updateOne(
          { userId: user._id, type: 'task.due_soon', 'params.taskId': taskId },
          {
            $setOnInsert: {
              params: {
                taskId,
                title: task.title,
                course: task.courseId ? (code.get(String(task.courseId)) ?? null) : null,
                dueAt: task.dueAt.toISOString(),
              },
              link: `/tasks/${taskId}`,
              deliverAt: when,
              readAt: null,
              emailedAt: null,
            },
          },
          { upsert: true },
        );
      } catch (error) {
        if ((error as { code?: number }).code !== DUPLICATE_KEY) throw error;
      }
    }
  }

  /**
   * E-mails each person who asked for e-mail updates their new, unread notifications in one
   * message, but never during their quiet hours or focus mode.
   */
  async sendEmailDigests(): Promise<number> {
    if (!this.mailer) return 0;
    const now = this.now();
    const users = await UserModel.find(
      { 'preferences.notifications.email': true },
      { name: 1, email: 1, preferences: 1 },
    );
    let sent = 0;
    for (const user of users) {
      const preferences = user.preferences.notifications;
      const quiet = deliveryTime(now, preferences.quietHours, user.preferences.timeZone).getTime();
      if (quiet !== now.getTime() || isFocusing(preferences, now)) continue;
      await this.remindDueSoon(String(user._id));
      const items = await NotificationModel.find({
        userId: user._id,
        readAt: null,
        emailedAt: null,
        deliverAt: { $lte: now },
      }).sort({ deliverAt: -1 });
      if (items.length === 0) continue;
      try {
        await this.mailer.send(
          renderDigest({
            to: user.email,
            name: user.name,
            language: user.preferences.language,
            appUrl: this.appUrl,
            items: items.map((item) => ({ type: item.type, params: item.params, link: item.link })),
          }),
        );
        await NotificationModel.updateMany(
          { _id: { $in: items.map((item) => item._id) } },
          { emailedAt: now },
        );
        sent += 1;
      } catch (error) {
        this.logger?.error({ err: error }, 'Could not send a notification digest');
      }
    }
    return sent;
  }
}
