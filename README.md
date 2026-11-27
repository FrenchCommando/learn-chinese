# learn-chinese: chinese.http.nyc

Learn and practise Mandarin in the browser: the four tones and tone sandhi, all
5,000 words of HSK 1 to 6 and everyday phrases, spaced-repetition flashcards,
quizzes (meaning, characters, pinyin typing, listening, tones), a numbers drill
and a matching game. Audio is the device's own zh-CN speech synthesis. Progress
lives in localStorage. Static site, no build step, works offline once loaded.

## Layout

- `site/js/data/` — the word and phrase lists (`{ h, p, e }`: characters,
  numbered pinyin such as `ni3 hao3` with dictionary tones, English). The only
  place with Chinese text; a test keeps it that way.
  - HSK 1-2 and the phrases: hand-written, grouped by topic, small files.
  - HSK 3-6 (`hsk3.js` ... `hsk6.js`): generated, see below.
- `site/js/pinyin.js` — syllable table, tone marks, sandhi, answer checking.
- `site/js/srs.js` — SM-2 style scheduler. `numbers.js` — numbers to Chinese.
- `site/js/quiz.js` — question generation. `app.js` — the views.

## Develop

```sh
npm test           # node --test; also fails if sw.js's file list is stale
npm run precache   # refresh sw.js after changing any file under site/
npm run serve      # http://localhost:8080
```

### Regenerating HSK 3-6

Download the six `HSK Official With Definitions 2012 L<n> freqorder.txt` files
from [hskhsk.com's repository](https://github.com/glxxyz/hskhsk.com/tree/main/data/lists)
into a folder as `glx-L1.txt` ... `glx-L6.txt`, then:

```sh
npm run import-hsk -- <folder>
npm run precache
```

The script also reports where the hand-written HSK 1-2 files differ from the
official lists (only deliberate dictionary-tone choices remain).

## Deploy (manual)

Container on `127.0.0.1:3040`, host nginx in front (`deploy/edge-chinese.conf`
has the one-time setup). On the Pi:

```sh
cd ~/learn-chinese && git pull && docker compose up -d --build
```

## Credits

The HSK 2012 word lists, readings and definitions in `site/js/data/hsk3.js` to
`hsk6.js` come from [hskhsk.com](https://github.com/glxxyz/hskhsk.com), whose
definitions derive from CC-CEDICT. Licence of that repository:

> MIT License
>
> Copyright (c) 2020 Alan Davies
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
