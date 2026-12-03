import type {
  AdminClass,
  AdminClassesQuery,
  AdminOverview,
  AdminPage,
  AdminUser,
  AdminUsersQuery,
  AdminUserUpdate,
} from '@sabaq/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';

const adminKeys = {
  all: ['admin'] as const,
  overview: ['admin', 'overview'] as const,
  users: (query: AdminUsersQuery) => ['admin', 'users', query] as const,
  classes: (query: AdminClassesQuery) => ['admin', 'classes', query] as const,
};

/** The query string for a list, leaving out empty filters. */
const search = (query: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
};

export const useAdminOverview = () =>
  useQuery({ queryKey: adminKeys.overview, queryFn: () => api<AdminOverview>('/admin/overview') });

/** One page of accounts; the previous page stays on screen while the next one loads. */
export const useAdminUsers = (query: AdminUsersQuery) =>
  useQuery({
    queryKey: adminKeys.users(query),
    queryFn: () => api<AdminPage<AdminUser>>(`/admin/users${search(query)}`),
    placeholderData: keepPreviousData,
  });

export const useAdminClasses = (query: AdminClassesQuery) =>
  useQuery({
    queryKey: adminKeys.classes(query),
    queryFn: () => api<AdminPage<AdminClass>>(`/admin/classes${search(query)}`),
    placeholderData: keepPreviousData,
  });

export function useUpdateAdminUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, update }: { id: string; update: AdminUserUpdate }) =>
      api<AdminUser>(`/admin/users/${id}`, { method: 'PATCH', body: update }),
    onSuccess: () => client.invalidateQueries({ queryKey: adminKeys.all }),
  });
}

export function useUpdateAdminClass() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      api<AdminClass>(`/admin/classes/${id}`, { method: 'PATCH', body: { archived } }),
    onSuccess: () => client.invalidateQueries({ queryKey: adminKeys.all }),
  });
}
