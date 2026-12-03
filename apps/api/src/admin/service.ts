import {
  ADMIN_PAGE_SIZE,
  type AdminClass,
  type AdminClassesQuery,
  type AdminClassUpdate,
  type AdminOverview,
  type AdminPage,
  type AdminUser,
  type AdminUsersQuery,
  type AdminUserUpdate,
} from '@sabaq/shared';
import { type HydratedDocument, isValidObjectId, type Types } from 'mongoose';
import type { Logger } from 'pino';
import {
  AnnouncementModel,
  ClassModel,
  MembershipModel,
  SessionModel,
  StudyGroupModel,
  TaskModel,
  UserModel,
} from '../db/models/index.js';
import type { ClassRecord } from '../db/models/class.js';
import type { UserRecord } from '../db/models/user.js';
import { AppError } from '../lib/errors.js';

type UserDocument = HydratedDocument<UserRecord>;
type ClassDocument = HydratedDocument<ClassRecord>;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const words = (query: string) => new RegExp(escapeRegExp(query), 'i');

const notFound = (what: string) => new AppError('not_found', `That ${what} does not exist.`);

/**
 * The admin console: platform figures, accounts and classes. Every action is checked against
 * the signed-in admin again here, recorded in the log, and refuses changes that would lock
 * everybody out (the last admin) or that an admin should not make to their own account.
 */
export class AdminService {
  private readonly logger: Logger;
  private readonly now: () => Date;

  constructor({ logger, now = () => new Date() }: { logger: Logger; now?: () => Date }) {
    this.logger = logger;
    this.now = now;
  }

  /** Whether the person is an admin who is not suspended. */
  async isAdmin(userId: string): Promise<boolean> {
    return Boolean(
      await UserModel.exists({ _id: userId, platformRole: 'admin', suspendedAt: null }),
    );
  }

  async overview(): Promise<AdminOverview> {
    const weekAgo = new Date(this.now().getTime() - WEEK_MS);
    const [
      total,
      verified,
      admins,
      suspended,
      newThisWeek,
      activeThisWeek,
      classes,
      archived,
      announcements,
      tasks,
      groups,
    ] = await Promise.all([
      UserModel.countDocuments(),
      UserModel.countDocuments({ emailVerified: true }),
      UserModel.countDocuments({ platformRole: 'admin' }),
      UserModel.countDocuments({ suspendedAt: { $ne: null } }),
      UserModel.countDocuments({ createdAt: { $gte: weekAgo } }),
      UserModel.countDocuments({ lastLoginAt: { $gte: weekAgo } }),
      ClassModel.countDocuments(),
      ClassModel.countDocuments({ archivedAt: { $ne: null } }),
      AnnouncementModel.countDocuments(),
      TaskModel.countDocuments(),
      StudyGroupModel.countDocuments(),
    ]);
    return {
      users: { total, verified, admins, suspended, newThisWeek, activeThisWeek },
      classes: { total: classes, archived },
      announcements,
      tasks,
      groups,
    };
  }

