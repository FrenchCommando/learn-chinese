// The word and phrase lists. Each topic file holds a small array of entries:
//   { h: characters, p: numbered pinyin ("ni3 hao3"), e: English }
// Words are the HSK 1 and HSK 2 lists (the 2010 HSK, 150 words per level);
// test/data.test.mjs checks every entry.

import people from './people.js';
import time from './time.js';
import places from './places.js';
import daily from './daily.js';
import verbs from './verbs.js';
import grammar from './grammar.js';
import people2 from './hsk2-people.js';
import time2 from './hsk2-time.js';
import places2 from './hsk2-places.js';
import food2 from './hsk2-food.js';
import activities2 from './hsk2-activities.js';
import grammar2 from './hsk2-grammar.js';
import describe2 from './hsk2-describe.js';
import phrases1 from './phrases1.js';
import phrases2 from './phrases2.js';

export const LEVELS = [
  { id: 1, label: 'HSK 1' },
  { id: 2, label: 'HSK 2' },
];

export const TOPICS = [
  { id: 'people', level: 1, label: 'People', words: people },
  { id: 'time', level: 1, label: 'Numbers & time', words: time },
  { id: 'places', level: 1, label: 'Places & things', words: places },
  { id: 'daily', level: 1, label: 'Food & description', words: daily },
  { id: 'verbs', level: 1, label: 'Verbs', words: verbs },
  { id: 'grammar', level: 1, label: 'Grammar & set phrases', words: grammar },
  { id: 'people2', level: 2, label: 'People & body', words: people2 },
  { id: 'time2', level: 2, label: 'Numbers & time', words: time2 },
  { id: 'places2', level: 2, label: 'Places & directions', words: places2 },
  { id: 'food2', level: 2, label: 'Food, things & weather', words: food2 },
  { id: 'activities2', level: 2, label: 'Activities', words: activities2 },
  { id: 'grammar2', level: 2, label: 'Grammar words', words: grammar2 },
  { id: 'describe2', level: 2, label: 'Describing & school', words: describe2 },
];

export const WORDS = TOPICS.flatMap((t) => t.words.map((w) => ({ ...w, topic: t.id, level: t.level, kind: 'word' })));
export const PHRASES = [...phrases1, ...phrases2].map((w) => ({ ...w, topic: 'phrases', kind: 'phrase' }));
export const ALL = [...WORDS, ...PHRASES];
export const wordsAt = (level) => WORDS.filter((w) => w.level === level);
