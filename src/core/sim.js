// 曲を鳴らす（心臓部）。純粋な関数：同じ依頼と組み方なら、いつも同じ結果。
// 画面・ボット・テストはみんなこの play を使う。
//
// 依頼 c：{ L, K, gears:[{kind,p,q}], bells:[{kind,pitch,v,...}], rules:[{kind,...}] }
// 組み方 build：[{ gear: 歯車の札の番号|null, bell: 鐘の札の番号|null }, ...]（軸の数まで）
// 軸の並びは点に効かない（マスと隣を使わない約束）。

import { chordMult, withDefaults } from '../data/pieces.js';

export function validateBuild(c, build) {
  const errors = [];
  if (!Array.isArray(build)) return ['組み方が配列ではない'];
  if (build.length > c.K) errors.push(`軸は${c.K}つまで`);
  const usedG = new Set();
  const usedB = new Set();
  build.forEach((a, i) => {
    if (!a) return;
    if (a.gear != null) {
      if (!(a.gear >= 0 && a.gear < c.gears.length)) errors.push(`軸${i + 1}：歯車の番号がおかしい`);
      else if (usedG.has(a.gear)) errors.push(`歯車の札${a.gear}を2回使っている`);
      usedG.add(a.gear);
    }
    if (a.bell != null) {
      if (!(a.bell >= 0 && a.bell < c.bells.length)) errors.push(`軸${i + 1}：鐘の番号がおかしい`);
      else if (usedB.has(a.bell)) errors.push(`鐘の札${a.bell}を2回使っている`);
      usedB.add(a.bell);
    }
  });
  return errors;
}

function makeGear(g) {
  const kind = g.kind || 'fixed';
  if (kind === 'alt') return { kind, gaps: [g.p, g.q], idx: 0, interval: g.p, next: g.p, last: 0 };
  return { kind, interval: g.p, next: g.p, last: 0 };
}

function advanceGear(s, t) {
  s.last = t;
  if (s.kind === 'speedup') s.interval = Math.max(1, s.interval - 1);
  else if (s.kind === 'slowdown') s.interval = s.interval + 1;
  else if (s.kind === 'alt') { s.idx ^= 1; s.interval = s.gaps[s.idx]; }
  s.next = t + s.interval;
}

/**
 * 曲を鳴らす。
 * @returns {{ total:number, beats:Array, stoppedAt:number|null, axles:Array, bellScore:number[] }}
 *  beats[t-1] = { t, ring:[軸の番号], tones:[音], sum, count, chord, mults:[{why,x}], score, zero:bool }
 *  axles[i] = { rings:[鳴った拍], intervals:[その時の歯車の数] }（画面で針をまわすのに使う）
 *  bellScore[i] = 軸 i の鐘が稼いだ点（拍の点を音の割合で分けた物。まとめの画面用）
 */