  async users({ q, role, status, page }: AdminUsersQuery): Promise<AdminPage<AdminUser>> {
    const filter = {
      ...(q && { $or: [{ name: words(q) }, { email: words(q) }, { studentId: words(q) }] }),
      ...(role && { platformRole: role }),
      ...(status === 'active' && { suspendedAt: null }),
      ...(status === 'suspended' && { suspendedAt: { $ne: null } }),
    };
    const [total, users] = await Promise.all([
      UserModel.countDocuments(filter),
      UserModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * ADMIN_PAGE_SIZE)
        .limit(ADMIN_PAGE_SIZE),
    ]);
    return {
      items: await this.describeUsers(users),
      total,
      page,
      pageSize: ADMIN_PAGE_SIZE,
    };
  }

  async updateUser(adminId: string, userId: string, update: AdminUserUpdate): Promise<AdminUser> {
    if (!isValidObjectId(userId)) throw notFound('account');
    if (userId === adminId) {
      throw new AppError(
        'forbidden',
        'You cannot change your own role or suspend yourself. Ask another admin.',
      );
    }
    const user = await UserModel.findById(userId);
    if (!user) throw notFound('account');

    const losesAdmin =
      user.platformRole === 'admin' &&
      (update.platformRole === 'user' || update.suspended === true);
    if (losesAdmin) {
      const others = await UserModel.countDocuments({
        _id: { $ne: user._id },
        platformRole: 'admin',
        suspendedAt: null,
      });
      if (others === 0) {
        throw new AppError('last_admin', 'Sabaq needs at least one active admin.');
      }
    }

    if (update.platformRole !== undefined) user.platformRole = update.platformRole;
    if (update.suspended === true && !user.suspendedAt) user.suspendedAt = this.now();
    if (update.suspended === false) user.suspendedAt = null;
    await user.save();
    if (update.suspended === true) {
      // Suspension takes effect at once, on every device.
      await SessionModel.updateMany(
        { userId: user._id, revokedAt: null },
        { revokedAt: this.now() },
      );
    }
    this.logger.info({ adminId, userId, change: update }, 'Admin changed an account');
    const [described] = await this.describeUsers([user]);
    return described as AdminUser;
  }

  async classes({ q, status, page }: AdminClassesQuery): Promise<AdminPage<AdminClass>> {
    const filter = {
      ...(q && {
        $or: [{ name: words(q) }, { program: words(q) }, { institution: words(q) }],
      }),
      ...(status === 'active' && { archivedAt: null }),
      ...(status === 'archived' && { archivedAt: { $ne: null } }),
    };
    const [total, classes] = await Promise.all([
      ClassModel.countDocuments(filter),
      ClassModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * ADMIN_PAGE_SIZE)
        .limit(ADMIN_PAGE_SIZE),
    ]);
    return {
      items: await this.describeClasses(classes),
      total,
      page,
      pageSize: ADMIN_PAGE_SIZE,
    };
  }

  async updateClass(
    adminId: string,
    classId: string,
    { archived }: AdminClassUpdate,
  ): Promise<AdminClass> {
    if (!isValidObjectId(classId)) throw notFound('class');
    const cls = await ClassModel.findById(classId);
    if (!cls) throw notFound('class');
    if (archived && !cls.archivedAt) cls.archivedAt = this.now();
    if (!archived) cls.archivedAt = null;
    await cls.save();
    this.logger.info({ adminId, classId, archived }, 'Admin changed a class');
    const [described] = await this.describeClasses([cls]);
    return described as AdminClass;
  }

  private async describeUsers(users: UserDocument[]): Promise<AdminUser[]> {
    const counts = await this.classCounts(users.map((user) => user._id));
    return users.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      platformRole: user.platformRole,
      suspendedAt: user.suspendedAt?.toISOString() ?? null,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
      classCount: counts.get(String(user._id)) ?? 0,
    }));
  }

  private async describeClasses(classes: ClassDocument[]): Promise<AdminClass[]> {
    const memberships = await MembershipModel.find({
      classId: { $in: classes.map((item) => item._id) },
    });
    const managerIds = memberships
      .filter((item) => item.role !== 'student')
      .map((item) => item.userId);
    const names = new Map(
      (await UserModel.find({ _id: { $in: managerIds } }, { name: 1 })).map((user) => [
        String(user._id),
        user.name,
      ]),
    );
    return classes.map((item) => {
      const members = memberships.filter((m) => String(m.classId) === String(item._id));
      return {
        id: String(item._id),
        name: item.name,
        section: item.section,
        program: item.program,
        term: item.term,
        institution: item.institution,
        memberCount: members.length,
        managers: members
          .filter((m) => m.role !== 'student')
          .map((m) => names.get(String(m.userId)))
          .filter((name): name is string => name !== undefined)
          .sort((a, b) => a.localeCompare(b)),
        archivedAt: item.archivedAt?.toISOString() ?? null,
        createdAt: item.createdAt.toISOString(),
      };
    });
  }

  private async classCounts(userIds: Types.ObjectId[]): Promise<Map<string, number>> {
    const rows = await MembershipModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { userId: { $in: userIds } } },
      { $group: { _id: '$userId', count: { $sum: 1 } } },
    ]);
    return new Map(rows.map((row) => [String(row._id), row.count]));
  }
}
