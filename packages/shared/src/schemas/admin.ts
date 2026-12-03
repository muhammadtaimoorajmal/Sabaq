import { z } from 'zod';
import { idSchema, isoDateTimeSchema } from './common.js';
import { platformRoleSchema } from './user.js';

/** Rows per page in the admin console's lists. */
export const ADMIN_PAGE_SIZE = 25;

const count = z.number().int().nonnegative();

/** `GET /api/admin/overview`: how the platform is being used, at a glance. */
export const adminOverviewSchema = z.object({
  users: z.object({
    total: count,
    verified: count,
    admins: count,
    suspended: count,
    /** Accounts created in the last seven days. */
    newThisWeek: count,
    /** Accounts that signed in during the last seven days. */
    activeThisWeek: count,
  }),
  classes: z.object({ total: count, archived: count }),
  announcements: count,
  tasks: count,
  groups: count,
});
export type AdminOverview = z.infer<typeof adminOverviewSchema>;

const page = z.coerce.number().int().min(1).max(10_000).default(1);
const search = z.string().trim().max(100).default('');

export const adminUsersQuerySchema = z.object({
  q: search,
  role: platformRoleSchema.optional(),
  status: z.enum(['active', 'suspended']).optional(),
  page,
});
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;

/** One account as the admin console lists it: never passwords, tokens or preferences. */
export const adminUserSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  platformRole: platformRoleSchema,
  suspendedAt: isoDateTimeSchema.nullable(),
  lastLoginAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
  /** How many classes the person belongs to. */
  classCount: count,
});
export type AdminUser = z.infer<typeof adminUserSchema>;

/** Changes an admin can make to an account: its platform role, or suspending it. */
export const adminUserUpdateSchema = z
  .object({ platformRole: platformRoleSchema.optional(), suspended: z.boolean().optional() })
  .refine((update) => update.platformRole !== undefined || update.suspended !== undefined, {
    message: 'Nothing to change',
  });
export type AdminUserUpdate = z.infer<typeof adminUserUpdateSchema>;

export const adminClassesQuerySchema = z.object({
  q: search,
  status: z.enum(['active', 'archived']).optional(),
  page,
});
export type AdminClassesQuery = z.infer<typeof adminClassesQuerySchema>;

export const adminClassSchema = z.object({
  id: idSchema,
  name: z.string(),
  section: z.string().nullable(),
  program: z.string(),
  term: z.string(),
  institution: z.string().nullable(),
  memberCount: count,
  /** Names of the instructors and class representatives. */
  managers: z.array(z.string()),
  archivedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type AdminClass = z.infer<typeof adminClassSchema>;

export const adminClassUpdateSchema = z.object({ archived: z.boolean() });
export type AdminClassUpdate = z.infer<typeof adminClassUpdateSchema>;

/** A page of results with the total, so the console can say "26–50 of 112". */
export const adminPageSchema = <Item extends z.ZodType>(item: Item) =>
  z.object({
    items: z.array(item),
    total: count,
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
  });
export interface AdminPage<Item> {
  items: Item[];
  total: number;
  page: number;
  pageSize: number;
}
