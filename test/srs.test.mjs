import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as srs from '../site/js/srs.js';

const now = Date.UTC(2026, 0, 1);

test('first reviews', () => {
  const c = srs.newCard();
  assert.equal(srs.review(c, 0, now).due, now + 10 * srs.MINUTE);
  assert.equal(srs.review(c, 1, now).interval, 1);
  assert.equal(srs.review(c, 2, now).interval, 1);
  assert.equal(srs.review(c, 3, now).interval, 4);
});

test('good grows the interval, again resets it', () => {
  let c = srs.newCard();
  const seen = [];
  for (let i = 0; i < 5; i++) { c = srs.review(c, 2, now); seen.push(c.interval); }
  assert.deepEqual(seen.slice(0, 2), [1, 3]);
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i] > seen[i - 1]);
  const lapsed = srs.review(c, 0, now);
  assert.equal(lapsed.reps, 0);
  assert.equal(lapsed.lapses, 1);
  assert.ok(lapsed.ease < c.ease);
  assert.ok(srs.review(c, 1, now).interval < srs.review(c, 2, now).interval);
  assert.ok(srs.review(c, 2, now).interval < srs.review(c, 3, now).interval);
});

test('ease has a floor', () => {
  let c = srs.newCard();
  for (let i = 0; i < 30; i++) c = srs.review(c, 0, now);
  assert.equal(c.ease, 1.3);
});

test('queue: due first, oldest first, then new up to the limit', () => {
  const states = { a: { due: now + srs.DAY }, b: { due: now - 2 }, c: { due: now - 5 } };
  assert.deepEqual(srs.queue(['a', 'b', 'c', 'd', 'e', 'f'], states, now, 2), ['c', 'b', 'd', 'e']);
  assert.deepEqual(srs.stats(['a', 'b', 'c', 'd'], states, now), { total: 4, seen: 3, due: 2, mature: 0, unseen: 1 });
});

test('labels', () => {
  assert.equal(srs.nextLabel(srs.newCard(), 0, now), '10 min');
  assert.equal(srs.nextLabel(srs.newCard(), 3, now), '4 d');
});
