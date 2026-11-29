import { z } from 'zod';
import { dayKeySchema, idSchema, isoDateTimeSchema, shortText } from './common.js';

const MAX_SLOT_HOURS = 12;

/** A block of time a student reserves to work on a task (or anything else). */
const slotFields = {
  taskId: idSchema.nullable().default(null),
  title: shortText(140),
  start: isoDateTimeSchema,
  end: isoDateTimeSchema,
};

const validSlot = <T extends { start: string; end: string }>(slot: T) => {
  const duration = new Date(slot.end).getTime() - new Date(slot.start).getTime();
  return duration > 0 && duration <= MAX_SLOT_HOURS * 3_600_000;
};
const slotError = {
  error: `A study slot must end after it starts and last at most ${MAX_SLOT_HOURS} hours`,
  path: ['end'],
};

export const studySlotSchema = z
  .object({ id: idSchema, ...slotFields, createdAt: isoDateTimeSchema })
  .refine(validSlot, slotError);
export type StudySlot = z.infer<typeof studySlotSchema>;

export const createStudySlotInputSchema = z.object(slotFields).refine(validSlot, slotError);
export type CreateStudySlotInput = z.infer<typeof createStudySlotInputSchema>;

/** Changes to a slot: move it, resize it, rename it or link it to another task. */
export const updateStudySlotInputSchema = z
  .object(slotFields)
  .partial()
  .refine(
    (slot) => slot.start === undefined || slot.end === undefined || validSlot(slot as never),
    slotError,
  );
export type UpdateStudySlotInput = z.infer<typeof updateStudySlotInputSchema>;

/** The longest range one planner request may cover. */
export const PLANNER_MAX_DAYS = 31;

/** Calendar days in the person's time zone, inclusive. */
export const plannerQuerySchema = z
  .object({ from: dayKeySchema, to: dayKeySchema })
  .refine(({ from, to }) => to >= from, { path: ['to'], message: 'End before start' })
  .refine(
    ({ from, to }) =>
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 <
      PLANNER_MAX_DAYS,
    { path: ['to'], message: `At most ${PLANNER_MAX_DAYS} days` },
  );
export type PlannerQuery = z.infer<typeof plannerQuerySchema>;
