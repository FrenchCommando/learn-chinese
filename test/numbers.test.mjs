import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toChinese, toPinyin, randomNumber, LEVELS, MAX } from '../site/js/numbers.js';
import { DIGITS, TEN, HUNDRED, THOUSAND, WAN } from '../site/js/data/numerals.js';
import { isValidSyllable } from '../site/js/pinyin.js';

// Expected strings are spelled with the numeral table, so this file stays ASCII:
// '1h01' -> one HUNDRED zero one.
const UNIT = { t: TEN, h: HUNDRED, k: THOUSAND, w: WAN };
const spell = (s) => [...s].map((ch) => (ch in UNIT ? UNIT[ch] : DIGITS[Number(ch)])).join('');

test('numeral table', () => {
  assert.equal(DIGITS.length, 10);
  assert.deepEqual(DIGITS.map((d) => d.codePointAt(0)),
    [0x96f6, 0x4e00, 0x4e8c, 0x4e09, 0x56db, 0x4e94, 0x516d, 0x4e03, 0x516b, 0x4e5d]);
  assert.deepEqual([TEN, HUNDRED, THOUSAND, WAN].map((x) => x.codePointAt(0)), [0x5341, 0x767e, 0x5343, 0x4e07]);
});

test('characters', () => {
  const cases = {
    0: '0', 7: '7', 10: 't', 11: 't1', 20: '2t', 99: '9t9', 100: '1h', 101: '1h01', 110: '1h1t', 111: '1h1t1',
    1000: '1k', 1001: '1k01', 1010: '1k01t', 1100: '1k1h', 2019: '2k01t9', 9999: '9k9h9t9',
    10000: '1w', 10005: '1w05', 10010: '1w01t', 11000: '1w1k', 100000: 'tw', 120000: 't2w', 1000000: '1hw',
    10001000: '1kw01k', 101000: 'tw01k', 111000: 't1w1k', 200300: '2tw03h', 12345678: '1k2h3t4w5k6h7t8', 99999999: '9k9h9t9w9k9h9t9',
  };
  for (const [n, s] of Object.entries(cases)) assert.equal(toChinese(Number(n)), spell(s), n);
});

test('pinyin', () => {
  assert.equal(toPinyin(0), 'ling2');
  assert.equal(toPinyin(15), 'shi2 wu3');
  assert.equal(toPinyin(305), 'san1 bai3 ling2 wu3');
  assert.equal(toPinyin(20000), 'er4 wan4');
  for (let n = 0; n < 3000; n += 7) for (const s of toPinyin(n).split(' ')) assert.ok(isValidSyllable(s), `${n}: ${s}`);
});

test('range', () => {
  assert.throws(() => toChinese(-1));
  assert.throws(() => toChinese(MAX + 1));
  assert.throws(() => toChinese(1.5));
  for (const l of LEVELS) for (let i = 0; i < 300; i++) {
    const n = randomNumber(l.id);
    assert.ok(n >= l.min && n <= l.max, `${l.id}: ${n}`);
  }
});
