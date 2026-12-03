#!/usr/bin/env node
/**
 * Keeps the web app fast on a phone: the JavaScript and CSS a first visit downloads before
 * anything can be used, and every page loaded later, must stay within a size budget (gzipped,
 * as they travel over the network). Run after `npm run build`.
 *
 * Usage: node scripts/check-bundle.mjs [distDirectory]
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

/** Gzipped kilobytes. Raise a budget only with a reason recorded in docs/testing/performance.md. */
export const BUDGET = {
  /** JavaScript the first page needs: the entry script and everything it preloads. */
  initialScripts: 290,
  /** All CSS, which blocks the first paint. */
  styles: 16,
  /** Any one chunk loaded later, when a page or feature is first opened. */
  lazyChunk: 60,
};

/**
 * The files the built page loads before it can run.
 * @param {string} html the built index.html
 * @returns {{ scripts: string[]; styles: string[] }} paths relative to the build folder
 */
export function initialFiles(html) {
  const attribute = (/** @type {RegExp} */ pattern) =>
    [...html.matchAll(pattern)].map((match) => (match[1] ?? '').replace(/^\//, ''));
  return {
    scripts: [
      ...attribute(/<script type="module"[^>]*\ssrc="([^"]+)"/g),
      ...attribute(/<link rel="modulepreload"[^>]*\shref="([^"]+)"/g),
    ],
    styles: attribute(/<link rel="stylesheet"[^>]*\shref="([^"]+)"/g),
  };
}

/**
 * Compares measured sizes with the budget.
 * @param {{ initialScripts: number; styles: number; lazy: Record<string, number> }} sizes in kB
 * @param {typeof BUDGET} budget
 * @returns {string[]} problems, empty when everything fits
 */
export function checkBundle(sizes, budget = BUDGET) {
  const problems = [];
  const over = (
    /** @type {string} */ what,
    /** @type {number} */ size,
    /** @type {number} */ limit,
  ) => `${what} is ${size.toFixed(1)} kB gzipped, over the budget of ${limit} kB.`;
  if (sizes.initialScripts > budget.initialScripts) {
    problems.push(
      over('JavaScript for the first page', sizes.initialScripts, budget.initialScripts),
    );
  }
  if (sizes.styles > budget.styles) problems.push(over('CSS', sizes.styles, budget.styles));
  for (const [file, size] of Object.entries(sizes.lazy)) {
    if (size > budget.lazyChunk) problems.push(over(file, size, budget.lazyChunk));
  }
  return problems;
}

/* c8 ignore start */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = path.resolve(process.argv[2] ?? 'apps/web/dist');
  const kilobytes = (/** @type {string} */ file) =>
    gzipSync(readFileSync(path.join(dist, file))).length / 1024;
  const total = (/** @type {string[]} */ files) =>
    files.reduce((sum, file) => sum + kilobytes(file), 0);
  const { scripts } = initialFiles(readFileSync(path.join(dist, 'index.html'), 'utf8'));
  const allScripts = readdirSync(path.join(dist, 'assets'))
    .filter((file) => file.endsWith('.js'))
    .map((file) => `assets/${file}`);
  const allStyles = readdirSync(path.join(dist, 'assets'))
    .filter((file) => file.endsWith('.css'))
    .map((file) => `assets/${file}`);
  const lazy = Object.fromEntries(
    allScripts.filter((file) => !scripts.includes(file)).map((file) => [file, kilobytes(file)]),
  );
  const sizes = {
    initialScripts: total(scripts),
    styles: total(allStyles),
    lazy,
  };
  const problems = checkBundle(sizes);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`✖ ${problem}`);
    process.exit(1);
  }
  const largest = Math.max(0, ...Object.values(lazy));
  console.log(
    `✔ Within budget: first page ${sizes.initialScripts.toFixed(1)} of ${BUDGET.initialScripts} kB, ` +
      `CSS ${sizes.styles.toFixed(1)} of ${BUDGET.styles} kB, ` +
      `largest later chunk ${largest.toFixed(1)} of ${BUDGET.lazyChunk} kB (gzipped).`,
  );
}
/* c8 ignore stop */
