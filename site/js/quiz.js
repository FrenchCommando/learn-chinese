// Quiz question generation. Pure: pass a pool of entries and an rng.

import { tones, syllables } from './pinyin.js';

export const MODES = {
  meaning: { label: 'Meaning', hint: 'See the characters, pick the English.' },
  hanzi: { label: 'Characters', hint: 'See the English, pick the characters.' },
  pinyin: { label: 'Pinyin typing', hint: 'See the characters, type the pinyin with tones.' },
  listen: { label: 'Listening', hint: 'Hear it, pick the characters.' },
  tone: { label: 'Tones', hint: 'Hear a one-syllable word, pick its tone.' },
};

export function shuffle(a, rng = Math.random) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

// One-syllable entries with a full tone (1-4): the pool for the tone drill.
export const toneWords = (pool) => pool.filter((w) => syllables(w.p).length === 1 && tones(w.p)[0] !== 5);

// Wrong options look like the right one where possible: same length in
// characters, never the same meaning or the same characters.
function distractors(pool, answer, n, rng) {
  const ok = pool.filter((w) => w.h !== answer.h && w.e !== answer.e);
  const same = shuffle(ok.filter((w) => [...w.h].length === [...answer.h].length), rng);
  const rest = shuffle(ok.filter((w) => !same.includes(w)), rng);
  const out = [];
  for (const w of [...same, ...rest]) {
    if (out.length === n) break;
    if (!out.some((o) => o.e === w.e || o.h === w.h)) out.push(w);
  }
  return out;
}

export function makeQuestion(pool, mode, rng = Math.random, avoid = new Set()) {
  const src = mode === 'tone' ? toneWords(pool) : pool;
  if (src.length === 0) return null;
  const fresh = src.filter((w) => !avoid.has(w.h));
  const from = fresh.length ? fresh : src;
  const answer = from[Math.floor(rng() * from.length)];
  if (mode === 'tone') return { mode, answer, options: [1, 2, 3, 4], correct: tones(answer.p)[0] - 1 };
  if (mode === 'pinyin') return { mode, answer };
  const options = shuffle([answer, ...distractors(pool, answer, 3, rng)], rng);
  return { mode, answer, options, correct: options.indexOf(answer) };
}
