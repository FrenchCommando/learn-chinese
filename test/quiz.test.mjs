import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeQuestion, toneWords, MODES } from '../site/js/quiz.js';
import { WORDS, PHRASES, ALL } from '../site/js/data/index.js';
import { tones } from '../site/js/pinyin.js';

// Deterministic rng.
function rng(seed = 1) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}

test('choice questions: 4 distinct options, one of them right', () => {
  const r = rng(7);
  for (const mode of ['meaning', 'hanzi', 'listen']) for (const pool of [WORDS, PHRASES, ALL]) for (let i = 0; i < 200; i++) {
    const q = makeQuestion(pool, mode, r);
    assert.equal(q.options.length, 4);
    assert.equal(q.options[q.correct], q.answer);
    assert.equal(new Set(q.options.map((o) => o.e)).size, 4);
    assert.equal(new Set(q.options.map((o) => o.h)).size, 4);
  }
});

test('tone questions use one-syllable words with a full tone', () => {
  const pool = toneWords(WORDS);
  assert.ok(pool.length >= 40, `only ${pool.length}`);
  const r = rng(3);
  for (let i = 0; i < 200; i++) {
    const q = makeQuestion(WORDS, 'tone', r);
    assert.equal(q.options[q.correct], tones(q.answer.p)[0]);
  }
});

test('avoid set is honoured while possible', () => {
  const avoid = new Set(WORDS.slice(1).map((w) => w.h));
  assert.equal(makeQuestion(WORDS, 'pinyin', rng(5), avoid).answer, WORDS[0]);
});

test('modes', () => {
  assert.deepEqual(Object.keys(MODES).sort(), ['hanzi', 'listen', 'meaning', 'pinyin', 'tone']);
});
