// ボット：一番（全部調べる・山登り）、素直、ひと手ずつ、でたらめ。
// どれも sim.js の play を使う（画面と同じ決まり）。

import { scoreOf } from './sim.js';
import { withDefaults } from '../data/pieces.js';

const keyOf = (x) => JSON.stringify(x);

// 組み方（[{gear,bell}]）を、同じ札を同じとみなす形にする
export function canonical(c, build) {
  return build
    .filter((a) => a && a.gear != null && a.bell != null)
    .map((a) => keyOf(c.gears[a.gear]) + '|' + keyOf(c.bells[a.bell]))
    .sort()
    .join('/');
}

// 全部の組み方を順に渡す（同じ札どうしの入れ替えは1回だけ）
export function forEachBuild(c, cb) {
  const G = c.gears.length;
  const B = c.bells.length;
  const seen = new Set();
  const usedB = new Array(B).fill(false);
  const pairs = [];
  // 同じ札の重なりを減らす：同じ鐘の札が並んでいたら、前の札から使う
  const bellKeys = c.bells.map(keyOf);
  const gearKeys = c.gears.map(keyOf);
  function rec(i) {
    if (i === G) {
      const k = pairs.map((p) => gearKeys[p.gear] + '|' + bellKeys[p.bell]).sort().join('/');
      if (seen.has(k)) return;
      seen.add(k);
      cb(pairs.map((p) => ({ ...p })));
      return;
    }
    rec(i + 1);
    if (pairs.length >= c.K) return;
    for (let j = 0; j < B; j++) {
      if (usedB[j]) continue;
      // 同じ鐘の札が前にあって未使用なら、そちらを使う形だけ数える
      let dup = false;
      for (let q = 0; q < j; q++) if (!usedB[q] && bellKeys[q] === bellKeys[j]) { dup = true; break; }
      if (dup) continue;
      usedB[j] = true;
      pairs.push({ gear: i, bell: j });
      rec(i + 1);
      pairs.pop();
      usedB[j] = false;
    }
  }
  rec(0);
}

export function countBuilds(c) {
  let n = 0;
  forEachBuild(c, () => { n++; });
  return n;
}

// 全部調べて一番と、点の分布を返す
export function exhaustive(c) {
  let best = -1;
  let bestBuild = null;
  const scores = [];
  forEachBuild(c, (b) => {
    const s = scoreOf(c, b);
    scores.push(s);
    if (s > best) { best = s; bestBuild = b; }
  });
  scores.sort((a, b) => a - b);
  return { best, build: bestBuild, scores };
}

// 点の分布の中で、しきい値以上の割合
export function shareAtLeast(scores, x) {
  let lo = 0;
  let hi = scores.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (scores[m] >= x) hi = m; else lo = m + 1; }
  return (scores.length - lo) / scores.length;
}

// 鐘の「見た目の音」（素直なボットが使う）
function staticTone(b, p) {
  const d = withDefaults(b);
  switch (d.kind) {
    case 'ookane': return p;
    case 'hitori': return d.v * 2;
    case 'sodachi': return 3;
    case 'shizuku': return 2;
    case 'kagami': return 2;
    default: return d.v ?? 1;
  }
}

// 素直なボット：速い歯車に、音の大きい鐘をつける（軸を全部使う）
export function naive(c) {
  const gs = c.gears.map((g, i) => ({ i, p: g.p })).sort((a, b) => a.p - b.p || a.i - b.i);
  const bs = c.bells.map((b, i) => ({ i, v: staticTone(b, 4) })).sort((a, b) => b.v - a.v || a.i - b.i);
  const n = Math.min(c.K, gs.length, bs.length);
  const build = [];
  for (let k = 0; k < n; k++) build.push({ gear: gs[k].i, bell: bs[k].i });
  return { build, score: scoreOf(c, build) };
}

