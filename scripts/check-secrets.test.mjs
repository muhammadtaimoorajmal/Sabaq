import { describe, expect, it } from 'vitest';
import { checkFiles, findSecrets } from './check-secrets.mjs';

/** @param {...string} parts */
const join = (...parts) => parts.join('');

describe('findSecrets', () => {
  it('finds database addresses with passwords, but not placeholders or addresses without one', () => {
    const real = join('mongodb+srv://app', ':hunter2', '@cluster0.abcde.mongodb.net/');
    expect(findSecrets(`MONGODB_URI=${real}`)).toEqual([
      { line: 1, name: 'database address with a password' },
    ]);
    expect(findSecrets(join('postgres://u', ':p', '@db:5432/x'))).toHaveLength(1);
    expect(
      findSecrets('mongodb+srv://sabaq-app:<db_password>@cluster0.abcde.mongodb.net/'),
    ).toEqual([]);
    expect(findSecrets('mongodb://127.0.0.1:27017/sabaq')).toEqual([]);
    expect(findSecrets("fakeDatabaseUri('mongodb', 'user', 'secret', 'host')")).toEqual([]);
  });

  it('finds tokens and keys in well-known formats, line by line', () => {
    const text = [
      'fine',
      join('token = gh', 'p_', 'a'.repeat(36)),
      join('AKIA', 'ABCDEFGHIJKLMNOP'),
      join('-----BEGIN RSA ', 'PRIVATE KEY-----'),
      join('xox', 'b-1234567890-abc'),
      join('AIza', 'b'.repeat(35)),
      join('sk_', 'live_', 'c'.repeat(24)),
      join('SG.', 'd'.repeat(20), '.', 'e'.repeat(20)),
    ].join('\n');
    expect(findSecrets(text).map(({ line, name }) => `${line} ${name}`)).toEqual([
      '2 GitHub token',
      '3 AWS access key',
      '4 private key',
      '5 Slack token',
      '6 Google API key',
      '7 Stripe live key',
      '8 SendGrid key',
    ]);
  });
});

describe('checkFiles', () => {
  it('reports file and line, and skips the checker itself', () => {
    /** @type {Record<string, string>} */
    const files = {
      'a.md': 'nothing here',
      'b.ts': join('\nconst uri = "mongodb://x', ':y', '@h/db";'),
      'scripts/check-secrets.mjs': join('mongodb://x', ':y', '@h'),
    };
    expect(checkFiles(Object.keys(files), (file) => files[file] ?? '')).toEqual([
      'b.ts:2: database address with a password',
    ]);
  });
});
