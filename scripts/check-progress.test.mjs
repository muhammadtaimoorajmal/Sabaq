import { describe, expect, it } from 'vitest';
import { checkProgress } from './check-progress.mjs';

/**
 * @param {string} badge
 * @param {string} items
 */
const readme = (badge, items) =>
  `[![Roadmap](https://img.shields.io/badge/roadmap-${badge}%20milestones-blue)](#roadmap)\n\n${items}\n`;
const ITEMS = '- [x] M01 · Foundation\n- [x] M02 · Research kit\n- [ ] M03 · Tooling';
const ROADMAP = '### M01 · Foundation ✅\n\n### M02 · Research kit ✅\n\n### M03 · Tooling\n';

describe('checkProgress', () => {
  it('accepts a badge, checklist and roadmap that agree', () => {
    expect(checkProgress(readme('2%20of%203', ITEMS), ROADMAP)).toEqual([]);
  });

  it('reports a badge that was not updated', () => {
    expect(checkProgress(readme('1%20of%203', ITEMS), ROADMAP)).toEqual([
      'README: the badge says 1 milestones are done, but 2 are ticked.',
    ]);
    expect(checkProgress(readme('2%20of%2030', ITEMS), ROADMAP)).toEqual([
      'README: the badge counts 30 milestones, but the checklist lists 3.',
    ]);
  });

  it('reports a missing badge', () => {
    expect(checkProgress(ITEMS, ROADMAP)).toEqual([
      'README: no roadmap badge ("roadmap-N%20of%20M%20milestones") found.',
    ]);
  });

  it('reports milestones done in one place only', () => {
    const roadmap = '### M01 · Foundation ✅\n\n### M03 · Tooling ✅\n';
    expect(checkProgress(readme('2%20of%203', ITEMS), roadmap)).toEqual([
      'docs/roadmap.md: ticked in the README but not marked ✅: M02.',
      'README: marked ✅ in docs/roadmap.md but not ticked: M03.',
    ]);
  });
});
