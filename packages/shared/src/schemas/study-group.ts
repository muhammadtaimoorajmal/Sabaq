import { z } from 'zod';
import {
  dayOfWeekSchema,
  idSchema,
  isoDateTimeSchema,
  longText,
  shortText,
  timeOfDaySchema,
  webUrlSchema,
} from './common.js';
import { courseSummarySchema } from './agenda.js';
import { courseSessionSchema, SESSION_KINDS } from './course.js';
import { userSummarySchema } from './user.js';

export const meetingPlaceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('in_person'), location: shortText(120) }),
  z.object({ kind: z.literal('online'), url: webUrlSchema }),
]);

const groupFields = {
  courseId: idSchema,
  name: shortText(80),
  topic: longText(500).default(''),
  capacity: z.number().int().min(2).max(50).default(6),
  place: meetingPlaceSchema,
  /** Regular meeting times; reuses the weekly session shape from courses. */
  meetings: z.array(courseSessionSchema).max(7).default([]),
  /** When false, people must request to join and the owner approves. */
  openToJoin: z.boolean().default(true),
};

export const studyGroupSchema = z.object({
  id: idSchema,
  classId: idSchema,
  owner: userSummarySchema,
  members: z.array(userSummarySchema),
  ...groupFields,
  createdAt: isoDateTimeSchema,
});
export type StudyGroup = z.infer<typeof studyGroupSchema>;

export const createStudyGroupInputSchema = z.object(groupFields);
export type CreateStudyGroupInput = z.infer<typeof createStudyGroupInputSchema>;

export const JOIN_REQUEST_STATUSES = ['pending', 'approved', 'declined'] as const;

export const joinRequestSchema = z.object({
  id: idSchema,
  groupId: idSchema,
  user: userSummarySchema,
  message: longText(300),
  status: z.enum(JOIN_REQUEST_STATUSES),
  createdAt: isoDateTimeSchema,
});
export type JoinRequest = z.infer<typeof joinRequestSchema>;

/** Changes to a group by its organiser. The course cannot change. */
export const updateStudyGroupInputSchema = z
  .object({
    name: groupFields.name,
    topic: longText(500),
    capacity: z.number().int().min(2).max(50),
    place: meetingPlaceSchema,
    meetings: z.array(courseSessionSchema).max(7),
    openToJoin: z.boolean(),
  })
  .partial();
export type UpdateStudyGroupInput = z.infer<typeof updateStudyGroupInputSchema>;

export const joinStudyGroupInputSchema = z.object({ message: longText(300).default('') });
export type JoinStudyGroupInput = z.infer<typeof joinStudyGroupInputSchema>;

export const decideJoinRequestInputSchema = z.object({
  decision: z.enum(['approved', 'declined']),
});
export type DecideJoinRequestInput = z.infer<typeof decideJoinRequestInputSchema>;

export const GROUP_ROLES = ['owner', 'member', 'pending', 'none'] as const;

/** A commitment that a group's meeting overlaps, such as "CS-341 lecture" or another group. */
export const groupClashSchema = z.object({
  dayOfWeek: dayOfWeekSchema,
  start: timeOfDaySchema,
  end: timeOfDaySchema,
  /** A course code, or another group's name. */
  label: z.string(),
  /** The kind of class session, translated by the interface; `null` for another group. */
  kind: z.enum(SESSION_KINDS).nullable(),
});

/** A group as one person sees it: their part in it and how well it fits their timetable. */
export const studyGroupForUserSchema = studyGroupSchema.extend({
  course: courseSummarySchema,
  className: z.string(),
  role: z.enum(GROUP_ROLES),
  memberCount: z.number().int().min(0),
  /** Join requests waiting for the organiser (0 for everyone else). */
  pendingRequests: z.number().int().min(0),
  fit: z.object({
    score: z.number().min(0).max(1),
    clashes: z.array(groupClashSchema),
    unscheduled: z.boolean(),
  }),
});
export type StudyGroupForUser = z.infer<typeof studyGroupForUserSchema>;

/** One group in full: for its organiser, the requests to decide. */
export const studyGroupDetailSchema = studyGroupForUserSchema.extend({
  requests: z.array(joinRequestSchema),
});
export type StudyGroupDetail = z.infer<typeof studyGroupDetailSchema>;