// ひと手ずつのボット：1組ずつ、一番点の増える組を足す。増えなくなったら止める（ふつうの人の試し方）
export function greedy(c) {
  const build = [];
  const usedG = new Set();
  const usedB = new Set();
  let cur = 0;
  while (build.length < c.K) {
    let best = null;
    for (let g = 0; g < c.gears.length; g++) {
      if (usedG.has(g)) continue;
      for (let b = 0; b < c.bells.length; b++) {
        if (usedB.has(b)) continue;
        const s = scoreOf(c, [...build, { gear: g, bell: b }]);
        if (!best || s > best.s) best = { g, b, s };
      }
    }
    if (!best || best.s <= cur) break;
    build.push({ gear: best.g, bell: best.b });
    usedG.add(best.g); usedB.add(best.b);
    cur = best.s;
  }
  return { build, score: cur };
}

// 小さな乱数（ボットのやり直し用。遊びには使わない）
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// でたらめに組む（軸を全部うめる）
export function randomBuild(c, r) {
  const gs = c.gears.map((_, i) => i);
  const bs = c.bells.map((_, i) => i);
  for (const arr of [gs, bs]) for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  const n = Math.min(c.K, gs.length, bs.length);
  const build = [];
  for (let k = 0; k < n; k++) build.push({ gear: gs[k], bell: bs[k] });
  return build;
}

// 山登り：入れ替え・取り替え・外す を試し、よくなれば進む。何回かやり直す
export function hillclimb(c, { restarts = 30, seed = 1 } = {}) {
  const r = rng(seed);
  let best = { score: -1, build: [] };
  for (let k = 0; k < restarts; k++) {
    let cur = randomBuild(c, r);
    let cs = scoreOf(c, cur);
    let improved = true;
    while (improved) {
      improved = false;
      for (const nb of neighbors(c, cur)) {
        const s = scoreOf(c, nb);
        if (s > cs) { cur = nb; cs = s; improved = true; break; }
      }
    }
    if (cs > best.score) best = { score: cs, build: cur };
  }
  return best;
}

function* neighbors(c, build) {
  const usedG = new Set(build.map((a) => a.gear));
  const usedB = new Set(build.map((a) => a.bell));
  // 2つの軸の鐘を入れ替える
  for (let i = 0; i < build.length; i++) for (let j = i + 1; j < build.length; j++) {
    const nb = build.map((a) => ({ ...a }));
    [nb[i].bell, nb[j].bell] = [nb[j].bell, nb[i].bell];
    yield nb;
  }
  // 歯車を手元の物と取り替える
  for (let i = 0; i < build.length; i++) for (let g = 0; g < c.gears.length; g++) {
    if (usedG.has(g)) continue;
    const nb = build.map((a) => ({ ...a })); nb[i].gear = g; yield nb;
  }
  // 鐘を手元の物と取り替える
  for (let i = 0; i < build.length; i++) for (let b = 0; b < c.bells.length; b++) {
    if (usedB.has(b)) continue;
    const nb = build.map((a) => ({ ...a })); nb[i].bell = b; yield nb;
  }
  // 軸を1つ外す
  for (let i = 0; i < build.length; i++) yield build.filter((_, k) => k !== i);
  // 軸を1つ足す
  if (build.length < c.K) for (let g = 0; g < c.gears.length; g++) {
    if (usedG.has(g)) continue;
    for (let b = 0; b < c.bells.length; b++) { if (usedB.has(b)) continue; yield [...build, { gear: g, bell: b }]; }
  }
}

// 一番を探す：組み方が少なければ全部、多ければ山登り
export function solve(c, { limit = 400000 } = {}) {
  const n = countBuilds(c);
  if (n <= limit) {
    const ex = exhaustive(c);
    return { method: 'all', n, best: ex.best, build: ex.build, scores: ex.scores };
  }
  const hc = hillclimb(c, { restarts: 80 });
  return { method: 'climb', n, best: hc.score, build: hc.build, scores: null };
}
