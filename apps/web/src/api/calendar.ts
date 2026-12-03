import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';

/** The person's private calendar address, or `null` while calendar export is off. */
export interface CalendarAddress {
  url: string | null;
}

const KEY = ['account', 'calendar'] as const;

export const useCalendarAddress = () =>
  useQuery({ queryKey: KEY, queryFn: () => api<CalendarAddress>('/account/calendar') });

/** Creates the address, or replaces it so the old one stops working. */
export function useRenewCalendar() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api<CalendarAddress>('/account/calendar', { method: 'POST' }),
    onSuccess: (data) => client.setQueryData(KEY, data),
  });
}

export function useTurnOffCalendar() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api<undefined>('/account/calendar', { method: 'DELETE' }),
    onSuccess: () => client.setQueryData<CalendarAddress>(KEY, { url: null }),
  });
}
