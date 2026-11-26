// Spaced repetition, a small SM-2 variant. Pure functions: the caller keeps
// the card states (in localStorage) and passes the clock in.
//
// Grades: 0 again, 1 hard, 2 good, 3 easy.

export const MINUTE = 60e3;
export const DAY = 864e5;
export const GRADES = ['Again', 'Hard', 'Good', 'Easy'];

export const newCard = () => ({ reps: 0, interval: 0, ease: 2.5, due: 0, lapses: 0 });

export function review(card, grade, now) {
  const c = { ...newCard(), ...card };
  if (grade === 0) {
    return { ...c, reps: 0, interval: 0, lapses: c.lapses + (c.reps > 0 ? 1 : 0), ease: Math.max(1.3, c.ease - 0.2), due: now + 10 * MINUTE };
  }
  let interval;
  let ease = c.ease;
  if (grade === 1) {
    interval = c.reps === 0 ? 1 : Math.max(c.interval + 1, Math.round(c.interval * 1.2));
    ease = Math.max(1.3, ease - 0.15);
  } else if (grade === 2) {
    interval = c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.max(c.interval + 1, Math.round(c.interval * ease));
  } else {
    interval = c.reps === 0 ? 4 : Math.max(c.interval + 2, Math.round(c.interval * ease * 1.3));
    ease += 0.15;
  }
  return { ...c, reps: c.reps + 1, interval, ease, due: now + interval * DAY };
}

// Text for a grade button: when the card would come back.
export function nextLabel(card, grade, now) {
  const ms = review(card, grade, now).due - now;
  if (ms < DAY) return `${Math.round(ms / MINUTE)} min`;
  const d = Math.round(ms / DAY);
  if (d < 31) return `${d} d`;
  if (d < 365) return `${Math.round(d / 30)} mo`;
  return `${(d / 365).toFixed(1)} y`;
}

// The cards to study now: due reviews first (most overdue first), then up to
// newLimit cards never seen, in deck order.
export function queue(ids, states, now, newLimit) {
  const due = ids.filter((id) => states[id] && states[id].due <= now).sort((a, b) => states[a].due - states[b].due);
  const fresh = ids.filter((id) => !states[id]).slice(0, newLimit);
  return [...due, ...fresh];
}

export function stats(ids, states, now) {
  let seen = 0, due = 0, mature = 0;
  for (const id of ids) {
    const s = states[id];
    if (!s) continue;
    seen += 1;
    if (s.due <= now) due += 1;
    if (s.interval >= 21) mature += 1;
  }
  return { total: ids.length, seen, due, mature, unseen: ids.length - seen };
}
