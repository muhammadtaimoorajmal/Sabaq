/**
 * Draws the PNG app icons that phones and desktops ask for when Sabaq is installed, from the
 * logo in apps/web/public/favicon.svg. Run it again after changing the logo:
 *
 *   node scripts/make-app-icons.mjs
 *
 * "any" icons keep the logo's rounded square; "maskable" icons fill the whole square and keep
 * the mark inside the central safe zone, because the system cuts them into its own shape.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const publicDir = fileURLToPath(new URL('../apps/web/public/', import.meta.url));
const logo = await readFile(`${publicDir}favicon.svg`, 'utf8');
const mark = /<path[^>]*\/>/.exec(logo)?.[0];
const blue = /fill="(#[0-9a-f]{6})"/i.exec(logo)?.[1];
if (!mark || !blue) throw new Error('favicon.svg no longer has the expected rect and path.');

/**
 * The mark alone, scaled to `scale` of the square and centred, on a full-bleed background.
 * @param {number} scale
 */
const maskable = (scale) => {
  const offset = (64 * (1 - scale)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${blue}"/><g transform="translate(${offset} ${offset}) scale(${scale})">${mark}</g></svg>`;
};

const icons = [
  { file: 'icon-192.png', size: 192, svg: logo },
  { file: 'icon-512.png', size: 512, svg: logo },
  { file: 'icon-maskable-512.png', size: 512, svg: maskable(0.7) },
  // iOS rounds the corners itself and shows transparency as black, so fill the square.
  { file: 'apple-touch-icon.png', size: 180, svg: maskable(0.8) },
];

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const { file, size, svg } of icons) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`,
    );
    await page.screenshot({ path: `${publicDir}${file}`, omitBackground: true });
    console.log(`Wrote apps/web/public/${file}`);
  }
} finally {
  await browser.close();
}
