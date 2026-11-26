// Pinyin helpers.
//
// Data stores numbered syllables separated by spaces: "ni3 hao3". Tones are
// 1-4, 5 is the neutral tone, v stands for u-umlaut ("nv3"), and an erhua
// syllable carries a trailing r ("nar3") and covers two characters.
//
// This file holds no Chinese text: the two characters the sandhi rules look
// for are written as escapes, and a test checks them against the word list.

const YI = '\u4e00';
const BU = '\u4e0d';
const HAN = /\p{Script=Han}/u;

// Every standard Mandarin syllable, without tone, grouped by initial.
const TABLE = {
  '': 'a ai an ang ao e ei en eng er o ou yi ya yao ye you yan yin yang ying yong wu wa wo wai wei wan wen wang weng yu yue yuan yun',
  b: 'ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu',
  p: 'pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu',
  m: 'ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu',
  f: 'fa fan fang fei fen feng fo fou fu',
  d: 'da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo',
  t: 'ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo',
  n: 'na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nv nve',
  l: 'la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu long lou lu luan lun luo lv lve',
  g: 'ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo',
  k: 'ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo',
  h: 'ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo',
  j: 'ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun',
  q: 'qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun',
  x: 'xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun',
  zh: 'zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo',
  ch: 'cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo',
  sh: 'sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo',
  r: 'ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo',
  z: 'za zai zan zang zao ze zei zen zeng zi zong zou zu zuan zui zun zuo',
  c: 'ca cai can cang cao ce cen ceng ci cong cou cu cuan cui cun cuo',
  s: 'sa sai san sang sao se sen seng si song sou su suan sui sun suo',
};

export const SYLLABLES = new Set(Object.values(TABLE).flatMap((s) => s.split(' ')));

const NUMBERED = /^([a-z]+)([1-5])$/;

export function parseSyllable(s) {
  const m = NUMBERED.exec(s);
  if (!m) return null;
  const base = m[1];
  const erhua = !SYLLABLES.has(base) && base.endsWith('r') && SYLLABLES.has(base.slice(0, -1));
  if (!SYLLABLES.has(base) && !erhua) return null;
  return { base, tone: Number(m[2]), erhua };
}

export const isValidSyllable = (s) => parseSyllable(s) !== null;

export const syllables = (p) => p.trim().split(/\s+/);

export const tones = (p) => syllables(p).map((s) => parseSyllable(s)?.tone ?? 5);

export const withTone = (s, tone) => s.replace(/[1-5]$/, String(tone));

const MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', v: 'ǖǘǚǜ' };

// Tone mark goes on a or e if present, on the o of ou, otherwise on the last vowel.
export function markSyllable(s) {
  const m = NUMBERED.exec(s);
  if (!m) return s;
  const base = m[1];
  const tone = Number(m[2]);
  let i = -1;
  if (tone !== 5) {
    i = base.indexOf('a');
    if (i < 0) i = base.indexOf('e');
    if (i < 0) i = base.indexOf('ou');
    if (i < 0) for (let k = base.length - 1; k >= 0; k--) if ('iouv'.includes(base[k])) { i = k; break; }
  }
  const marked = i < 0 ? base : base.slice(0, i) + MARKS[base[i]][tone - 1] + base.slice(i + 1);
  return marked.replace(/v/g, 'ü');
}

// Words are written as one block ("lǎoshī", with an apostrophe before a
// syllable that starts with a vowel: "xī'ān"); phrases keep the spaces.
export function displayParts(p, { numbers = false, joined = false } = {}) {
  const parts = syllables(p).map((s) => (numbers ? s.replace(/v/g, 'ü') : markSyllable(s)));
  return joined ? parts.map((s, i) => (i > 0 && /^[aoeāáǎàōóǒòēéěè]/.test(s) ? `'${s}` : s)) : parts;
}

export const display = (p, opts = {}) => displayParts(p, opts).join(opts.joined ? '' : ' ');

