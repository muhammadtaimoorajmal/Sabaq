#!/usr/bin/env node
/**
 * Fails when a tracked file contains something that looks like a real secret: a database address
 * with a password, or a token or key in a well-known format. Placeholders such as
 * `<db_password>` are fine. Build made-up values for tests from parts instead.
 *
 * Usage: node scripts/check-secrets.mjs
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** @type {{ name: string, pattern: RegExp }[]} */
export const SECRET_PATTERNS = [
  {
    name: 'database address with a password',
    pattern:
      /\b(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|redis|amqps?):\/\/[^\s:/@'"`<>]+:(?!<)[^\s@'"`<>]+@/i,
  },
  { name: 'GitHub token', pattern: /\b(?:gh[pousr]_[A-Za-z\d]{30,}|github_pat_[A-Za-z\d_]{30,})/ },
  { name: 'AWS access key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'private key', pattern: /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/ },
  { name: 'Slack token', pattern: /\bxox[abprs]-[A-Za-z\d-]{10,}/ },
  { name: 'Google API key', pattern: /\bAIza[\dA-Za-z_-]{35}\b/ },
  { name: 'Stripe live key', pattern: /\b[sr]k_live_[\dA-Za-z]{20,}/ },
  { name: 'SendGrid key', pattern: /\bSG\.[\w-]{16,}\.[\w-]{16,}/ },
];

/** Files that describe the patterns themselves. */
const SKIPPED = new Set(['scripts/check-secrets.mjs', 'scripts/check-secrets.test.mjs']);
const MAX_BYTES = 1024 * 1024;

/**
 * Every likely secret in a text, with its line number.
 * @param {string} text
 * @returns {{ line: number, name: string }[]}
 */
export function findSecrets(text) {
  /** @type {{ line: number, name: string }[]} */
  const found = [];
  text.split(/\r?\n/).forEach((content, index) => {
    for (const { name, pattern } of SECRET_PATTERNS) {
      if (pattern.test(content)) found.push({ line: index + 1, name });
    }
  });
  return found;
}

/**
 * Checks the given files (by default, every file Git tracks).
 * @param {string[]} files
 * @param {(file: string) => string} read
 */
export function checkFiles(files, read) {
  /** @type {string[]} */
  const problems = [];
  for (const file of files) {
    if (SKIPPED.has(file)) continue;
    for (const { line, name } of findSecrets(read(file))) problems.push(`${file}:${line}: ${name}`);
  }
  return problems;
}

/* c8 ignore start -- command-line wiring */
export function runCli() {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
    .filter((file) => {
      try {
        return statSync(file).size <= MAX_BYTES;
      } catch {
        return false;
      }
    });
  const problems = checkFiles(files, (file) => readFileSync(file, 'utf8'));
  if (problems.length > 0) {
    console.error(`✖ Possible secrets found:\n${problems.map((item) => `  ${item}`).join('\n')}`);
    console.error('  Use a placeholder such as <db_password>, or build test values from parts.');
    process.exitCode = 1;
    return;
  }
  console.log(`✔ No secrets in ${files.length} tracked files`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) runCli();
/* c8 ignore stop */
