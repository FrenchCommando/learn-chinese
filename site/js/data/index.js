// The word and phrase lists. Each topic file holds a small array of entries:
//   { h: characters, p: numbered pinyin ("ni3 hao3"), e: English }
// Words are the HSK 1 list; test/data.test.mjs checks every entry.

import people from './people.js';
import time from './time.js';
import places from './places.js';
import daily from './daily.js';
import verbs from './verbs.js';
import grammar from './grammar.js';
import phrases1 from './phrases1.js';
import phrases2 from './phrases2.js';

export const TOPICS = [
  { id: 'people', label: 'People', words: people },
  { id: 'time', label: 'Numbers & time', words: time },
  { id: 'places', label: 'Places & things', words: places },
  { id: 'daily', label: 'Food & description', words: daily },
  { id: 'verbs', label: 'Verbs', words: verbs },
  { id: 'grammar', label: 'Grammar & set phrases', words: grammar },
];

export const WORDS = TOPICS.flatMap((t) => t.words.map((w) => ({ ...w, topic: t.id, kind: 'word' })));
export const PHRASES = [...phrases1, ...phrases2].map((w) => ({ ...w, topic: 'phrases', kind: 'phrase' }));
export const ALL = [...WORDS, ...PHRASES];
