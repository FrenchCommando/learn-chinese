# learn-chinese: chinese.http.nyc

Learn and practise Mandarin in the browser: the four tones and tone sandhi, the
HSK 1 and 2 word lists and everyday phrases, spaced-repetition flashcards, quizzes
(meaning, characters, pinyin typing, listening, tones), a numbers drill and a
matching game. Audio is the device's own zh-CN speech synthesis. Progress lives
in localStorage. Static site, no build step, works offline once loaded.

## Layout

- `site/js/data/` — the word and phrase lists, in small files (`{ h, p, e }`:
  characters, numbered pinyin such as `ni3 hao3`, English). The only place with
  Chinese text; a test keeps it that way.
- `site/js/pinyin.js` — syllable table, tone marks, sandhi, answer checking.
- `site/js/srs.js` — SM-2 style scheduler. `numbers.js` — numbers to Chinese.
- `site/js/quiz.js` — question generation. `app.js` — the views.

## Develop

```sh
npm test           # node --test; also fails if sw.js's file list is stale
npm run precache   # refresh sw.js after changing any file under site/
npm run serve      # http://localhost:8080
```

## Deploy (manual)

Container on `127.0.0.1:3040`, host nginx in front (`deploy/edge-chinese.conf`
has the one-time setup). On the Pi:

```sh
cd ~/learn-chinese && git pull && docker compose up -d --build
```
