import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startMemoryDatabase } from './memory.js';

const scratch = await mkdtemp(path.join(os.tmpdir(), 'sabaq-memory-test-'));
afterAll(() => rm(scratch, { recursive: true, force: true }));

describe('startMemoryDatabase', () => {
  it('reuses one folder for local development, emptied on every start', async () => {
    const folder = path.join(scratch, 'database');
    // What a server stopped without warning leaves behind.
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, 'left-over.txt'), 'from the last run');

    const memory = await startMemoryDatabase({ folder });
    expect(existsSync(path.join(folder, 'left-over.txt'))).toBe(false);
    expect(existsSync(path.join(folder, 'mongod.lock'))).toBe(true);
    // A graceful stop removes it.
    await memory.stop();
    expect(existsSync(folder)).toBe(false);
  }, 120_000);

  it('falls back to a temporary folder when the folder cannot be used', async () => {
    const file = path.join(scratch, 'not-a-folder');
    await writeFile(file, '');
    const memory = await startMemoryDatabase({ folder: path.join(file, 'database') });
    expect(memory.uri).toMatch(/^mongodb:\/\//);
    await memory.stop();
  }, 120_000);
});
