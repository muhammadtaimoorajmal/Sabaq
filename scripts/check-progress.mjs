#!/usr/bin/env node
/**
 * Keeps the published progress consistent: the roadmap badge in the README must count exactly
 * the milestones ticked in the README's checklist, and the same milestones must be marked done
 * (✅) in docs/roadmap.md.
 *
 * Usage: node scripts/check-progress.mjs [rootDirectory]
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Milestone numbers marked done in a list of matches.
 * @param {string} text
 * @param {RegExp} pattern a global pattern whose first group is the milestone number
 * @returns {string[]}
 */
const numbers = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1] ?? '');

/**
 * Compares the README badge, the README checklist and the roadmap.
 * @param {string} readme
 * @param {string} roadmap
 * @returns {string[]} problems, empty when everything agrees
 */
export function checkProgress(readme, roadmap) {
  const problems = [];
  const badge = /roadmap-(\d+)%20of%20(\d+)%20milestones/.exec(readme);
  const ticked = numbers(readme, /^- \[x\] M(\d{2}) ·/gm);
  const listed = numbers(readme, /^- \[[ x]\] M(\d{2}) ·/gm);
  const done = numbers(roadmap, /^### M(\d{2}) · .*✅\s*$/gm);

  if (!badge) {
    problems.push('README: no roadmap badge ("roadmap-N%20of%20M%20milestones") found.');
  } else {
    if (Number(badge[1]) !== ticked.length) {
      problems.push(
        `README: the badge says ${badge[1]} milestones are done, but ${ticked.length} are ticked.`,
      );
    }
    if (Number(badge[2]) !== listed.length) {
      problems.push(
        `README: the badge counts ${badge[2]} milestones, but the checklist lists ${listed.length}.`,
      );
    }
  }
  const onlyInReadme = ticked.filter((number) => !done.includes(number));
  const onlyInRoadmap = done.filter((number) => !ticked.includes(number));
  if (onlyInReadme.length > 0) {
    problems.push(
      `docs/roadmap.md: ticked in the README but not marked ✅: M${onlyInReadme.join(', M')}.`,
    );
  }
  if (onlyInRoadmap.length > 0) {
    problems.push(
      `README: marked ✅ in docs/roadmap.md but not ticked: M${onlyInRoadmap.join(', M')}.`,
    );
  }
  return problems;
}

/* c8 ignore start */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv[2] ?? '.');
  const problems = checkProgress(
    readFileSync(path.join(root, 'README.md'), 'utf8'),
    readFileSync(path.join(root, 'docs', 'roadmap.md'), 'utf8'),
  );
  if (problems.length > 0) {
    for (const problem of problems) console.error(`✖ ${problem}`);
    process.exit(1);
  }
  console.log('✔ The README badge, checklist and roadmap agree.');
}
/* c8 ignore stop */
