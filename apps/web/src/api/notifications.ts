import type { NotificationPage } from '@sabaq/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';

export const notificationKeys = {
  all: ['notifications'] as const,
  feed: ['notifications', 'feed'] as const,
  unread: ['notifications', 'unread'] as const,
};

/** New notifications are checked for this often while the app is open. */
const REFRESH_MS = 60_000;

/** Delivered notifications, newest first, a page at a time. */
export function useNotifications() {
  return useInfiniteQuery({
    queryKey: notificationKeys.feed,
    queryFn: ({ pageParam }) =>
      api<NotificationPage>(`/notifications${pageParam ? `?before=${pageParam}` : ''}`),
    initialPageParam: '',
    getNextPageParam: (page) => page.nextBefore ?? undefined,
    refetchInterval: REFRESH_MS,
  });
}

export function useNotificationCount(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: () => api<{ unread: number }>('/notifications/unread'),
    refetchInterval: REFRESH_MS,
    enabled,
  });
}

/** Marks some notifications (or, without ids, all of them) as read. */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) =>
      api<{ unread: number }>('/notifications/read', { method: 'POST', body: ids ? { ids } : {} }),
    onSuccess: (count) => {
      queryClient.setQueryData(notificationKeys.unread, count);
      return queryClient.invalidateQueries({ queryKey: notificationKeys.feed });
    },
  });
}
