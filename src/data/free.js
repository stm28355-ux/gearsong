// 自由演奏：開いた章の依頼で出会った歯車と鐘を全部使い、曲の長さと軸の数を選んで鳴らす。点の記録はない。
import { COMMISSIONS } from './commissions.js';

export const FREE_L = [24, 32, 40, 48, 64];
export const FREE_K = [2, 3, 4, 5, 6];
const KIND_ORDER = ['suzu', 'ookane', 'sodachi', 'hibiki', 'hitori', 'kanazuchi', 'shime', 'futago', 'kagami', 'shizuku', 'yobi'];
const GEAR_ORDER = ['fixed', 'speedup', 'slowdown', 'alt'];

export const freeId = (L, K) => `free.L${L}.K${K}`;
export function parseFreeId(id) {
  const m = /^free\.L(\d+)\.K(\d+)$/.exec(id || '');
  if (!m) return null;
  const L = Number(m[1]);
  const K = Number(m[2]);
  return FREE_L.includes(L) && FREE_K.includes(K) ? { L, K } : null;
}

// maxChapter：開いている一番先の章
export function makeFree(L, K, maxChapter) {
  const cs = COMMISSIONS.filter((c) => c.chapter <= maxChapter);
  const gears = [];
  const gkeys = new Set();
  const addG = (g) => { const k = JSON.stringify(g); if (!gkeys.has(k)) { gkeys.add(k); gears.push(g); } };
  for (let p = 1; p <= 12; p++) addG({ kind: 'fixed', p });
  for (const c of cs) for (const g of c.gears) if (g.kind !== 'fixed') addG({ ...g });
  gears.sort((a, b) => GEAR_ORDER.indexOf(a.kind) - GEAR_ORDER.indexOf(b.kind) || a.p - b.p || (a.q ?? 0) - (b.q ?? 0));
  const bells = [];
  const bkeys = new Set();
  for (const c of cs) for (const b of c.bells) { const k = JSON.stringify(b); if (!bkeys.has(k)) { bkeys.add(k); bells.push({ ...b }); } }
  bells.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.pitch - b.pitch || (a.v ?? 0) - (b.v ?? 0));
  return {
    id: freeId(L, K), free: true, chapter: maxChapter, title: '自由演奏', from: 'あなた',
    text: '点の記録も★もない。出会った歯車と鐘で、好きな曲を組んで鳴らす。',
    L, K, gears, bells, rules: [],
  };
}
