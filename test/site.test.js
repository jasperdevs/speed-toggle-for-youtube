import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stamp } from '../tools/stamp-site.js';

test('homepage file versions are current (run "npm run site" if not)', () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.equal(html, stamp(html));
});
