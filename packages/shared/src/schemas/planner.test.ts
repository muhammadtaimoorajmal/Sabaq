import { describe, expect, it } from 'vitest';
import { plannerQuerySchema, updateStudySlotInputSchema } from './planner.js';

describe('planner contract', () => {
  it('checks a change only when both ends are given', () => {
    expect(updateStudySlotInputSchema.safeParse({ title: 'Revise' }).success).toBe(true);
    expect(updateStudySlotInputSchema.safeParse({ start: '2026-11-26T11:00:00Z' }).success).toBe(
      true,
    );
    expect(
      updateStudySlotInputSchema.safeParse({
        start: '2026-11-26T11:00:00Z',
        end: '2026-11-26T10:00:00Z',
      }).success,
    ).toBe(false);
  });

  it('accepts up to a month of days', () => {
    expect(plannerQuerySchema.safeParse({ from: '2026-11-23', to: '2026-11-29' }).success).toBe(
      true,
    );
    expect(plannerQuerySchema.safeParse({ from: '2026-11-29', to: '2026-11-23' }).success).toBe(
      false,
    );
    expect(plannerQuerySchema.safeParse({ from: '2026-11-01', to: '2026-12-31' }).success).toBe(
      false,
    );
  });
});
