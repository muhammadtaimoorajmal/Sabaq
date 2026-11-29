import {
  can,
  type CreateStudyGroupInput,
  type DecideJoinRequestInput,
  deliveryTime,
  groupFit,
  type JoinRequest,
  type JoinStudyGroupInput,
  type NotificationType,
  rankGroups,
  type StudyGroupDetail,
  type StudyGroupForUser,
  type UpdateStudyGroupInput,
  type UserSummary,
} from '@sabaq/shared';
import { type HydratedDocument, isValidObjectId, Types } from 'mongoose';
import type { ClassService } from '../classes/service.js';
import {
  ClassModel,
  CourseModel,
  JoinRequestModel,
  MembershipModel,
  NotificationModel,
  StudyGroupModel,
  type StudyGroupRecord,
  UserModel,
} from '../db/models/index.js';
import { AppError } from '../lib/errors.js';

type GroupDocument = HydratedDocument<StudyGroupRecord>;

const notFound = () =>
  new AppError('not_found', 'This study group does not exist, or you cannot see it.');
const ownerOnly = () => new AppError('forbidden', 'Only the organiser can do this.');
const full = () => new AppError('group_full', 'This group is full.');

const groupLink = (id: string) => `/groups/${id}`;

function placeOf(input: CreateStudyGroupInput['place']) {
  return input.kind === 'in_person'
    ? { kind: 'in_person' as const, location: input.location, url: null }
    : { kind: 'online' as const, location: null, url: input.url };
}

/** Study groups: formed by students of a class around one of its courses. */
export class GroupService {
  private readonly now: () => Date;

  constructor(
    private readonly classes: ClassService,
    { now = () => new Date() }: { now?: () => Date } = {},
  ) {
    this.now = now;
  }

  /** Every group of a class (optionally one course), best fit first. */
  async list(
    userId: string,
    classId: string,
    { courseId }: { courseId?: string } = {},
  ): Promise<StudyGroupForUser[]> {
    const access = await this.classes.access(userId, classId);
    const groups = await StudyGroupModel.find({
      classId: access.classDoc._id,
      ...(courseId && isValidObjectId(courseId) && { courseId }),
    }).sort({ createdAt: -1 });
    return rankGroups(await this.serializeMany(userId, groups));
  }

  /** The groups a person belongs to, in all their classes. */
  async mine(userId: string): Promise<StudyGroupForUser[]> {
    const memberships = await MembershipModel.find({ userId }, { classId: 1 });
    const groups = await StudyGroupModel.find({
      memberIds: new Types.ObjectId(userId),
      classId: { $in: memberships.map((item) => item.classId) },
    }).sort({ createdAt: -1 });
    return this.serializeMany(userId, groups);
  }

  async create(
    userId: string,
    classId: string,
    input: CreateStudyGroupInput,
  ): Promise<StudyGroupDetail> {
    const access = await this.classes.access(userId, classId);
    if (!can(access.actor, 'study_group.create')) {
      throw new AppError('forbidden', 'You cannot start study groups in this class.');
    }
    const course = isValidObjectId(input.courseId)
      ? await CourseModel.exists({ _id: input.courseId, classId: access.classDoc._id })
      : null;
    if (!course) {
      throw new AppError('validation_failed', 'Some fields are not valid.', {
        issues: [
          { path: 'courseId', code: 'not_found', message: 'This course is not part of the class.' },
        ],
      });
    }
    const me = new Types.ObjectId(userId);
    const group = await StudyGroupModel.create({
      classId: access.classDoc._id,
      courseId: new Types.ObjectId(input.courseId),
      ownerId: me,
      memberIds: [me],
      name: input.name,
      topic: input.topic,
      capacity: input.capacity,
      place: placeOf(input.place),
      meetings: input.meetings,
      openToJoin: input.openToJoin,
    });
    return this.detail(userId, group);
  }

  async get(userId: string, id: string): Promise<StudyGroupDetail> {
    return this.detail(userId, await this.visible(userId, id));
  }

  async update(
    userId: string,
    id: string,
    input: UpdateStudyGroupInput,
  ): Promise<StudyGroupDetail> {
    const group = await this.owned(userId, id);
    if (input.capacity !== undefined && input.capacity < group.memberIds.length) {
      throw new AppError('validation_failed', 'Some fields are not valid.', {
        issues: [
          {
            path: 'capacity',
            code: 'too_small',
            message: 'The group already has more members than that.',
          },
        ],
      });
    }
    group.set({
      ...input,
      ...(input.place && { place: placeOf(input.place) }),
    });
    await group.save();
    return this.detail(userId, group);
  }

  async remove(userId: string, id: string): Promise<void> {
    const group = await this.owned(userId, id);
    await Promise.all([
      StudyGroupModel.deleteOne({ _id: group._id }),
      JoinRequestModel.deleteMany({ groupId: group._id }),
    ]);
  }

