// The app: hash routes, one function per view, plain DOM.

import { WORDS, PHRASES, ALL, TOPICS, LEVELS as HSK, wordsAt } from './data/index.js';
import { TONE_EXAMPLES } from './data/tones.js';
import * as py from './pinyin.js';
import * as srs from './srs.js';
import { MODES, makeQuestion, shuffle, toneWords } from './quiz.js';
import { speak, stop, hasVoice, supported, onVoices, voiceName } from './speech.js';
import { toChinese, toPinyin, LEVELS, randomNumber } from './numbers.js';
import { state, save, reset } from './store.js';

const app = document.getElementById('app');
const S = state.settings;
const ROUND = 10;

// ---------- DOM helpers ----------

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
}

// Views add their content through this, so nested arrays and null/false
// (optional parts) are handled the same way h() handles children.
const clean = (kids) => kids.flat(Infinity).filter((k) => k != null && k !== false);
const mount = (...kids) => app.append(...clean(kids));
const fill = (el, ...kids) => el.replaceChildren(...clean(kids));

const say = (text) => speak(text, S.rate);

// One key handler at a time, owned by the current view.
let keyHandler = null;
document.addEventListener('keydown', (ev) => {
  if (!keyHandler || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const typing = ev.target instanceof HTMLInputElement || ev.target instanceof HTMLSelectElement;
  if (typing && ev.key !== 'Enter') return;
  keyHandler(ev);
});

const toneClass = (t) => (S.colours && t ? `t${t}` : '');

function hanziEl(entry, cls = 'hz') {
  return h('span', { class: cls, lang: 'zh-CN' },
    py.colourPieces(entry.h, entry.p).map((x) => h('span', { class: toneClass(x.tone) }, x.text)));
}

function pinyinEl(entry, p = entry.p) {
  const joined = entry.kind !== 'phrase';
  const parts = py.displayParts(p, { numbers: S.numbers, joined });
  const t = py.tones(p);
  return h('span', { class: 'py' }, parts.flatMap((s, i) => [
    i > 0 && !joined ? ' ' : null,
    h('span', { class: toneClass(t[i]) }, s),
  ]));
}

// Spoken form, when the sandhi rules change it.
function spokenEl(entry) {
  const sp = py.sandhi(entry.h, entry.p);
  return sp === entry.p ? null : h('span', { class: 'spoken small muted' }, 'said ', pinyinEl(entry, sp));
}

function playBtn(text, label = 'Play') {
  return h('button', { class: 'play', type: 'button', title: label, 'aria-label': label, onclick: (ev) => { ev.stopPropagation(); say(text); } }, '▶');
}

function voiceNote() {
  const el = h('p', { class: 'voice-note note' });
  updateVoiceNote(el);
  return el;
}
function updateVoiceNote(el) {
  if (!supported()) el.textContent = 'This browser has no speech synthesis, so there is no audio. The rest works.';
  else if (!hasVoice()) el.textContent = 'No Chinese voice found, audio may be silent or wrong. Install one: Windows Settings > Time & language > Speech > Add voices > Chinese (Simplified); on Android, Google Text-to-speech > Install voice data > Chinese; on iPhone, Settings > Accessibility > Spoken Content > Voices > Chinese.';
  el.hidden = supported() && hasVoice();
}
onVoices(() => document.querySelectorAll('.voice-note').forEach(updateVoiceNote));

function chips(options, current, onpick) {
  return h('div', { class: 'chips', role: 'group' }, options.map(([id, label]) =>
    h('button', { type: 'button', class: id === current ? 'chip on' : 'chip', 'aria-pressed': String(id === current), onclick: () => onpick(id) }, label)));
}

// Decks: one per HSK level ('hsk1', 'hsk2'), the phrases, or everything.
// Unknown ids (such as 'words', stored before HSK 2 was added) mean HSK 1.
function deckPool(deck) {
  if (deck === 'phrases') return PHRASES;
  if (deck === 'all') return ALL;
  const level = HSK.find((l) => `hsk${l.id}` === deck)?.id ?? 1;
  return wordsAt(level);
}
const DECKS = [...HSK.map((l) => [`hsk${l.id}`, `${l.label} (${wordsAt(l.id).length})`]), ['phrases', `Phrases (${PHRASES.length})`], ['all', 'All']];
// One-syllable words for the tone drill: common ones only, so the answer
// is a word worth knowing.
const TONE_POOL = WORDS.filter((w) => w.level <= 3);
const knownDeck =(deck) => (DECKS.some(([id]) => id === deck) ? deck : 'hsk1');
S.deck = knownDeck(S.deck);
S.quizDeck = knownDeck(S.quizDeck);
S.matchDeck = knownDeck(S.matchDeck) === 'phrases' ? 'hsk1' : knownDeck(S.matchDeck);

// ---------- views ----------

function home() {
  const st = srs.stats(ALL.map((w) => w.h), state.srs, Date.now());
  const tile = (href, title, text) => h('a', { class: 'tile', href }, h('strong', null, title), h('span', { class: 'small muted' }, text));
  mount(
    h('h1', null, 'Learn Mandarin, a few minutes a day'),
    h('p', { class: 'lead' }, `Start with the four tones, then the ${WORDS.length.toLocaleString('en-US')} words of HSK 1 to 6 and ${PHRASES.length} everyday phrases. Flashcards come back just before you forget them; quizzes and games mix it up.`),
    voiceNote(),
    h('div', { class: 'tiles' },
      tile('#tones', 'Tones', 'The four tones, sandhi, and a listening drill'),
      tile('#words', 'Words', 'HSK 1 to 6, and phrases. Search, tap to hear.'),
      tile('#cards', 'Flashcards', st.seen ? `${st.due} due, ${st.unseen} new` : 'Spaced repetition. Start here daily.'),
      tile('#quiz', 'Quiz', 'Meaning, characters, pinyin, listening'),
      tile('#numbers', 'Numbers', 'Read and hear numbers up to 99,999,999'),
      tile('#match', 'Match', 'Pair characters with meanings against the clock'),
    ),
  );
}

// Tone contours on the 5-level Chao scale.
const CONTOURS = { 1: [5, 5], 2: [3, 5], 3: [2, 1, 4], 4: [5, 1] };
const TONE_NAMES = { 1: 'high and level', 2: 'rising', 3: 'low, dipping', 4: 'falling' };

function svg(tag, attrs, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
}

const chaoY = (level) => 72 - (level - 1) * 15;

function contour(t) {
  const pts = CONTOURS[t];
  return svg('svg', { viewBox: '0 0 120 84', class: 'contour', 'aria-hidden': 'true' },
    ...[1, 2, 3, 4, 5].map((l) => svg('line', { x1: 6, x2: 114, y1: chaoY(l), y2: chaoY(l), class: 'grid' })),
    svg('polyline', { points: pts.map((l, i) => `${12 + (i * 96) / (pts.length - 1)},${chaoY(l)}`).join(' '), class: `curve c${t}` }));
}

function tonesView() {
  const RULES = {
    '33': ['Two 3rd tones in a row', 'The first one rises like a 2nd tone. In a longer run of 3rd tones, all but the last usually change.'],
    bu: ['bù before a 4th tone', 'becomes bú.'],
    yi: ['yī before another syllable', 'becomes yí before a 4th tone and yì before tones 1 to 3. Counting and ordinals keep yī.'],
  };
  const examples = { '33': [], bu: [], yi: [] };
  for (const e of ALL) for (const c of py.sandhiChanges(e.h, e.p)) if (!examples[c.rule].includes(e)) examples[c.rule].push(e);

  const drill = h('div', { class: 'quiz' });
  mount(
    h('h1', null, 'Tones'),
    h('p', null, 'Mandarin syllables carry a pitch contour, and the contour is part of the word: the same syllable with another tone is another word. Pinyin marks the tone over the main vowel; this site colours each tone too.'),
    voiceNote(),
    h('div', { class: 'tone-grid' }, TONE_EXAMPLES.map((ex) => {
      const t = py.tones(ex.p)[0];
      return h('div', { class: `tone-card` },
        h('div', { class: 'tone-head' }, h('strong', { class: toneClass(t) }, `${t}${['st', 'nd', 'rd', 'th'][t - 1]} tone`), h('span', { class: 'small muted' }, `${TONE_NAMES[t]}, ${CONTOURS[t].join('')}`)),
        contour(t),
        h('div', { class: 'tone-ex' }, hanziEl({ ...ex, kind: 'word' }, 'hz big'), pinyinEl({ ...ex, kind: 'word' }), h('span', { class: 'muted' }, ex.e), playBtn(ex.h)));
    })),
    h('p', null, 'The neutral tone (unmarked in pinyin, 5 in numbers) is short and light, its pitch set by the syllable before: ', h('em', null, 'ma'), ' in a question, the second ', h('em', null, 'ma'), ' of māma.'),
    h('h2', null, 'Tone changes (sandhi)'),
    h('p', null, 'Dictionaries give each syllable its own tone. In speech some of them change. The word list shows the dictionary tones, with the spoken form underneath when it differs.'),
    Object.entries(RULES).map(([rule, [title, text]]) => h('section', { class: 'rule' },
      h('h3', null, title), h('p', null, text),
      examples[rule].length > 0 && h('ul', { class: 'examples' }, examples[rule].slice(0, 6).map((e) =>
        h('li', null, hanziEl(e), ' ', pinyinEl(e), ' → ', pinyinEl(e, py.sandhi(e.h, e.p)), ' ', h('span', { class: 'muted' }, e.e), ' ', playBtn(e.h)))))),
    h('h2', null, 'Listening drill'),
    h('p', null, `Hear a one-syllable word and pick its tone. ${toneWords(TONE_POOL).length} words in the pool, from HSK 1 to 3.`),
    drill,
  );
  runQuiz(drill, 'tone', TONE_POOL);
}

// Tabs: #words (HSK 1), #words/<n> (HSK n), #words/phrases. The search box
// looks through every level and the phrases, whatever the tab.
const ROW_LIMIT = 200;

function wordsView(arg) {
  const tab = arg === 'phrases' ? 'phrases' : HSK.find((l) => String(l.id) === arg)?.id ?? 1;
  const levelWords = tab === 'phrases' ? [] : wordsAt(tab);
  const levelTopics = TOPICS.filter((t) => t.level === tab);
  let topic = 'all';
  let query = '';
  let limit = ROW_LIMIT;
  const list = h('div', { class: 'list' });

  function matches(w, q) {
    const plain = q.replace(/[1-5]/g, '').replace(/\s+/g, '');
    return w.h.includes(query.trim()) || w.e.toLowerCase().includes(q)
      || py.toneless(w.p).replace(/\s+/g, '').includes(plain) || w.p.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''));
  }

  function rows() {
    const q = query.trim().toLowerCase();
    const pool = q ? ALL : tab === 'phrases' ? PHRASES : levelWords.filter((w) => topic === 'all' || w.topic === topic);
    const hits = q ? pool.filter((w) => matches(w, q)) : pool;
    const shown = hits.slice(0, limit);
    fill(list,
      shown.map((w) => {
        const st = state.srs[w.h];
        return h('div', { class: 'row', role: 'button', tabindex: '0', onclick: () => say(w.h), onkeydown: (ev) => { if (ev.key === 'Enter') say(w.h); } },
          hanziEl(w, 'hz'),
          h('div', { class: 'row-text' }, pinyinEl(w), spokenEl(w), h('span', { class: 'en' }, w.e), q && w.level ? h('span', { class: 'small muted' }, `HSK ${w.level}`) : null),
          h('span', { class: st ? (st.interval >= 21 ? 'dot mature' : 'dot seen') : 'dot', title: st ? `next review in ${Math.max(0, Math.round((st.due - Date.now()) / srs.DAY))} d` : 'not studied yet' }),
          playBtn(w.h));
      }),
      hits.length === 0 && h('p', { class: 'muted' }, 'Nothing matches.'),
      hits.length > shown.length && h('button', { type: 'button', onclick: () => { limit = Infinity; rows(); } }, `Show all ${hits.length}`));
  }

  const topicChips = h('div');
  function renderChips() {
    topicChips.replaceChildren(chips([['all', 'All'], ...levelTopics.map((t) => [t.id, t.label])], topic, (id) => { topic = id; limit = ROW_LIMIT; renderChips(); rows(); }));
  }
  mount(
    h('h1', null, tab === 'phrases' ? 'Phrases' : 'Words'),
    h('div', { class: 'tabs' },
      HSK.map((l) => h('a', { href: l.id === 1 ? '#words' : `#words/${l.id}`, class: tab === l.id ? 'on' : '' }, `${l.label} (${wordsAt(l.id).length})`)),
      h('a', { href: '#words/phrases', class: tab === 'phrases' ? 'on' : '' }, `Phrases (${PHRASES.length})`)),
    levelTopics.length > 1 && topicChips,
    tab > 2 && h('p', { class: 'small muted' }, 'Most frequent words first.'),
    h('input', { type: 'search', class: 'search', placeholder: 'Search all levels: English, pinyin or characters', 'aria-label': 'Search', oninput: (ev) => { query = ev.target.value; limit = ROW_LIMIT; rows(); } }),
    h('p', { class: 'small muted' }, 'Tap a row to hear it. The dot shows flashcard progress: grey not studied, blue learning, green known.'),
    list,
  );
  if (levelTopics.length > 1) renderChips();
  rows();
}

