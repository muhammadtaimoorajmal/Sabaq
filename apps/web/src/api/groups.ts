import type {
  CreateStudyGroupInput,
  StudyGroupDetail,
  StudyGroupForUser,
  UpdateStudyGroupInput,
} from '@sabaq/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';

export const groupKeys = {
  all: ['groups'] as const,
  ofClass: (classId: string) => ['groups', 'class', classId] as const,
  mine: ['groups', 'mine'] as const,
  detail: (id: string) => ['groups', 'detail', id] as const,
};

/** A class's study groups, best fit first. */
export function useClassGroups(classId: string | undefined) {
  return useQuery({
    queryKey: groupKeys.ofClass(classId ?? ''),
    queryFn: () => api<StudyGroupForUser[]>(`/classes/${classId}/groups`),
    enabled: Boolean(classId),
  });
}

export function useMyGroups() {
  return useQuery({
    queryKey: groupKeys.mine,
    queryFn: () => api<StudyGroupForUser[]>('/groups/mine'),
  });
}

export function useGroup(id: string) {
  return useQuery({
    queryKey: groupKeys.detail(id),
    queryFn: () => api<StudyGroupDetail>(`/groups/${id}`),
  });
}

/** Every change to groups: each refreshes the lists and puts the new group in the cache. */
export function useGroupMutations() {
  const queryClient = useQueryClient();
  const refresh = (group?: StudyGroupDetail) => {
    if (group) queryClient.setQueryData(groupKeys.detail(group.id), group);
    return queryClient.invalidateQueries({ queryKey: groupKeys.all });
  };
  const onSuccess = (group: StudyGroupDetail) => refresh(group);
  return {
    create: useMutation({
      mutationFn: ({ classId, input }: { classId: string; input: CreateStudyGroupInput }) =>
        api<StudyGroupDetail>(`/classes/${classId}/groups`, { method: 'POST', body: input }),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: UpdateStudyGroupInput }) =>
        api<StudyGroupDetail>(`/groups/${id}`, { method: 'PATCH', body: input }),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api<undefined>(`/groups/${id}`, { method: 'DELETE' }),
      onSuccess: () => refresh(),
    }),
    join: useMutation({
      mutationFn: ({ id, message = '' }: { id: string; message?: string }) =>
        api<StudyGroupDetail>(`/groups/${id}/join`, { method: 'POST', body: { message } }),
      onSuccess,
    }),
    cancel: useMutation({
      mutationFn: (id: string) => api<StudyGroupDetail>(`/groups/${id}/join`, { method: 'DELETE' }),
      onSuccess,
    }),
    decide: useMutation({
      mutationFn: ({
        id,
        requestId,
        decision,
      }: {
        id: string;
        requestId: string;
        decision: 'approved' | 'declined';
      }) =>
        api<StudyGroupDetail>(`/groups/${id}/requests/${requestId}`, {
          method: 'POST',
          body: { decision },
        }),
      onSuccess,
    }),
    leave: useMutation({
      mutationFn: (id: string) => api<undefined>(`/groups/${id}/membership`, { method: 'DELETE' }),
      onSuccess: () => refresh(),
    }),
    removeMember: useMutation({
      mutationFn: ({ id, memberId }: { id: string; memberId: string }) =>
        api<StudyGroupDetail>(`/groups/${id}/members/${memberId}`, { method: 'DELETE' }),
      onSuccess,
    }),
  };
}
