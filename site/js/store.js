// Everything the app remembers, in one localStorage entry.

const KEY = 'chinese.v1';

export const DEFAULTS = {
  settings: {
    numbers: false, // show pinyin as tone numbers instead of tone marks
    colours: true, // colour characters and pinyin by tone
    rate: 0.8, // speech rate
    newPerSession: 10,
    front: 'hanzi', // flashcard front: 'hanzi' or 'english'
    ignoreTones: false, // pinyin typing: accept answers without tones
    deck: 'hsk1', // flashcard deck: 'hsk1', 'hsk2', 'phrases' or 'all'
    quizDeck: 'hsk1',
    matchDeck: 'hsk1', // as deck, without 'phrases'
    numLevel: 'tens', // numbers.js LEVELS id
    numMode: 'read', // 'read', 'listen' or 'pick'
    matchWith: 'english', // match game right column: 'english' or 'pinyin'
  },
  srs: {}, // card id (the characters) -> state from srs.js
  best: {}, // best scores and times, keyed by game
};

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { ...DEFAULTS, ...raw, settings: { ...DEFAULTS.settings, ...raw.settings } };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

export const state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode or full: keep going in memory */ }
}

export function reset() {
  localStorage.removeItem(KEY);
  Object.assign(state, structuredClone(DEFAULTS));
}