  /**
   * Joins an open group at once, or asks the organiser of a closed one. Asking again while a
   * request is waiting changes nothing.
   */
  async join(userId: string, id: string, input: JoinStudyGroupInput): Promise<StudyGroupDetail> {
    const group = await this.visible(userId, id);
    const me = new Types.ObjectId(userId);
    if (group.memberIds.some((member) => member.equals(me))) {
      throw new AppError('conflict', 'You are already in this group.');
    }
    if (group.memberIds.length >= group.capacity) throw full();
    if (group.openToJoin) {
      group.memberIds.push(me);
      await group.save();
      await JoinRequestModel.updateMany(
        { groupId: group._id, userId: me, status: 'pending' },
        { status: 'approved', decidedAt: this.now() },
      );
      return this.detail(userId, group);
    }
    const waiting = await JoinRequestModel.exists({
      groupId: group._id,
      userId: me,
      status: 'pending',
    });
    if (!waiting) {
      await JoinRequestModel.create({ groupId: group._id, userId: me, message: input.message });
      const requester = await UserModel.findById(userId, { name: 1 });
      await this.notify(group.ownerId, 'study_group.join_requested', group, {
        name: requester?.name ?? '',
      });
    }
    return this.detail(userId, group);
  }

  /** Withdraws one's own waiting request. */
  async cancelRequest(userId: string, id: string): Promise<StudyGroupDetail> {
    const group = await this.visible(userId, id);
    await JoinRequestModel.deleteMany({ groupId: group._id, userId, status: 'pending' });
    return this.detail(userId, group);
  }

  async decide(
    userId: string,
    id: string,
    requestId: string,
    { decision }: DecideJoinRequestInput,
  ): Promise<StudyGroupDetail> {
    const group = await this.owned(userId, id);
    const request = isValidObjectId(requestId)
      ? await JoinRequestModel.findOne({ _id: requestId, groupId: group._id, status: 'pending' })
      : null;
    if (!request) throw new AppError('not_found', 'This request has already been answered.');
    if (decision === 'approved') {
      if (group.memberIds.length >= group.capacity) throw full();
      if (!group.memberIds.some((member) => member.equals(request.userId))) {
        group.memberIds.push(request.userId);
        await group.save();
      }
      await this.notify(request.userId, 'study_group.join_approved', group, {});
    }
    request.set({ status: decision, decidedAt: this.now() });
    await request.save();
    return this.detail(userId, group);
  }

  /**
   * Leaves a group. When the organiser leaves, the longest-standing member takes over; the last
   * member leaving ends the group.
   */
  async leave(userId: string, id: string): Promise<void> {
    const group = await this.visible(userId, id);
    const me = new Types.ObjectId(userId);
    if (!group.memberIds.some((member) => member.equals(me))) {
      throw new AppError('conflict', 'You are not in this group.');
    }
    const rest = group.memberIds.filter((member) => !member.equals(me));
    if (rest.length === 0) {
      await Promise.all([
        StudyGroupModel.deleteOne({ _id: group._id }),
        JoinRequestModel.deleteMany({ groupId: group._id }),
      ]);
      return;
    }
    group.set({
      memberIds: rest,
      ...(group.ownerId.equals(me) && { ownerId: rest[0] }),
    });
    await group.save();
  }

  /** The organiser removes someone from the group. */
  async removeMember(userId: string, id: string, memberId: string): Promise<StudyGroupDetail> {
    const group = await this.owned(userId, id);
    if (memberId === userId) {
      throw new AppError('conflict', 'Leave the group instead of removing yourself.');
    }
    const before = group.memberIds.length;
    group.set({ memberIds: group.memberIds.filter((member) => String(member) !== memberId) });
    if (group.memberIds.length === before) throw notFound();
    await group.save();
    return this.detail(userId, group);
  }

  // ---- Internals --------------------------------------------------------------------------

  /** A group in one of the person's classes; others cannot tell it exists. */
  private async visible(userId: string, id: string): Promise<GroupDocument> {
    const group = isValidObjectId(id) ? await StudyGroupModel.findById(id) : null;
    if (!group) throw notFound();
    const member = await MembershipModel.exists({ classId: group.classId, userId });
    const user = await UserModel.findById(userId, { platformRole: 1 });
    if (!member && user?.platformRole !== 'admin') throw notFound();
    return group;
  }

  private async owned(userId: string, id: string): Promise<GroupDocument> {
    const group = await this.visible(userId, id);
    if (String(group.ownerId) !== userId) throw ownerOnly();
    return group;
  }

  private async notify(
    recipient: Types.ObjectId,
    type: NotificationType,
    group: GroupDocument,
    params: Record<string, string>,
  ) {
    const user = await UserModel.findById(recipient, { preferences: 1 });
    if (!user) return;
    await NotificationModel.create({
      userId: recipient,
      type,
      params: { group: group.name, ...params },
      link: groupLink(String(group._id)),
      deliverAt: deliveryTime(
        this.now(),
        user.preferences.notifications.quietHours,
        user.preferences.timeZone,
      ),
      readAt: null,
    });
  }