function cardsView() {
  const box = h('div');
  mount(h('h1', null, 'Flashcards'), voiceNote(), box);
  overview();

  function overview() {
    keyHandler = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); start(); } };
    const ids = deckPool(S.deck).map((w) => w.h);
    const now = Date.now();
    const st = srs.stats(ids, state.srs, now);
    const q = srs.queue(ids, state.srs, now, S.newPerSession);
    const nextDue = ids.map((id) => state.srs[id]?.due).filter((d) => d > now).sort((a, b) => a - b)[0];
    fill(box,
      chips(DECKS, S.deck, (id) => { S.deck = id; save(); overview(); }),
      h('div', { class: 'stats' },
        h('div', null, h('strong', null, st.due), h('span', null, 'due')),
        h('div', null, h('strong', null, Math.min(st.unseen, S.newPerSession)), h('span', null, 'new today')),
        h('div', null, h('strong', null, st.seen - st.mature), h('span', null, 'learning')),
        h('div', null, h('strong', null, st.mature), h('span', null, 'known'))),
      q.length
        ? h('button', { class: 'primary', type: 'button', onclick: start }, `Study ${q.length} card${q.length === 1 ? '' : 's'}`)
        : h('p', null, `All done for now.${nextDue ? ` Next card due ${when(nextDue - now)}.` : ''}`),
      !q.length && st.unseen ? h('button', { type: 'button', onclick: () => start(true) }, `Learn ${Math.min(st.unseen, S.newPerSession)} more new cards`) : null,
      h('p', { class: 'small muted' }, `Cards show ${S.front === 'english' ? 'the English' : 'the characters'} first (change in Settings). Grade honestly: Again brings the card back in 10 minutes, Good spaces it out, Easy spaces it further. Keys: space to flip, 1-4 to grade.`),
    );
  }

  function start(extra = false) {
    const ids = deckPool(S.deck).map((w) => w.h);
    const now = Date.now();
    let q = srs.queue(ids, state.srs, now, S.newPerSession);
    if (extra && !q.length) q = ids.filter((id) => !state.srs[id]).slice(0, S.newPerSession);
    if (!q.length) return;
    const byId = new Map(ALL.map((w) => [w.h, w]));
    let done = 0;
    show();

    function show() {
      if (!q.length) {
        keyHandler = null;
        box.replaceChildren(h('p', { class: 'lead' }, `Session done: ${done} review${done === 1 ? '' : 's'}.`), h('button', { type: 'button', class: 'primary', onclick: overview }, 'Back'));
        return;
      }
      const id = q[0];
      const w = byId.get(id);
      const card = state.srs[id] ?? srs.newCard();
      const englishFirst = S.front === 'english';
      const back = h('div', { class: 'card-back', hidden: true },
        englishFirst ? hanziEl(w, 'hz huge') : null,
        h('div', null, pinyinEl(w), ' ', playBtn(w.h)), spokenEl(w),
        englishFirst ? null : h('div', { class: 'en big' }, w.e));
      const grades = h('div', { class: 'grades', hidden: true }, srs.GRADES.map((g, i) =>
        h('button', { type: 'button', class: `grade g${i}`, onclick: () => grade(i) }, h('strong', null, g), h('span', { class: 'small' }, srs.nextLabel(card, i, Date.now())))));
      const flipBtn = h('button', { type: 'button', class: 'primary', onclick: flip }, 'Show');
      box.replaceChildren(
        h('p', { class: 'small muted' }, `${q.length} left${state.srs[id] ? '' : ' · new card'}`),
        h('div', { class: 'card', onclick: () => back.hidden && flip() },
          englishFirst ? h('div', { class: 'en huge' }, w.e) : hanziEl(w, 'hz huge'),
          back),
        flipBtn, grades);
      let flipped = false;
      function flip() {
        if (flipped) return;
        flipped = true;
        back.hidden = false; grades.hidden = false; flipBtn.hidden = true;
        say(w.h);
      }
      function grade(i) {
        state.srs[id] = srs.review(card, i, Date.now());
        save();
        done += 1;
        q.shift();
        if (i === 0) q.push(id);
        show();
      }
      keyHandler = (ev) => {
        if (!flipped && (ev.key === ' ' || ev.key === 'Enter')) { ev.preventDefault(); flip(); } else if (flipped && /^[1-4]$/.test(ev.key)) grade(Number(ev.key) - 1);
      };
    }
  }
}

