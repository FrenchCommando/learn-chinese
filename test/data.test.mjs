import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, PHRASES, ALL, TOPICS, wordsAt } from '../site/js/data/index.js';
import { TONE_EXAMPLES } from '../site/js/data/tones.js';
import { DIGITS } from '../site/js/data/numerals.js';
import { parseSyllable, align, syllables, sandhi, sandhiChanges } from '../site/js/pinyin.js';

const HAN = /\p{Script=Han}/u;
const PUNCT = /^[\p{Script=Han}　-〿！-～]+$/u;

function checkEntry(w, where) {
  assert.equal(typeof w.h, 'string', where);
  assert.equal(typeof w.e, 'string', where);
  assert.ok(w.e.trim().length > 0, `${where}: empty English`);
  assert.match(w.p, /^[a-z1-5]+( [a-z1-5]+)*$/, `${where}: pinyin format "${w.p}"`);
  for (const s of syllables(w.p)) assert.ok(parseSyllable(s), `${where}: bad syllable "${s}" in "${w.p}"`);
  assert.ok(align(w.h, w.p), `${where}: ${[...w.h].filter((c) => HAN.test(c)).length} characters vs "${w.p}"`);
}

test('words', () => {
  // Official HSK 2012 sizes; a few words are listed at two levels and appear
  // only at the lower one.
  const official = { 1: 150, 2: 150, 3: 300, 4: 600, 5: 1300, 6: 2500 };
  for (const [level, size] of Object.entries(official)) {
    const n = wordsAt(Number(level)).length;
    assert.ok(n >= size - 5 && n <= size + 2, `HSK ${level}: ${n} words, official ${size}`);
  }
  // Hand-written topic files stay small (and so safe to write in one go).
  for (const t of TOPICS.filter((x) => x.level <= 2)) assert.ok(t.words.length > 0 && t.words.length <= 30, `${t.id}: ${t.words.length}`);
  for (const w of WORDS) {
    checkEntry(w, `${w.topic} ${w.p}`);
    assert.ok([...w.h].every((c) => HAN.test(c)), `${w.p}: only characters`);
    assert.ok(!HAN.test(w.e), `${w.p}: English gloss holds characters`);
  }
});

test('generated levels hold citation tones for yi and bu', () => {
  for (const w of WORDS) {
    const groups = align(w.h, w.p);
    syllables(w.p).forEach((s, i) => {
      if (groups[i] === '一') assert.equal(s, 'yi1', `${w.p}`);
      if (groups[i] === '不') assert.ok(s === 'bu4' || s === 'bu5', `${w.p}`);
    });
  }
});

test('phrases', () => {
  assert.ok(PHRASES.length >= 20);
  for (const w of PHRASES) {
    checkEntry(w, `phrase ${w.p}`);
    assert.match(w.h, PUNCT, `${w.p}: characters and full-width punctuation only`);
  }
});

test('ids are unique', () => {
  const seen = new Map();
  for (const w of ALL) {
    assert.ok(!seen.has(w.h), `duplicate: ${w.p} and ${seen.get(w.h)}`);
    seen.set(w.h, w.p);
  }
  // Distinct meanings in the hand-written levels. The generated ones repeat a
  // few dictionary glosses; quiz.js never offers two options with the same one.
  const meanings = new Map();
  for (const w of WORDS.filter((x) => x.level <= 2)) {
    assert.ok(!meanings.has(w.e), `same English "${w.e}": ${w.p} and ${meanings.get(w.e)}`);
    meanings.set(w.e, w.p);
  }
});

test('the sandhi characters in pinyin.js match the data', () => {
  const yi = WORDS.find((w) => w.p === 'yi1' && /\bone\b/.test(w.e));
  const bu = WORDS.find((w) => w.p === 'bu4');
  assert.equal(yi.h.codePointAt(0), 0x4e00);
  assert.equal(bu.h.codePointAt(0), 0x4e0d);
  assert.equal(DIGITS[1], yi.h);
  assert.equal(sandhi(`${bu.h}${yi.h}`, 'bu4 yi1'), 'bu4 yi1');
});

test('every sandhi rule has examples for the tones page', () => {
  const rules = new Set(ALL.flatMap((w) => sandhiChanges(w.h, w.p).map((c) => c.rule)));
  assert.deepEqual([...rules].sort(), ['33', 'bu', 'yi']);
});

test('tone examples: one per tone, same syllable', () => {
  assert.equal(TONE_EXAMPLES.length, 4);
  TONE_EXAMPLES.forEach((ex, i) => {
    checkEntry(ex, `tone ${i + 1}`);
    assert.equal(ex.p, `ma${i + 1}`);
  });
});
