import {
  addDays,
  type CreateStudySlotInput,
  type PlannerQuery,
  type StudySlot,
  type UpdateStudySlotInput,
  zonedDateTime,
} from '@sabaq/shared';
import { type HydratedDocument, isValidObjectId, Types } from 'mongoose';
import {
  ClassModel,
  MembershipModel,
  StudySlotModel,
  type StudySlotRecord,
  TaskModel,
  UserModel,
} from '../db/models/index.js';
import { AppError } from '../lib/errors.js';

type SlotDocument = HydratedDocument<StudySlotRecord>;

const notFound = () =>
  new AppError('not_found', 'This study slot does not exist, or it is not yours.');
const invalidTask = () =>
  new AppError('validation_failed', 'Some fields are not valid.', {
    issues: [{ path: 'taskId', code: 'not_found', message: 'This task is not one of yours.' }],
  });
const invalidTimes = () =>
  new AppError('validation_failed', 'Some fields are not valid.', {
    issues: [
      {
        path: 'end',
        code: 'custom',
        message: 'A study slot must end after it starts and last at most 12 hours',
      },
    ],
  });

export function serializeSlot(slot: SlotDocument): StudySlot {
  return {
    id: String(slot._id),
    taskId: slot.taskId ? String(slot.taskId) : null,
    title: slot.title,
    start: slot.start.toISOString(),
    end: slot.end.toISOString(),
    createdAt: slot.createdAt.toISOString(),
  };
}

/** A person's study planner: blocks of time they reserve, each optionally for one task. */
export class PlannerService {
  /** Slots that touch the days from `from` to `to` in the person's time zone. */
  async list(userId: string, { from, to }: PlannerQuery): Promise<StudySlot[]> {
    const user = await UserModel.findById(userId, { preferences: 1 });
    if (!user) {
      throw new AppError('session_expired', 'Your session has ended. Please sign in again.');
    }
    const timeZone = user.preferences.timeZone;
    const start = zonedDateTime(from, '00:00', timeZone);
    const end = zonedDateTime(addDays(to, 1), '00:00', timeZone);
    const slots = await StudySlotModel.find({
      userId,
      start: { $lt: end },
      end: { $gt: start },
    }).sort({ start: 1 });
    return slots.map(serializeSlot);
  }

  async create(userId: string, input: CreateStudySlotInput): Promise<StudySlot> {
    await this.checkTask(userId, input.taskId);
    const slot = await StudySlotModel.create({
      userId: new Types.ObjectId(userId),
      taskId: input.taskId ? new Types.ObjectId(input.taskId) : null,
      title: input.title,
      start: new Date(input.start),
      end: new Date(input.end),
    });
    return serializeSlot(slot);
  }

  async update(userId: string, id: string, input: UpdateStudySlotInput): Promise<StudySlot> {
    const slot = await this.own(userId, id);
    if (input.taskId !== undefined) await this.checkTask(userId, input.taskId);
    slot.set({
      ...(input.title !== undefined && { title: input.title }),
      ...(input.start !== undefined && { start: new Date(input.start) }),
      ...(input.end !== undefined && { end: new Date(input.end) }),
      ...(input.taskId !== undefined && {
        taskId: input.taskId ? new Types.ObjectId(input.taskId) : null,
      }),
    });
    // Moving only one end can still make the slot invalid.
    const length = slot.end.getTime() - slot.start.getTime();
    if (!(length > 0 && length <= 12 * 3_600_000)) throw invalidTimes();
    await slot.save();
    return serializeSlot(slot);
  }

  async remove(userId: string, id: string): Promise<void> {
    const slot = await this.own(userId, id);
    await StudySlotModel.deleteOne({ _id: slot._id });
  }

  private async own(userId: string, id: string): Promise<SlotDocument> {
    const slot = isValidObjectId(id) ? await StudySlotModel.findById(id) : null;
    if (!slot || String(slot.userId) !== userId) throw notFound();
    return slot;
  }

  /** A slot may be linked to the person's own task or a task of one of their classes. */
  private async checkTask(userId: string, taskId: string | null): Promise<void> {
    if (taskId === null) return;
    const task = isValidObjectId(taskId) ? await TaskModel.findById(taskId) : null;
    if (!task) throw invalidTask();
    if (task.ownerId) {
      if (String(task.ownerId) !== userId) throw invalidTask();
      return;
    }
    const member =
      task.classId &&
      (await MembershipModel.exists({ classId: task.classId, userId })) &&
      (await ClassModel.exists({ _id: task.classId, archivedAt: null }));
    if (!member) throw invalidTask();
  }
}