// After an answer, bring the Next button on screen (on a phone the feedback
// lands below the fold) and, after typing, give it focus so Enter goes on.
function revealNext(feedback, focus) {
  const btn = feedback.querySelector('.next');
  setTimeout(() => {
    if (focus) btn.focus({ preventScroll: true });
    btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, 0);
}

function when(ms) {
  if (ms < 3600e3) return `in ${Math.max(1, Math.round(ms / 60e3))} min`;
  if (ms < srs.DAY) return `in ${Math.round(ms / 3600e3)} h`;
  return `in ${Math.round(ms / srs.DAY)} d`;
}

function quizView(arg) {
  if (arg && MODES[arg]) {
    const box = h('div', { class: 'quiz' });
    const deckRow = arg === 'tone' ? null : chips(DECKS, S.quizDeck, (id) => { S.quizDeck = id; save(); route(); });
    mount(h('p', null, h('a', { href: '#quiz' }, '← All quizzes')), h('h1', null, MODES[arg].label), h('p', { class: 'muted' }, MODES[arg].hint), deckRow, box);
    runQuiz(box, arg, arg === 'tone' ? TONE_POOL : deckPool(S.quizDeck));
    return;
  }
  mount(h('h1', null, 'Quiz'), voiceNote(), h('div', { class: 'tiles' }, Object.entries(MODES).map(([id, m]) =>
    h('a', { class: 'tile', href: `#quiz/${id}` }, h('strong', null, m.label), h('span', { class: 'small muted' }, m.hint),
      state.best[`quiz-${id}`] != null ? h('span', { class: 'small' }, `Best ${state.best[`quiz-${id}`]}/${ROUND}`) : null))));
}

function runQuiz(box, mode, pool) {
  let n = 0, score = 0;
  const recent = new Set();
  next();

  function next() {
    if (n === ROUND) return finish();
    const q = makeQuestion(pool, mode, Math.random, recent);
    recent.add(q.answer.h);
    if (recent.size > Math.min(30, Math.floor(pool.length / 2))) recent.delete(recent.values().next().value);
    render(q);
  }

  function render(q) {
    const w = q.answer;
    const feedback = h('div', { class: 'feedback', hidden: true });
    let answered = false;
    const prompt = {
      meaning: () => h('div', { class: 'prompt' }, hanziEl(w, 'hz huge'), h('div', null, pinyinEl(w), ' ', playBtn(w.h))),
      hanzi: () => h('div', { class: 'prompt' }, h('div', { class: 'en huge' }, w.e)),
      listen: () => h('div', { class: 'prompt' }, h('button', { type: 'button', class: 'play huge-play', onclick: () => say(w.h), 'aria-label': 'Play again' }, '▶')),
      tone: () => h('div', { class: 'prompt' }, hanziEl({ ...w, p: py.withTone(w.p, 5) }, 'hz huge'), h('div', null, h('span', { class: 'py' }, py.markSyllable(py.withTone(w.p, 5))), ' ', playBtn(w.h))),
      pinyin: () => h('div', { class: 'prompt' }, hanziEl({ ...w, p: py.syllables(w.p).map((s) => py.withTone(s, 5)).join(' ') }, 'hz huge'), h('div', { class: 'en' }, w.e)),
    }[mode]();

    let body;
    if (mode === 'pinyin') {
      const input = h('input', { type: 'text', class: 'answer', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'e.g. ni3hao3 or nǐhǎo', 'aria-label': 'Pinyin' });
      const check = () => {
        if (answered || !input.value.trim()) return;
        const ok = py.checkPinyin(input.value, w.p, w.h, { ignoreTones: S.ignoreTones });
        input.classList.add(ok ? 'right' : 'wrong');
        input.readOnly = true;
        answer(ok);
      };
      body = h('form', { class: 'typing', onsubmit: (ev) => { ev.preventDefault(); check(); } }, input, h('button', { type: 'submit', class: 'primary' }, 'Check'),
        h('p', { class: 'small muted' }, S.ignoreTones ? 'Tones are ignored (Settings).' : 'Tones as numbers (5 or nothing for neutral) or marks; v or u: for ü.'));
      setTimeout(() => input.focus(), 0);
    } else {
      const label = (o, i) => {
        if (mode === 'tone') return h('span', null, h('span', { class: `py ${toneClass(o)}` }, py.markSyllable(py.withTone(w.p, o))), h('span', { class: 'small muted' }, ` ${o}${['st', 'nd', 'rd', 'th'][o - 1]}`));
        if (mode === 'meaning') return o.e;
        return hanziEl(o, 'hz');
      };
      const buttons = q.options.map((o, i) => h('button', { type: 'button', class: 'option', onclick: () => pick(i) }, h('span', { class: 'key' }, i + 1), label(o, i)));
      const pick = (i) => {
        if (answered) return;
        buttons[q.correct].classList.add('right');
        if (i !== q.correct) buttons[i].classList.add('wrong');
        buttons.forEach((b) => { b.disabled = true; });
        answer(i === q.correct);
      };
      body = h('div', { class: mode === 'tone' ? 'options four' : 'options' }, buttons);
      keyHandler = (ev) => {
        if (!answered && /^[1-4]$/.test(ev.key)) pick(Number(ev.key) - 1);
        else if (answered && ev.key === 'Enter') { ev.preventDefault(); next(); }
        else if (ev.key === 'r' || ev.key === 'R') say(w.h);
      };
    }

    function answer(ok) {
      answered = true;
      n += 1;
      if (ok) score += 1;
      if (mode !== 'listen' && mode !== 'tone') say(w.h);
      feedback.hidden = false;
      feedback.className = ok ? 'feedback ok' : 'feedback no';
      feedback.replaceChildren(
        h('strong', null, ok ? 'Right' : 'Not quite'),
        h('div', { class: 'entry' }, hanziEl(w, 'hz big'), h('div', null, pinyinEl(w), ' ', playBtn(w.h)), spokenEl(w), h('div', { class: 'en' }, w.e)),
        h('button', { type: 'button', class: 'primary next', onclick: next }, n === ROUND ? 'See score' : 'Next'));
      revealNext(feedback, mode === 'pinyin');
      if (mode === 'pinyin') keyHandler = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); next(); } };
    }

    box.replaceChildren(h('p', { class: 'small muted progress' }, `Question ${n + 1} of ${ROUND} · ${score} right`), prompt, body, feedback);
    if (mode === 'listen' || mode === 'tone') say(w.h);
  }

  function finish() {
    keyHandler = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); restart(); } };
    const key = `quiz-${mode}`;
    const best = Math.max(score, state.best[key] ?? 0);
    state.best[key] = best;
    save();
    box.replaceChildren(h('p', { class: 'lead' }, `${score} / ${ROUND}`), h('p', { class: 'muted' }, score === best ? 'Your best yet.' : `Best: ${best} / ${ROUND}`),
      h('button', { type: 'button', class: 'primary', onclick: restart }, 'Another round'));
  }
  function restart() { n = 0; score = 0; next(); }
}

