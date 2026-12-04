/**
 * Turns the tour frames captured by `npm run screenshots` into the animated tour in the README.
 *
 *   node scripts/make-tour.mjs
 */
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as gifencModule from 'gifenc';
import { PNG } from 'pngjs';

// Node loads gifenc's CommonJS build (functions on the default export); bundlers load its ES
// module build (named exports).
/** @type {typeof gifencModule.default} */
const gifenc = typeof gifencModule.GIFEncoder === 'function' ? gifencModule : gifencModule.default;
const { GIFEncoder, quantize, applyPalette } = gifenc;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Width of the animation; frames are scaled down evenly (area averaging) to keep text crisp. */
const WIDTH = 960;
/** How long each screen stays, in milliseconds. */
const DELAY = 2200;

/**
 * Scales an RGBA image down by averaging the source pixels behind each target pixel.
 * @param {{ width: number, height: number, data: Uint8Array }} image
 * @param {number} targetWidth
 */
export function downscale({ width, height, data }, targetWidth) {
  const scale = width / targetWidth;
  const targetHeight = Math.round(height / scale);
  const out = new Uint8ClampedArray(targetWidth * targetHeight * 4);
  for (let y = 0; y < targetHeight; y += 1) {
    const y0 = Math.floor(y * scale);
    const y1 = Math.min(height, Math.ceil((y + 1) * scale));
    for (let x = 0; x < targetWidth; x += 1) {
      const x0 = Math.floor(x * scale);
      const x1 = Math.min(width, Math.ceil((x + 1) * scale));
      const sum = [0, 0, 0, 0];
      for (let sy = y0; sy < y1; sy += 1) {
        for (let sx = x0; sx < x1; sx += 1) {
          const i = (sy * width + sx) * 4;
          for (let c = 0; c < 4; c += 1) sum[c] = (sum[c] ?? 0) + (data[i + c] ?? 0);
        }
      }
      const count = (y1 - y0) * (x1 - x0);
      const o = (y * targetWidth + x) * 4;
      for (let c = 0; c < 4; c += 1) out[o + c] = Math.round((sum[c] ?? 0) / count);
    }
  }
  return { width: targetWidth, height: targetHeight, data: out };
}

/**
 * Encodes every PNG in `framesDir` (in name order) as one frame of an animated GIF at `output`,
 * then deletes the frames. Returns how many screens it holds and its size in bytes.
 * @param {string} framesDir
 * @param {string} output
 * @param {number} [width] width of the animation
 */
export async function makeTour(framesDir, output, width = WIDTH) {
  const files = (await readdir(framesDir).catch(() => /** @type {string[]} */ ([])))
    .filter((file) => file.endsWith('.png'))
    .sort();
  if (files.length === 0) throw new Error('No tour frames found. Run `npm run screenshots` first.');
  const gif = GIFEncoder();
  for (const file of files) {
    const frame = downscale(PNG.sync.read(await readFile(path.join(framesDir, file))), width);
    const palette = quantize(frame.data, 256);
    gif.writeFrame(applyPalette(frame.data, palette), frame.width, frame.height, {
      palette,
      delay: DELAY,
    });
  }
  gif.finish();
  await writeFile(output, gif.bytes());
  // The frames are only an intermediate step; the screenshots themselves stay.
  await rm(framesDir, { recursive: true });
  return { screens: files.length, bytes: gif.bytes().length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const framesDir = path.join(root, 'docs/assets/screenshots/tour');
  const output = path.join(root, 'docs/assets/tour.gif');
  try {
    const { screens, bytes } = await makeTour(framesDir, output);
    console.log(
      `✔ ${path.relative(root, output)}: ${screens} screens, ${Math.round(bytes / 1024)} kB`,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
