import { describe, expect, it } from 'vitest';
import {
  adminClassesQuerySchema,
  adminPageSchema,
  adminUserSchema,
  adminUsersQuerySchema,
  adminUserUpdateSchema,
} from './admin.js';

describe('admin contracts', () => {
  it('read list queries from the address, with defaults', () => {
    expect(adminUsersQuerySchema.parse({})).toEqual({ q: '', page: 1 });
    expect(
      adminUsersQuerySchema.parse({ q: '  zara ', role: 'admin', status: 'suspended', page: '3' }),
    ).toEqual({ q: 'zara', role: 'admin', status: 'suspended', page: 3 });
    expect(adminUsersQuerySchema.safeParse({ page: '0' }).success).toBe(false);
    expect(adminClassesQuerySchema.parse({ status: 'archived' })).toEqual({
      q: '',
      status: 'archived',
      page: 1,
    });
  });

  it('need something to change on an account', () => {
    expect(adminUserUpdateSchema.safeParse({}).success).toBe(false);
    expect(adminUserUpdateSchema.parse({ suspended: true })).toEqual({ suspended: true });
    expect(adminUserUpdateSchema.parse({ platformRole: 'admin' })).toEqual({
      platformRole: 'admin',
    });
  });

  it('describe a page of results', () => {
    const user = {
      id: '6741f0c2a1b2c3d4e5f60718',
      name: 'Zara Ahmed',
      email: 'zara@example.com',
      emailVerified: true,
      platformRole: 'user',
      suspendedAt: null,
      lastLoginAt: null,
      createdAt: '2026-11-01T09:00:00.000Z',
      classCount: 2,
    };
    expect(
      adminPageSchema(adminUserSchema).parse({ items: [user], total: 1, page: 1, pageSize: 25 })
        .items,
    ).toEqual([user]);
  });
});