function numbersView() {
  const NUM_MODES = [['read', 'Read'], ['listen', 'Listen'], ['pick', 'Pick the characters']];
  let streak = 0;
  const box = h('div', { class: 'quiz' });
  const controls = h('div');
  function renderControls() {
    controls.replaceChildren(
      chips(LEVELS.map((l) => [l.id, l.label]), S.numLevel, (id) => { S.numLevel = id; save(); streak = 0; renderControls(); next(); }),
      chips(NUM_MODES, S.numMode, (id) => { S.numMode = id; save(); streak = 0; renderControls(); next(); }));
  }
  mount(h('h1', null, 'Numbers'),
    h('p', null, 'Chinese numbers are regular: 11 is ten-one, 20 is two-ten, and above 9,999 they count in wàn (ten thousand), so 100,000 is ten wàn. A gap of zeros inside a number is read as one líng.'),
    voiceNote(), controls, box);
  renderControls();
  next();

  function next() {
    const n = randomNumber(S.numLevel);
    const entry = { h: toChinese(n), p: toPinyin(n), e: n.toLocaleString('en-US'), kind: 'phrase' };
    const feedback = h('div', { class: 'feedback', hidden: true });
    let answered = false;
    const bestKey = `numbers-${S.numLevel}-${S.numMode}`;
    const head = h('p', { class: 'small muted progress' }, `Streak ${streak} · best ${state.best[bestKey] ?? 0}`);

    function answer(ok) {
      answered = true;
      streak = ok ? streak + 1 : 0;
      if (streak > (state.best[bestKey] ?? 0)) { state.best[bestKey] = streak; save(); }
      if (S.numMode !== 'listen') say(entry.h);
      feedback.hidden = false;
      feedback.className = ok ? 'feedback ok' : 'feedback no';
      feedback.replaceChildren(h('strong', null, ok ? 'Right' : 'Not quite'),
        h('div', { class: 'entry' }, h('div', { class: 'en big' }, entry.e), hanziEl(entry, 'hz big'), h('div', null, pinyinEl(entry), ' ', playBtn(entry.h))),
        h('button', { type: 'button', class: 'primary next', onclick: next }, 'Next'));
      revealNext(feedback, true);
      keyHandler = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); next(); } };
    }

    let body;
    if (S.numMode === 'pick') {
      const opts = new Set([n]);
      for (let k = 0; opts.size < 4 && k < 50; k++) opts.add(randomNumber(S.numLevel));
      const options = shuffle([...opts]);
      const correct = options.indexOf(n);
      const buttons = options.map((o, i) => h('button', { type: 'button', class: 'option', onclick: () => pick(i) }, h('span', { class: 'key' }, i + 1), h('span', { class: 'hz', lang: 'zh-CN' }, toChinese(o))));
      const pick = (i) => {
        if (answered) return;
        buttons[correct].classList.add('right');
        if (i !== correct) buttons[i].classList.add('wrong');
        buttons.forEach((b) => { b.disabled = true; });
        answer(i === correct);
      };
      body = h('div', null, h('div', { class: 'prompt' }, h('div', { class: 'en huge' }, entry.e)), h('div', { class: 'options' }, buttons));
      keyHandler = (ev) => { if (!answered && /^[1-4]$/.test(ev.key)) pick(Number(ev.key) - 1); };
    } else {
      const input = h('input', { type: 'text', inputmode: 'numeric', class: 'answer', autocomplete: 'off', placeholder: 'Type the number', 'aria-label': 'Number' });
      const prompt = S.numMode === 'read'
        ? h('div', { class: 'prompt' }, h('span', { class: 'hz huge', lang: 'zh-CN' }, entry.h))
        : h('div', { class: 'prompt' }, h('button', { type: 'button', class: 'play huge-play', onclick: () => say(entry.h), 'aria-label': 'Play again' }, '▶'));
      body = h('div', null, prompt, h('form', { class: 'typing', onsubmit: (ev) => {
        ev.preventDefault();
        if (answered || !input.value.trim()) return;
        const ok = Number(input.value.replace(/[\s,._]/g, '')) === n;
        input.classList.add(ok ? 'right' : 'wrong');
        input.readOnly = true;
        answer(ok);
      } }, input, h('button', { type: 'submit', class: 'primary' }, 'Check')));
      keyHandler = null;
      setTimeout(() => input.focus(), 0);
      if (S.numMode === 'listen') say(entry.h);
    }
    box.replaceChildren(head, body, feedback);
  }
}

