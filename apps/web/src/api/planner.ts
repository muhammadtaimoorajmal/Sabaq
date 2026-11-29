import type { CreateStudySlotInput, StudySlot, UpdateStudySlotInput } from '@sabaq/shared';
import {
  keepPreviousData,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from './client';

/**
 * Planner changes reach the server one at a time, in order: two quick moves of the same block
 * must not arrive the other way round.
 */
const PLANNER_SCOPE = { id: 'planner' };

export const plannerKeys = {
  all: ['planner'] as const,
  range: (from: string, to: string) => ['planner', from, to] as const,
};

/** The person's study slots that touch the days from `from` to `to`. */
export function usePlannerSlots(from: string, to: string) {
  return useQuery({
    queryKey: plannerKeys.range(from, to),
    queryFn: () => api<StudySlot[]>(`/planner/slots?from=${from}&to=${to}`),
    placeholderData: keepPreviousData,
  });
}

/** Changes every cached list of slots at once, so the planner never waits for the network. */
function changeCached(queryClient: QueryClient, change: (slots: StudySlot[]) => StudySlot[]) {
  queryClient.setQueriesData<StudySlot[]>({ queryKey: plannerKeys.all }, (slots) =>
    slots ? change(slots) : slots,
  );
}

/** Creating, changing and deleting slots, shown at once and put back if the server refuses. */
export function usePlannerMutations() {
  const queryClient = useQueryClient();
  const snapshot = async () => {
    await queryClient.cancelQueries({ queryKey: plannerKeys.all });
    return queryClient.getQueriesData<StudySlot[]>({ queryKey: plannerKeys.all });
  };
  const restore = (previous: [readonly unknown[], StudySlot[] | undefined][] | undefined) => {
    for (const [key, data] of previous ?? []) queryClient.setQueryData(key, data);
  };
  const settle = () => queryClient.invalidateQueries({ queryKey: plannerKeys.all });

  const create = useMutation({
    scope: PLANNER_SCOPE,
    mutationFn: (input: CreateStudySlotInput) =>
      api<StudySlot>('/planner/slots', { method: 'POST', body: input }),
    onSettled: settle,
  });
  const update = useMutation({
    scope: PLANNER_SCOPE,
    mutationFn: ({ id, change }: { id: string; change: UpdateStudySlotInput }) =>
      api<StudySlot>(`/planner/slots/${id}`, { method: 'PATCH', body: change }),
    onMutate: async ({ id, change }) => {
      const previous = await snapshot();
      changeCached(queryClient, (slots) =>
        slots.map((slot) => (slot.id === id ? { ...slot, ...change } : slot)),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => restore(context?.previous),
    onSettled: settle,
  });
  const remove = useMutation({
    scope: PLANNER_SCOPE,
    mutationFn: (id: string) => api<undefined>(`/planner/slots/${id}`, { method: 'DELETE' }),
    onMutate: async (id) => {
      const previous = await snapshot();
      changeCached(queryClient, (slots) => slots.filter((slot) => slot.id !== id));
      return { previous };
    },
    onError: (_error, _variables, context) => restore(context?.previous),
    onSettled: settle,
  });
  return { create, update, remove };
}
