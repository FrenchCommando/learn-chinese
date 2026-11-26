// Numbers in Chinese, 0 to 99,999,999. The characters live in data/numerals.js.
//
// Rules: 10-19 drop the leading one (shi2 san1, not yi1 shi2 san1) only at the
// start of the number; a run of zeros inside a number is read as a single
// ling2 (101, 1001, 1010, 10,001,000); trailing zeros are silent; below 10,000 the digits
// group by thousand, above it by wan4 (ten thousand). Two is er4 throughout;
// speakers often say liang3 before bai3, qian1 and wan4.

import { DIGITS, TEN, HUNDRED, THOUSAND, WAN } from './data/numerals.js';

export const MAX = 99_999_999;

const DIGIT_PY = ['ling2', 'yi1', 'er4', 'san1', 'si4', 'wu3', 'liu4', 'qi1', 'ba1', 'jiu3'];
const ZERO = { h: DIGITS[0], p: DIGIT_PY[0] };
const digit = (d) => ({ h: DIGITS[d], p: DIGIT_PY[d] });
const UNITS = [{ h: THOUSAND, p: 'qian1' }, { h: HUNDRED, p: 'bai3' }, { h: TEN, p: 'shi2' }, null];
const WAN_T = { h: WAN, p: 'wan4' };

function group(n, leading) {
  const d = [Math.floor(n / 1000) % 10, Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
  const out = [];
  let started = false, zero = false;
  for (let i = 0; i < 4; i++) {
    if (d[i] === 0) { if (started) zero = true; continue; }
    if (zero) { out.push(ZERO); zero = false; }
    if (!(i === 2 && d[i] === 1 && !started && leading)) out.push(digit(d[i]));
    if (UNITS[i]) out.push(UNITS[i]);
    started = true;
  }
  return out;
}

export function tokens(n) {
  if (!Number.isInteger(n) || n < 0 || n > MAX) throw new RangeError(`out of range: ${n}`);
  if (n === 0) return [ZERO];
  const hi = Math.floor(n / 10000), lo = n % 10000;
  const out = [];
  if (hi) out.push(...group(hi, true), WAN_T);
  if (lo) {
    // A zero between the groups: either side of the boundary is a 0 digit.
    if (hi && (lo < 1000 || hi % 10 === 0)) out.push(ZERO);
    out.push(...group(lo, !hi));
  }
  return out;
}

export const toChinese = (n) => tokens(n).map((t) => t.h).join('');
export const toPinyin = (n) => tokens(n).map((t) => t.p).join(' ');

export const LEVELS = [
  { id: 'small', label: '0 – 10', min: 0, max: 10 },
  { id: 'tens', label: '11 – 99', min: 11, max: 99 },
  { id: 'hundreds', label: '100 – 9,999', min: 100, max: 9999 },
  { id: 'wan', label: '10,000 – 99,999,999', min: 10000, max: MAX },
];

// Big numbers are mostly round in real life; make the drill look like that:
// keep 1-4 significant digits.
export function randomNumber(level, rng = Math.random) {
  const { min, max } = LEVELS.find((l) => l.id === level) ?? LEVELS[0];
  let n = min + Math.floor(rng() * (max - min + 1));
  if (n >= 10000) {
    const digits = String(n).length;
    const keep = 1 + Math.floor(rng() * 4);
    const scale = 10 ** Math.max(0, digits - keep);
    n = Math.max(min, Math.round(n / scale) * scale);
    n = Math.min(n, max);
  }
  return n;
}