function matchView() {
  const PAIRS = 6;
  const box = h('div');
  const controls = h('div');
  function renderControls() {
    controls.replaceChildren(
      chips(DECKS.filter(([id]) => id !== 'phrases'), S.matchDeck, (id) => { S.matchDeck = id; save(); renderControls(); round(); }),
      chips([['english', 'Characters ↔ English'], ['pinyin', 'Characters ↔ pinyin']], S.matchWith, (id) => { S.matchWith = id; save(); renderControls(); round(); }));
  }
  const pool = () => (S.matchDeck === 'all' ? WORDS : deckPool(S.matchDeck));
  mount(h('h1', null, 'Match'), h('p', { class: 'muted' }, `Pair all ${PAIRS} as fast as you can. Mistakes add 3 seconds.`), controls, box);
  renderControls();
  round();

  function round() {
    keyHandler = null;
    const picked = [];
    for (const w of shuffle(pool())) {
      if (picked.length === PAIRS) break;
      if (!picked.some((p) => p.e === w.e || p.h === w.h || py.toneless(p.p) === py.toneless(w.p))) picked.push(w);
    }
    let sel = null, left = PAIRS, mistakes = 0, t0 = 0;
    const timer = h('span', null, '0.0 s');
    let tick = 0;
    const btn = (w, side) => h('button', { type: 'button', class: 'tile-btn', onclick: (ev) => choose(ev.currentTarget, w, side) },
      side === 'l' ? hanziEl(w, 'hz') : S.matchWith === 'english' ? w.e : pinyinEl(w));
    const lefts = shuffle(picked).map((w) => btn(w, 'l'));
    const rights = shuffle(picked).map((w) => btn(w, 'r'));
    const bestKey = `match-${S.matchDeck}-${S.matchWith}`;
    box.replaceChildren(h('p', { class: 'small muted progress' }, timer, ` · best ${state.best[bestKey] ? `${state.best[bestKey].toFixed(1)} s` : '—'}`),
      h('div', { class: 'match' }, h('div', null, lefts), h('div', null, rights)));

    function choose(el, w, side) {
      if (el.classList.contains('done')) return;
      if (!t0) { t0 = performance.now(); tick = setInterval(() => { if (!box.isConnected) clearInterval(tick); else timer.textContent = `${((performance.now() - t0) / 1000 + mistakes * 3).toFixed(1)} s`; }, 100); }
      if (side === 'l') say(w.h);
      if (!sel || sel.side === side) {
        sel?.el.classList.remove('sel');
        sel = { el, w, side };
        el.classList.add('sel');
        return;
      }
      if (sel.w === w) {
        for (const x of [sel.el, el]) { x.classList.remove('sel'); x.classList.add('done'); x.disabled = true; }
        if (side === 'r') say(w.h);
        sel = null;
        left -= 1;
        if (left === 0) finish();
      } else {
        mistakes += 1;
        const a = sel.el;
        a.classList.remove('sel');
        for (const x of [a, el]) { x.classList.add('wrong'); setTimeout(() => x.classList.remove('wrong'), 500); }
        sel = null;
      }
    }

    function finish() {
      clearInterval(tick);
      const secs = (performance.now() - t0) / 1000 + mistakes * 3;
      const best = state.best[bestKey];
      if (!best || secs < best) { state.best[bestKey] = secs; save(); }
      timer.textContent = `${secs.toFixed(1)} s`;
      box.append(h('p', { class: 'lead' }, `${secs.toFixed(1)} s, ${mistakes} mistake${mistakes === 1 ? '' : 's'}${!best || secs < best ? ' · new best' : ''}`),
        h('button', { type: 'button', class: 'primary', onclick: round }, 'Another round'));
      keyHandler = (ev) => { if (ev.key === 'Enter') round(); };
    }
  }
}