// Pinyin with tones removed, for search: "ni hao".
export const toneless = (p) => syllables(p).map((s) => s.replace(/[1-5]$/, '').replace(/v/g, 'u')).join(' ');

// Groups the Han characters of hanzi by syllable: one character each, two for
// an erhua syllable. Returns null when they don't line up.
export function align(hanzi, p) {
  const chars = [...hanzi].filter((c) => HAN.test(c));
  const out = [];
  let k = 0;
  for (const s of syllables(p)) {
    const n = parseSyllable(s)?.erhua ? 2 : 1;
    if (k + n > chars.length) return null;
    out.push(chars.slice(k, k + n).join(''));
    k += n;
  }
  return k === chars.length ? out : null;
}

// Pieces of hanzi, each with the tone to colour it: Han characters take their
// syllable's tone, anything else (punctuation) gets tone 0.
export function colourPieces(hanzi, p) {
  const groups = align(hanzi, p);
  const t = tones(p);
  if (!groups) return [{ text: hanzi, tone: 0 }];
  const out = [];
  let g = 0, used = 0;
  for (const c of hanzi) {
    if (!HAN.test(c)) { out.push({ text: c, tone: 0 }); continue; }
    out.push({ text: c, tone: t[g] });
    used += 1;
    if (used === [...groups[g]].length) { g += 1; used = 0; }
  }
  return out;
}

// Spoken tones after the standard sandhi rules, applied to citation tones:
//   - a 3rd tone before another 3rd tone becomes 2nd (ni3 hao3 -> ni2 hao3);
//     in a run of 3rd tones all but the last change, a common simplification;
//   - bu4 before a 4th tone becomes bu2;
//   - yi1 before a 4th tone becomes yi2, before tones 1-3 it becomes yi4.
//     Counting and ordinals keep yi1; the word list has no such compounds.
// Each change: { i: syllable index, rule: '33' | 'bu' | 'yi', from, to }.
export function sandhiChanges(hanzi, p) {
  const groups = align(hanzi, p) ?? [];
  const t = tones(p);
  const out = [];
  for (let i = 0; i < t.length - 1; i++) {
    const next = t[i + 1];
    if (t[i] === 3 && next === 3) out.push({ i, rule: '33', from: 3, to: 2 });
    else if (groups[i] === BU && t[i] === 4 && next === 4) out.push({ i, rule: 'bu', from: 4, to: 2 });
    else if (groups[i] === YI && t[i] === 1 && next !== 5) out.push({ i, rule: 'yi', from: 1, to: next === 4 ? 2 : 4 });
  }
  return out;
}

export function sandhi(hanzi, p) {
  const syl = syllables(p);
  for (const c of sandhiChanges(hanzi, p)) syl[c.i] = withTone(syl[c.i], c.to);
  return syl.join(' ');
}

// Answer checking for typed pinyin. Accepts numbers ("ni3hao3"), tone marks
// ("nǐhǎo"), v / u: / ü for u-umlaut, any spacing, the neutral tone as 5 or
// left off, and the spoken (sandhi) tones as well as the citation tones.
function squash(s) {
  return s.normalize('NFC').toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v').replace(/[\s'’\-]/g, '');
}
const stripMarks = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');

export function checkPinyin(input, p, hanzi = '', { ignoreTones = false } = {}) {
  const got = squash(input);
  if (!got) return false;
  if (ignoreTones) {
    const plain = (x) => stripMarks(x.replace(/[ǖǘǚǜ]/g, 'v')).replace(/[1-5]/g, '');
    return plain(got) === plain(squash(p));
  }
  const forms = new Set([p, sandhi(hanzi, p)]);
  for (const f of forms) {
    const numbered = squash(f);
    if (got === numbered || got.replace(/5/g, '') === numbered.replace(/5/g, '')) return true;
    if (got === squash(display(f, { joined: true }))) return true;
  }
  return false;
}
