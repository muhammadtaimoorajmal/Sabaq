import type { SearchResults } from '@sabaq/shared';
import { Types } from 'mongoose';
import {
  AnnouncementModel,
  ClassModel,
  CourseModel,
  MembershipModel,
  StudyGroupModel,
  TaskModel,
} from '../db/models/index.js';

/** Results of each kind. */
export const SEARCH_LIMIT = 5;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A name from a lookup table, or `null` for an id it does not hold (or no id at all). */
const lookup = (table: Map<string, string>, id: unknown) => table.get(String(id)) ?? null;

/**
 * Searches what a person can already see: their personal tasks, and the tasks, announcements,
 * courses and study groups of their classes. Capital letters do not matter.
 */
export class SearchService {
  async search(userId: string, query: string): Promise<SearchResults> {
    const words = new RegExp(escapeRegExp(query.trim()), 'i');
    const memberships = await MembershipModel.find({ userId }, { classId: 1 });
    const classes = await ClassModel.find({
      _id: { $in: memberships.map((item) => item.classId) },
      archivedAt: null,
    });
    const classIds = classes.map((item) => item._id);
    const className = new Map(classes.map((item) => [String(item._id), item.name]));
    const [courses, tasks, announcements, groups] = await Promise.all([
      CourseModel.find({ classId: { $in: classIds } }),
      TaskModel.find({
        $and: [
          { $or: [{ classId: { $in: classIds } }, { ownerId: new Types.ObjectId(userId) }] },
          { $or: [{ title: words }, { description: words }] },
        ],
      })
        .sort({ dueAt: -1 })
        .limit(SEARCH_LIMIT),
      AnnouncementModel.find({
        classId: { $in: classIds },
        $or: [{ title: words }, { body: words }],
      })
        .sort({ createdAt: -1 })
        .limit(SEARCH_LIMIT),
      StudyGroupModel.find({
        classId: { $in: classIds },
        $or: [{ name: words }, { topic: words }],
      }).limit(SEARCH_LIMIT),
    ]);
    const code = new Map(courses.map((course) => [String(course._id), course.code]));

    return {
      tasks: tasks.map((task) => ({
        id: String(task._id),
        title: task.title,
        detail: lookup(code, task.courseId),
        link: `/tasks/${String(task._id)}`,
      })),
      announcements: announcements.map((item) => ({
        id: String(item._id),
        title: item.title,
        detail: lookup(className, item.classId),
        link: `/classes/${String(item.classId)}?tab=announcements&announcement=${String(item._id)}`,
      })),
      classes: classes
        .filter((item) => words.test(item.name))
        .slice(0, SEARCH_LIMIT)
        .map((item) => ({
          id: String(item._id),
          title: item.name,
          detail: item.term,
          link: `/classes/${String(item._id)}`,
        })),
      courses: courses
        .filter((course) => words.test(course.code) || words.test(course.title))
        .slice(0, SEARCH_LIMIT)
        .map((course) => ({
          id: String(course._id),
          title: `${course.code} · ${course.title}`,
          detail: lookup(className, course.classId),
          link: `/classes/${String(course.classId)}?tab=courses`,
        })),
      groups: groups.map((group) => ({
        id: String(group._id),
        title: group.name,
        detail: lookup(code, group.courseId),
        link: `/groups/${String(group._id)}`,
      })),
    };
  }
}