function settingsView() {
  const check = (key, label) => h('label', { class: 'setting' }, h('input', { type: 'checkbox', checked: S[key], onchange: (ev) => { S[key] = ev.target.checked; save(); } }), ' ', label);
  const select = (key, label, opts) => h('label', { class: 'setting' }, `${label} `, h('select', { onchange: (ev) => { const v = ev.target.value; S[key] = Number.isNaN(Number(v)) ? v : Number(v); save(); } },
    opts.map(([v, text]) => h('option', { value: v, selected: S[key] === v }, text))));
  const voice = h('p', { class: 'small muted' });
  const updateVoice = () => { voice.textContent = hasVoice() ? `Voice: ${voiceName()}` : supported() ? 'No Chinese voice installed.' : 'No speech synthesis in this browser.'; };
  updateVoice();
  onVoices(updateVoice);
  const st = srs.stats(ALL.map((w) => w.h), state.srs, Date.now());
  mount(h('h1', null, 'Settings'),
    h('div', { class: 'settings' },
      check('numbers', 'Show pinyin with tone numbers (ni3 hao3) instead of marks'),
      check('colours', 'Colour characters and pinyin by tone'),
      check('ignoreTones', 'Pinyin typing: accept answers without tones'),
      select('front', 'Flashcard front', [['hanzi', 'Characters'], ['english', 'English']]),
      select('newPerSession', 'New flashcards per session', [[5, '5'], [10, '10'], [20, '20'], [30, '30']]),
      select('rate', 'Speech speed', [[0.6, 'Slow'], [0.8, 'Learner'], [1, 'Normal']]),
      h('div', null, h('button', { type: 'button', onclick: () => say(TONE_EXAMPLES.map((t) => t.h).join('')) }, 'Test the voice'), voice),
      voiceNote(),
    ),
    h('h2', null, 'Progress'),
    h('p', null, `${st.seen} of ${st.total} cards studied, ${st.mature} known. Everything is stored in this browser only.`),
    h('button', { type: 'button', class: 'danger', onclick: () => { if (confirm('Erase all flashcard progress and best scores?')) { reset(); route(); } } }, 'Reset progress'));
}

// ---------- routing ----------

const ROUTES = { home, tones: tonesView, words: wordsView, cards: cardsView, quiz: quizView, numbers: numbersView, match: matchView, settings: settingsView };

function route() {
  const [name, arg] = location.hash.slice(1).split('/');
  const view = ROUTES[name] ? name : 'home';
  keyHandler = null;
  stop();
  app.replaceChildren();
  app.dataset.view = view;
  for (const a of document.querySelectorAll('nav a')) a.classList.toggle('active', a.getAttribute('href') === `#${view}`);
  ROUTES[view](arg);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
