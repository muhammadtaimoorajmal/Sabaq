import { z } from 'zod';
import { idSchema, isoDateTimeSchema } from './common.js';

export const NOTIFICATION_TYPES = [
  'announcement.created',
  'announcement.updated',
  'task.due_soon',
  'task.changed',
  'study_group.join_requested',
  'study_group.join_approved',
  'class.role_changed',
] as const;
export const notificationTypeSchema = z.enum(NOTIFICATION_TYPES);
export type NotificationType = z.infer<typeof notificationTypeSchema>;

/**
 * Notifications store a type and parameters rather than text, so they are rendered in the
 * reader's language. `link` always points to the source, so every notification is actionable.
 */
export const notificationSchema = z.object({
  id: idSchema,
  type: notificationTypeSchema,
  params: z.record(z.string(), z.union([z.string(), z.number(), z.null()])),
  link: z.string().startsWith('/'),
  createdAt: isoDateTimeSchema,
  /** Held back until this moment by quiet hours or digest settings. */
  deliverAt: isoDateTimeSchema,
  readAt: isoDateTimeSchema.nullable(),
});
export type Notification = z.infer<typeof notificationSchema>;

/** A page of delivered notifications, newest first. */
export const notificationPageSchema = z.object({
  items: z.array(notificationSchema),
  /** Pass as `before` for the next page; `null` when there are no more. */
  nextBefore: isoDateTimeSchema.nullable(),
});
export type NotificationPage = z.infer<typeof notificationPageSchema>;

export const notificationFeedQuerySchema = z.object({
  before: isoDateTimeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type NotificationFeedQuery = z.infer<typeof notificationFeedQuerySchema>;

/** Notifications to mark as read; without `ids`, all of them. */
export const markNotificationsReadInputSchema = z.object({
  ids: z.array(idSchema).min(1).max(100).optional(),
});
export type MarkNotificationsReadInput = z.infer<typeof markNotificationsReadInputSchema>;

export const notificationCountSchema = z.object({ unread: z.number().int().min(0) });
