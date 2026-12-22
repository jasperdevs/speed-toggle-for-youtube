// Tags the homepage's files with a hash of their contents, so browsers never
// pair a new page with old cached styles or scripts. Run after editing docs/.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const docs = new URL('../docs/', import.meta.url);

export const PAGES = ['index.html', 'privacy.html'];

export const stamp = (html) =>
  html.replace(/(href|src)="([\w-]+\.(?:css|js|svg|png|jpg))(?:\?v=\w+)?"/g, (_, attribute, file) => {
    const hash = createHash('sha256').update(readFileSync(new URL(file, docs))).digest('hex').slice(0, 8);
    return `${attribute}="${file}?v=${hash}"`;
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of PAGES) {
    const page = new URL(name, docs);
    writeFileSync(page, stamp(readFileSync(page, 'utf8')));
  }
}
