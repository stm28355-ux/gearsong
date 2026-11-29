// 依頼を測る：一番（opt）・素直・ひと手ずつ・でたらめの分布・新しい鐘が要るか・★の案。
// node tools/design.mjs [--ch 2] [--id 2-3] [--write]
//   --write で src/data/stars.js に ★ と opt を書く（決めた数は docs/measure/ にも残す）

import { writeFileSync } from 'node:fs';
import { COMMISSIONS } from '../src/data/commissions.js';
import { BELL_KINDS, GEAR_KINDS } from '../src/data/pieces.js';
import { solve, naive, greedy, shareAtLeast } from '../src/core/solve.js';
import { STARS } from '../src/data/stars.js';

const args = process.argv.slice(2);
const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const ch = arg('--ch');
const id = arg('--id');
const write = args.includes('--write');

// 見やすい数に切り下げる（100 未満はそのまま、それ以上は上から2桁）
export function nice(x) {
  x = Math.floor(x);
  if (x < 100) return x;
  const d = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Math.floor(x / d) * d;
}

function desc(c, build) {
  return build.map((a) => {
    const gg = c.gears[a.gear];
    const b = c.bells[a.bell];
    const gk = gg.kind === 'fixed' ? '' : GEAR_KINDS[gg.kind].name[0];
    return `${gk}${gg.p}${gg.q ? '/' + gg.q : ''}:${BELL_KINDS[b.kind].name}${b.kind === 'suzu' ? b.v : ''}`;
  }).join(' ');
}

const list = COMMISSIONS.filter((c) => (!ch || String(c.chapter) === ch) && (!id || c.id === id));
const out = { ...STARS };
const rows = [];
for (const c of list) {
  const t0 = Date.now();
  const s = solve(c);
  const nv = naive(c);
  const gr = greedy(c);
  // その章の新しい鐘を、同じ高さのすず（音1）に替えたときの一番
  const feat = c.bells.map((b) => BELL_KINDS[b.kind].chapter === c.chapter && b.kind !== 'suzu');
  let plainBest = null;
  if (feat.some(Boolean)) {
    const plain = { ...c, bells: c.bells.map((b, i) => (feat[i] ? { kind: 'suzu', pitch: b.pitch, v: 1 } : b)) };
    plainBest = solve(plain).best;
  }
  // 特別な歯車（はやまる・おそくなる・かわりばんこ）を手元から除いたときの一番
  let fixedBest = null;
  if (c.chapter >= 4 && c.gears.some((gg) => gg.kind !== 'fixed')) {
    const fixed = { ...c, gears: c.gears.filter((gg) => gg.kind === 'fixed') };
    fixedBest = solve(fixed).best;
  }
  const opt = s.best;
  let s1 = nice(opt * 0.55);
  const s2 = nice(opt * 0.8);
  const s3 = nice(opt * 0.95);
  // ひと手ずつのボットが届かなければ下げる（ただし一番の15%より下げない。★1 は次を開く鍵）
  if (gr.score < s1) s1 = nice(Math.max(gr.score, opt * 0.15));
  const sc = s.scores;
  const sh = (x) => (sc ? (shareAtLeast(sc, x) * 100).toFixed(1) + '%' : '-');
  rows.push({
    id: c.id, n: s.n, method: s.method, opt, naive: nv.score, greedy: gr.score,
    ratio: (opt / Math.max(gr.score, 1)).toFixed(2), stars: [s1, s2, s3],
    share: [sh(s1), sh(s2), sh(s3), sh(opt)], plainBest, needs: plainBest == null ? '-' : (plainBest < s2 ? 'OK' : 'いらない?'),
    fixedBest, needsGear: fixedBest == null ? '' : ` 特別な歯車を除く=${fixedBest}(${fixedBest < s2 ? 'OK' : 'いらない?'})`,
    best: desc(c, s.build), ms: Date.now() - t0,
  });
  out[c.id] = { stars: [s1, s2, s3], opt, build: s.build.map((a) => [a.gear, a.bell]) };
}

for (const r of rows) {
  console.log(`${r.id} n=${r.n}(${r.method}) opt=${r.opt} 素直=${r.naive} ひと手=${r.greedy} opt/ひと手=${r.ratio} ★=${r.stars.join('/')} 届く割合=${r.share.join('/')} 新しい鐘なし=${r.plainBest ?? '-'}(${r.needs})${r.needsGear} ${r.ms}ms`);
  console.log(`   一番：${r.best}`);
}

if (write) {
  const body = '// tools/design.mjs --write が書く（手で直さない）。★1・★2・★3 と opt（AI が見つけた一番）\n' +
    'export const STARS = ' + JSON.stringify(out, null, 1).replace(/\n\s*(\d|\])/g, ' $1') + ';\n';
  writeFileSync(new URL('../src/data/stars.js', import.meta.url), body);
  console.log('src/data/stars.js に書いた');
}
