import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { siteFiles, render, currentBlock } from '../scripts/precache.mjs';

const site = new URL('../site/', import.meta.url);
const read = (f) => readFileSync(new URL(f, site), 'utf8');

test('sw.js file list is up to date (npm run precache)', () => {
  assert.equal(currentBlock().block, render(siteFiles()));
});

test('every local module import resolves', () => {
  for (const f of siteFiles().filter((x) => x.endsWith('.js'))) {
    for (const m of read(f).matchAll(/^import .* from '(\.[^']+)';$/gm)) {
      assert.ok(existsSync(new URL(m[1], new URL(f, site))), `${f}: ${m[1]}`);
    }
  }
});

test('code files hold no Chinese characters (data/ does)', () => {
  for (const f of siteFiles().filter((x) => /\.(js|html|css)$/.test(x) && !x.startsWith('js/data/'))) {
    assert.ok(!/\p{Script=Han}/u.test(read(f)), f);
  }
});

test('index.html links exist', () => {
  for (const m of read('index.html').matchAll(/(?:href|src)="([^"#:]+)"/g)) assert.ok(existsSync(new URL(m[1], site)), m[1]);
});
