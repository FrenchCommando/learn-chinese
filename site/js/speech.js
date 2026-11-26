// Audio through the browser's speech synthesis, in Mandarin (zh-CN).
// Voices load asynchronously in some browsers, so the pick is redone when the
// list changes. Without a Chinese voice, speak() still tries with lang set,
// which some engines honour; hasVoice() tells the UI whether to warn.

const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
let voice = null;
const listeners = new Set();

function pick() {
  const vs = synth.getVoices();
  voice = vs.find((v) => /^zh[-_]CN/i.test(v.lang)) ?? vs.find((v) => /^(zh|cmn)/i.test(v.lang)) ?? null;
  for (const f of listeners) f();
}

if (synth) {
  pick();
  synth.addEventListener?.('voiceschanged', pick);
}

export const supported = () => synth !== null;
export const hasVoice = () => voice !== null;
export const voiceName = () => voice?.name ?? '';
export const onVoices = (f) => { listeners.add(f); return () => listeners.delete(f); };

export const stop = () => synth?.cancel();

export function speak(text, rate = 0.8) {
  if (!synth) return false;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  if (voice) u.voice = voice;
  u.rate = rate;
  synth.speak(u);
  return true;
}