export function play(c, build, opts = {}) {
  const trace = opts.trace !== false;
  const L = c.L;
  const rules = c.rules || [];
  const axles = [];
  (build || []).forEach((a, i) => {
    if (!a || a.gear == null || a.bell == null) return;
    const bell = withDefaults(c.bells[a.bell]);
    axles.push({ i, gear: makeGear(c.gears[a.gear]), bell, bonus: 0, rings: 0, rest: 0, lastRing: 0 });
  });
  const spring = rules.find((r) => r.kind === 'spring');
  const quiet = rules.find((r) => r.kind === 'quiet');
  let springLeft = spring ? spring.s : Infinity;
  const beats = [];
  const out = trace ? (build || []).map(() => ({ rings: [], intervals: [] })) : null;
  const bellScore = (build || []).map(() => 0);
  let total = 0;
  let stoppedAt = null;

  for (let t = 1; t <= L; t++) {
    const ringing = axles.filter((a) => a.gear.next === t);
    if (ringing.length > springLeft) { stoppedAt = t; break; }
    springLeft -= ringing.length;

    let score = 0;
    let beat = null;
    if (ringing.length > 0) {
      const count = ringing.reduce((n, a) => n + (a.bell.kind === 'futago' ? 2 : 1), 0);
      const alone = ringing.length === 1;
      const others = ringing.length - 1;
      // 音（かがみがね以外を先に）
      const tones = ringing.map((a) => {
        const b = a.bell;
        switch (b.kind) {
          case 'suzu': return b.v + a.bonus;
          case 'ookane': return (t - a.lastRing) + a.bonus;
          case 'sodachi': return b.v + b.step * a.rings + a.bonus;
          case 'hibiki': return b.v + b.per * others + a.bonus;
          case 'hitori': return (b.v + a.bonus) * (alone ? b.x : 1);
          case 'kanazuchi': return b.v + a.bonus;
          case 'shime': return b.v + a.bonus;
          case 'futago': return b.v + a.bonus;
          case 'shizuku': return a.rest + a.bonus;
          case 'yobi': return b.v + a.bonus;
          case 'kagami': return null;
          default: throw new Error(`知らない鐘：${b.kind}`);
        }
      });
      const plain = tones.filter((x) => x !== null);
      const top = plain.length ? Math.max(...plain) : 0;
      ringing.forEach((a, k) => { if (tones[k] === null) tones[k] = top + a.bonus; });
      const sum = tones.reduce((s, x) => s + x, 0);
      const chord = chordMult(count);
      const mults = [];
      for (const r of rules) {
        if (r.kind === 'strong' && t % r.every === 0) mults.push({ why: 'strong', x: r.x });
        else if (r.kind === 'claps' && r.beats.includes(t)) mults.push({ why: 'claps', x: r.x });
        else if (r.kind === 'finale' && t === L) mults.push({ why: 'finale', x: r.x });
      }
      for (const a of ringing) {
        const b = a.bell;
        if (b.kind === 'shime' && t === L) mults.push({ why: 'shime', x: b.x, axle: a.i });
        if (b.kind === 'yobi' && ringing.some((o) => o !== a && o.bell.pitch === b.call)) mults.push({ why: 'yobi', x: b.x, axle: a.i });
      }
      const zero = !!(quiet && count > quiet.max);
      const x = mults.reduce((m, r) => m * r.x, 1);
      score = zero ? 0 : Math.floor(sum * chord * x);
      if (sum > 0 && score > 0) ringing.forEach((a, k) => { bellScore[a.i] += score * (tones[k] / sum); });
      if (trace) beat = { t, ring: ringing.map((a) => a.i), tones, sum, count, chord, mults, score, zero };

      // あとで入る効果
      const hammer = ringing.some((a) => a.bell.kind === 'kanazuchi' && count >= a.bell.min);
      if (hammer) {
        const n = ringing.filter((a) => a.bell.kind === 'kanazuchi' && count >= a.bell.min).length;
        for (const a of ringing) a.bonus += n;
      }
      for (const a of ringing) {
        a.rings += 1;
        a.lastRing = t;
        if (a.bell.kind === 'shizuku') a.rest = 0;
        if (trace) { out[a.i].rings.push(t); out[a.i].intervals.push(a.gear.interval); }
        advanceGear(a.gear, t);
      }
    } else {
      for (const a of axles) if (a.bell.kind === 'shizuku') a.rest += 1;
      if (trace) beat = { t, ring: [], tones: [], sum: 0, count: 0, chord: 0, mults: [], score: 0, zero: false };
    }
    // 鳴らない軸の歯車も時間で進む（next は拍の番号なので何もしなくてよい）
    total += score;
    if (trace) beats.push(beat);
  }
  if (trace) {
    // 鳴らなかった後の「次に鳴るはずの拍」も入れておく（針を最後までまわすため）
    for (const a of axles) out[a.i].next = a.gear.next;
    for (const a of axles) out[a.i].nextInterval = a.gear.interval;
  }
  return { total, beats, stoppedAt, axles: out, bellScore };
}

// 点だけ（ボット用。軽い）
export function scoreOf(c, build) {
  return play(c, build, { trace: false }).total;
}
