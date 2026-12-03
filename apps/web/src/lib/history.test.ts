import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useHistory } from './history';

const step = (label: string, log: string[]) => ({
  label,
  undo: vi.fn(async () => {
    log.push(`undo ${label}`);
  }),
  redo: vi.fn(async () => {
    log.push(`redo ${label}`);
  }),
});

describe('useHistory', () => {
  it('waits for a change still being saved, so undo takes back that change', async () => {
    const log: string[] = [];
    const { result } = renderHook(() => useHistory());
    act(() => result.current.record(step('add', log)));
    let saved: (value: unknown) => void = () => undefined;
    const saving = new Promise((resolve) => {
      saved = resolve;
    });
    // The resize is still saving when undo is pressed.
    void result.current.track(saving.then(() => result.current.record(step('resize', log))));
    const undone = result.current.undo();
    await act(async () => {
      saved(null);
      await undone;
    });
    expect(log).toEqual(['undo resize']);
    // A change that fails to save leaves the list as it was.
    void result.current.track(Promise.reject(new Error('offline')));
    await act(async () => {
      await result.current.undo();
    });
    expect(log).toEqual(['undo resize', 'undo add']);
  });

  it('undoes and redoes in order, and a new change clears what could be redone', async () => {
    const log: string[] = [];
    const { result } = renderHook(() => useHistory(2));
    expect(await act(() => result.current.undo())).toBeNull();
    act(() => result.current.record(step('a', log)));
    act(() => result.current.record(step('b', log)));
    act(() => result.current.record(step('c', log)));
    // Only the last two are kept.
    expect(result.current.nextUndo?.label).toBe('c');
    await act(async () => {
      await result.current.undo();
    });
    await act(async () => {
      await result.current.undo();
    });
    expect(await act(() => result.current.undo())).toBeNull();
    expect(log).toEqual(['undo c', 'undo b']);
    expect(result.current.nextRedo?.label).toBe('b');
    await act(async () => {
      await result.current.redo();
    });
    expect(log.at(-1)).toBe('redo b');
    act(() => result.current.record(step('d', log)));
    expect(result.current.nextRedo).toBeNull();
    expect(result.current.nextUndo?.label).toBe('d');
  });

  it('keeps a step whose undo fails, and runs quick presses in order', async () => {
    const { result } = renderHook(() => useHistory());
    let finish: () => void = () => undefined;
    const slow = {
      label: 'slow',
      undo: () => new Promise<void>((resolve) => (finish = resolve)),
      redo: async () => undefined,
    };
    act(() => result.current.record(slow));
    // Undo, then redo before the undo has finished: both happen, in order.
    let first: Promise<unknown> = Promise.resolve();
    let second: Promise<unknown> = Promise.resolve();
    act(() => {
      first = result.current.undo();
      second = result.current.redo();
    });
    await act(async () => {
      await Promise.resolve();
      finish();
      await first;
      await second;
    });
    expect(result.current.nextUndo?.label).toBe('slow');
    expect(result.current.nextRedo).toBeNull();

    const failing = {
      label: 'x',
      undo: () => Promise.reject(new Error('offline')),
      redo: slow.redo,
    };
    act(() => result.current.record(failing));
    await expect(act(() => result.current.undo())).rejects.toThrow('offline');
    expect(result.current.nextUndo?.label).toBe('x');
  });
});
