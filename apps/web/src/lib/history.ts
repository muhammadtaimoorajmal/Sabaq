import { useCallback, useRef, useState } from 'react';

/** One change that can be taken back and done again, with words to describe it. */
export interface Step {
  label: string;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
}

/**
 * Undo and redo for changes saved on the server. Presses run one after another in the order they
 * were made, so a quick undo-then-redo is never lost. A step leaves the list only once its undo
 * (or redo) has succeeded, so a failure keeps it available to try again.
 */
export function useHistory(limit = 50) {
  const past = useRef<Step[]>([]);
  const future = useRef<Step[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [, setVersion] = useState(0);
  const changed = () => setVersion((version) => version + 1);

  const record = useCallback(
    (step: Step) => {
      past.current = [...past.current.slice(-(limit - 1)), step];
      future.current = [];
      changed();
    },
    [limit],
  );

  /**
   * A change that is still being saved, and recorded once saved: undo and redo wait for it, so
   * pressing undo straight away takes back this change, not the one before it.
   */
  const track = useCallback(<Result>(work: Promise<Result>): Promise<Result> => {
    queue.current = queue.current.then(() => work).catch(() => undefined);
    return work;
  }, []);

  const enqueue = (direction: 'undo' | 'redo'): Promise<Step | null> => {
    const run = queue.current.then(async () => {
      const [from, to] = direction === 'undo' ? [past, future] : [future, past];
      const step = from.current.at(-1);
      if (!step) return null;
      await step[direction]();
      from.current = from.current.slice(0, -1);
      to.current = [...to.current, step];
      changed();
      return step;
    });
    // A failure is reported to whoever pressed; the next press still runs.
    queue.current = run.catch(() => undefined);
    return run;
  };

  return {
    record,
    track,
    undo: () => enqueue('undo'),
    redo: () => enqueue('redo'),
    nextUndo: past.current.at(-1) ?? null,
    nextRedo: future.current.at(-1) ?? null,
  };
}
