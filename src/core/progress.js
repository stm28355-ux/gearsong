// 進み具合の決まり（純粋な関数）。★の数・依頼が開いているか。
import { COMMISSIONS } from '../data/commissions.js';
import { STARS } from '../data/stars.js';

export function starsOf(id, score) {
  const s = STARS[id];
  if (!s) return 0;
  let n = 0;
  for (const x of s.stars) if (score >= x) n++;
  return n;
}

export function isPerfect(id, score) {
  const s = STARS[id];
  return !!s && score >= s.opt;
}

// 1つ前の依頼が ★1 なら開く（最初の依頼はいつも開いている）
export function isOpen(id, progress) {
  const i = COMMISSIONS.findIndex((c) => c.id === id);
  if (i <= 0) return i === 0;
  const prev = COMMISSIONS[i - 1];
  return starsOf(prev.id, progress[prev.id]?.best ?? 0) >= 1;
}

export function nextCommission(id) {
  const i = COMMISSIONS.findIndex((c) => c.id === id);
  return i >= 0 && i + 1 < COMMISSIONS.length ? COMMISSIONS[i + 1] : null;
}

export function totalStars(progress) {
  let n = 0;
  for (const c of COMMISSIONS) n += starsOf(c.id, progress[c.id]?.best ?? 0);
  return n;
}

// 新しい一番なら記録を変えた物を返す（元は変えない）
export function recordScore(progress, id, score, build) {
  const old = progress[id] || { best: 0, build: null, plays: 0 };
  const better = score > old.best;
  const rec = { ...old, plays: (old.plays || 0) + 1 };
  if (better) { rec.best = score; rec.build = build.map((a) => (a ? { gear: a.gear, bell: a.bell } : null)); }
  return { progress: { ...progress, [id]: rec }, better, before: old.best };
}
