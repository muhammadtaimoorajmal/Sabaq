import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';
import { afterEach, describe, expect, it } from 'vitest';
import { downscale, makeTour } from './make-tour.mjs';

/**
 * A solid-colour PNG of the given size.
 * @param {number} width
 * @param {number} height
 * @param {[number, number, number]} rgb
 */
function png(width, height, [r, g, b]) {
  const image = new PNG({ width, height });
  for (let i = 0; i < width * height * 4; i += 4) image.data.set([r, g, b, 255], i);
  return PNG.sync.write(image);
}

let dir = '';
afterEach(async () => {
  if (dir) await rm(dir, { recursive: true, force: true });
});

describe('downscale', () => {
  it('averages the pixels behind each target pixel', () => {
    const data = new Uint8Array([0, 0, 0, 255, 200, 100, 50, 255]);
    const result = downscale({ width: 2, height: 1, data }, 1);
    expect(result).toMatchObject({ width: 1, height: 1 });
    expect([...result.data]).toEqual([100, 50, 25, 255]);
  });
});

describe('makeTour', () => {
  it('turns the frames into one animated GIF and removes them', async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'sabaq-tour-'));
    const frames = path.join(dir, 'frames');
    await mkdir(frames);
    await writeFile(path.join(frames, '00.png'), png(64, 40, [255, 255, 255]));
    await writeFile(path.join(frames, '01.png'), png(64, 40, [29, 63, 184]));
    const output = path.join(dir, 'tour.gif');
    const result = await makeTour(frames, output, 32);
    expect(result.screens).toBe(2);
    expect((await readFile(output)).subarray(0, 6).toString()).toBe('GIF89a');
    expect(existsSync(frames)).toBe(false);
  });

  it('explains what to run when there are no frames', async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'sabaq-tour-'));
    await expect(makeTour(dir, path.join(dir, 'tour.gif'))).rejects.toThrow('npm run screenshots');
    await expect(makeTour(path.join(dir, 'missing'), path.join(dir, 'tour.gif'))).rejects.toThrow(
      'npm run screenshots',
    );
  });
});
