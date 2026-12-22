import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGES, stamp } from '../tools/stamp-site.js';

test('homepage file versions are current (run "npm run site" if not)', () => {
  for (const name of PAGES) {
    const html = readFileSync(new URL(`../docs/${name}`, import.meta.url), 'utf8');
    assert.equal(html, stamp(html), name);
  }
});
