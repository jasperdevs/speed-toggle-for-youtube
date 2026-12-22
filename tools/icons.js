// Renders tools/icon.svg to the sizes Chrome needs.
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const svg = await readFile(`${root}tools/icon.svg`, 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  // The store asks for 96px art with 16px of clear space at 128.
  const art = size === 128 ? 96 : size;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:${(size - art) / 2}px}svg{display:block;width:${art}px}</style>${svg}`);
  await page.screenshot({ path: `${root}extension/icons/${size}.png`, omitBackground: true });
}
await browser.close();
