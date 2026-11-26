import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as py from '../site/js/pinyin.js';

// Characters built from code points, so this file stays ASCII.
const c = (...cps) => String.fromCodePoint(...cps);
const NI_HAO = c(0x4f60, 0x597d);
const BU_KEQI = c(0x4e0d, 0x5ba2, 0x6c14);
const BU_SHI = c(0x4e0d, 0x662f);
const BU_HAO = c(0x4e0d, 0x597d);
const YI_QI = c(0x4e00, 0x8d77);
const YI_DING = c(0x4e00, 0x5b9a);
const NAR = c(0x54ea, 0x513f);

test('syllable table', () => {
  assert.ok(py.SYLLABLES.size > 390 && py.SYLLABLES.size < 420, `size ${py.SYLLABLES.size}`);
  for (const s of ['zhuang1', 'lve4', 'nv3', 'er2', 'a1', 'nar3', 'dianr3', 'ma5']) assert.ok(py.isValidSyllable(s), s);
  for (const s of ['ni', 'ni6', 'zhi0', 'bv3', 'fi1', 'Ni3', 'jv1', 'ger', 'xr2']) assert.ok(!py.isValidSyllable(s), s);
});

test('tone marks', () => {
  const cases = { ma1: 'mā', ma2: 'má', ma3: 'mǎ', ma4: 'mà', ma5: 'ma', hao3: 'hǎo', mei2: 'méi', gou3: 'gǒu', liu4: 'liù', gui4: 'guì',
    nv3: 'nǚ', lve4: 'lüè', er2: 'ér', xue2: 'xué', zhuang1: 'zhuāng', nar3: 'nǎr', shi5: 'shi', jiong3: 'jiǒng' };
  for (const [k, v] of Object.entries(cases)) assert.equal(py.markSyllable(k), v, k);
});

test('display', () => {
  assert.equal(py.display('lao3 shi1', { joined: true }), 'lǎoshī');
  assert.equal(py.display('ni3 hao3'), 'nǐ hǎo');
  assert.equal(py.display('nv3 er2', { joined: true }), "nǚ'ér");
  assert.equal(py.display('nv3 er2', { numbers: true }), 'nü3 er2');
  assert.equal(py.toneless('nv3 er2'), 'nu er');
});

test('align and colour pieces', () => {
  assert.deepEqual(py.align(NI_HAO, 'ni3 hao3'), [c(0x4f60), c(0x597d)]);
  assert.deepEqual(py.align(NAR, 'nar3'), [NAR]);
  assert.equal(py.align(NI_HAO, 'ni3'), null);
  const pieces = py.colourPieces(`${NI_HAO}?`, 'ni3 hao3');
  assert.deepEqual(pieces.map((x) => x.tone), [3, 3, 0]);
  assert.deepEqual(py.colourPieces(NAR, 'nar3').map((x) => x.tone), [3, 3]);
});

test('sandhi', () => {
  assert.equal(py.sandhi(NI_HAO, 'ni3 hao3'), 'ni2 hao3');
  assert.equal(py.sandhi(BU_SHI, 'bu4 shi4'), 'bu2 shi4');
  assert.equal(py.sandhi(BU_HAO, 'bu4 hao3'), 'bu4 hao3');
  assert.equal(py.sandhi(BU_KEQI, 'bu4 ke4 qi5'), 'bu2 ke4 qi5');
  assert.equal(py.sandhi(YI_QI, 'yi1 qi3'), 'yi4 qi3');
  assert.equal(py.sandhi(YI_DING, 'yi1 ding4'), 'yi2 ding4');
  assert.equal(py.sandhi('abc', 'wo3 hen3 hao3'), 'wo2 hen2 hao3');
  assert.deepEqual(py.sandhiChanges(BU_SHI, 'bu4 shi4'), [{ i: 0, rule: 'bu', from: 4, to: 2 }]);
});

test('checkPinyin', () => {
  const ok = (input, p, h = '', o) => assert.ok(py.checkPinyin(input, p, h, o), `${input} vs ${p}`);
  const no = (input, p, h = '', o) => assert.ok(!py.checkPinyin(input, p, h, o), `${input} vs ${p}`);
  ok('ni3hao3', 'ni3 hao3', NI_HAO);
  ok('Ni3 Hao3', 'ni3 hao3', NI_HAO);
  ok('ni2hao3', 'ni3 hao3', NI_HAO);
  ok('nǐhǎo', 'ni3 hao3', NI_HAO);
  ok('nǐ hǎo', 'ni3 hao3', NI_HAO);
  ok('ma', 'ma5');
  ok('ma5', 'ma5');
  ok('nv3er2', 'nv3 er2');
  ok('nu:3er2', 'nv3 er2');
  ok('nü3er2', 'nv3 er2');
  ok("nǚ'ér", 'nv3 er2');
  ok('xie4xie', 'xie4 xie5');
  no('ni3hao4', 'ni3 hao3', NI_HAO);
  no('nihao', 'ni3 hao3', NI_HAO);
  no('', 'ni3 hao3', NI_HAO);
  ok('nihao', 'ni3 hao3', NI_HAO, { ignoreTones: true });
  ok('nǚer', 'nv3 er2', '', { ignoreTones: true });
  no('nuer', 'nv3 er2', '', { ignoreTones: true });
});