  private async detail(userId: string, group: GroupDocument): Promise<StudyGroupDetail> {
    const [item] = await this.serializeMany(userId, [group]);
    const forUser = item as StudyGroupForUser;
    if (forUser.role !== 'owner') return { ...forUser, requests: [] };
    const requests = await JoinRequestModel.find({ groupId: group._id, status: 'pending' }).sort({
      createdAt: 1,
    });
    const people = await this.people(requests.map((request) => request.userId));
    return {
      ...forUser,
      requests: requests.map((request): JoinRequest => ({
        id: String(request._id),
        groupId: String(group._id),
        user: people.get(String(request.userId)) ?? {
          id: String(request.userId),
          name: '',
          avatarUrl: null,
        },
        message: request.message,
        status: request.status,
        createdAt: request.createdAt.toISOString(),
      })),
    };
  }

  private async people(ids: Types.ObjectId[]): Promise<Map<string, UserSummary>> {
    const users = await UserModel.find({ _id: { $in: ids } }, { name: 1, avatarUrl: 1 }).lean();
    return new Map(
      users.map((user) => [
        String(user._id),
        { id: String(user._id), name: user.name, avatarUrl: user.avatarUrl },
      ]),
    );
  }

  /**
   * Groups as this person sees them. Fit compares each group's meetings with the person's class
   * timetable and the other groups they are in.
   */
  private async serializeMany(
    userId: string,
    groups: GroupDocument[],
  ): Promise<StudyGroupForUser[]> {
    if (groups.length === 0) return [];
    const me = new Types.ObjectId(userId);
    const classIds = [...new Set(groups.map((group) => String(group.classId)))];
    const [classes, courses, myGroups, waiting, pendingCounts] = await Promise.all([
      ClassModel.find({ _id: { $in: classIds } }, { name: 1 }),
      CourseModel.find({ classId: { $in: classIds } }),
      StudyGroupModel.find({ memberIds: me, classId: { $in: classIds } }),
      JoinRequestModel.find({
        userId: me,
        status: 'pending',
        groupId: { $in: groups.map((group) => group._id) },
      }),
      JoinRequestModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        {
          $match: {
            status: 'pending',
            groupId: {
              $in: groups.filter((group) => group.ownerId.equals(me)).map((group) => group._id),
            },
          },
        },
        { $group: { _id: '$groupId', count: { $sum: 1 } } },
      ]),
    ]);
    const people = await this.people(
      [...new Set(groups.flatMap((group) => group.memberIds.map(String)))].map(
        (id) => new Types.ObjectId(id),
      ),
    );
    const className = new Map(classes.map((item) => [String(item._id), item.name]));
    const courseOf = new Map(courses.map((course) => [String(course._id), course]));
    const waitingFor = new Set(waiting.map((request) => String(request.groupId)));
    const pendingOf = new Map(pendingCounts.map((item) => [String(item._id), item.count]));

    return groups.map((group) => {
      const id = String(group._id);
      const course = courseOf.get(String(group.courseId));
      // The person's commitments: their class timetable, and their other groups' meetings.
      const busy = [
        ...courses
          .filter((item) => String(item.classId) === String(group.classId))
          .flatMap((item) =>
            item.schedule.map((session) => ({
              dayOfWeek: session.dayOfWeek,
              start: session.start,
              end: session.end,
              label: item.code,
              kind: session.kind,
            })),
          ),
        ...myGroups
          .filter((other) => !other._id.equals(group._id))
          .flatMap((other) =>
            other.meetings.map((meeting) => ({
              dayOfWeek: meeting.dayOfWeek,
              start: meeting.start,
              end: meeting.end,
              label: other.name,
              kind: null,
            })),
          ),
      ];
      const fit = groupFit(group.meetings, busy);
      const member = group.memberIds.some((item) => item.equals(me));
      const summary = (memberId: Types.ObjectId) =>
        people.get(String(memberId)) ?? { id: String(memberId), name: '', avatarUrl: null };
      return {
        id,
        classId: String(group.classId),
        className: className.get(String(group.classId)) ?? '',
        owner: summary(group.ownerId),
        members: group.memberIds.map(summary),
        courseId: String(group.courseId),
        course: course
          ? { id: String(course._id), code: course.code, title: course.title, color: course.color }
          : { id: String(group.courseId), code: '', title: '', color: 'blue' },
        name: group.name,
        topic: group.topic,
        capacity: group.capacity,
        place:
          group.place.kind === 'in_person'
            ? { kind: 'in_person', location: group.place.location ?? '' }
            : { kind: 'online', url: group.place.url ?? '' },
        meetings: group.meetings.map(({ kind, dayOfWeek, start, end, venue }) => ({
          kind,
          dayOfWeek,
          start,
          end,
          venue,
        })),
        openToJoin: group.openToJoin,
        createdAt: group.createdAt.toISOString(),
        role: group.ownerId.equals(me)
          ? 'owner'
          : member
            ? 'member'
            : waitingFor.has(id)
              ? 'pending'
              : 'none',
        memberCount: group.memberIds.length,
        pendingRequests: pendingOf.get(id) ?? 0,
        fit: {
          score: fit.score,
          clashes: fit.clashes,
          unscheduled: fit.unscheduled,
        },
      };
    });
  }
}
