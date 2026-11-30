// 自由演奏：出会った歯車と鐘を全部使い、曲の長さと軸の数を選んで鳴らす。点の記録はない。
// 手元の札の並びは、進み具合によらずいつも同じ（全部の依頼から集めた物）。組み方と設計図は札の番号で持つので、
// 並びが変わると別の曲になってしまう。まだ出会っていない札は locked にして手元に出さない。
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

const key = (x) => JSON.stringify(x);

// 全部の札（並びは固定）。met[i]＝その札が初めて出る依頼の id（1〜12 の歯車は null＝いつも使える）
function catalog() {
  const gears = [];
  const gMet = new Map();
  for (let p = 1; p <= 12; p++) { const g = { kind: 'fixed', p }; gMet.set(key(g), null); gears.push(g); }
  const bells = [];
  const bMet = new Map();
  for (const c of COMMISSIONS) {
    for (const g of c.gears) if (!gMet.has(key(g))) { gMet.set(key(g), c.id); gears.push({ ...g }); }
    for (const b of c.bells) if (!bMet.has(key(b))) { bMet.set(key(b), c.id); bells.push({ ...b }); }
  }
  gears.sort((a, b) => GEAR_ORDER.indexOf(a.kind) - GEAR_ORDER.indexOf(b.kind) || a.p - b.p || (a.q ?? 0) - (b.q ?? 0));
  bells.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.pitch - b.pitch || (a.v ?? 0) - (b.v ?? 0) || (a.call ?? 0) - (b.call ?? 0));
  return { gears, bells, gMet, bMet };
}
const CAT = catalog();

// isMet(id)：その依頼で出会ったか（開いているか）
export function makeFree(L, K, isMet = () => true) {
  const gears = CAT.gears.map((g) => { const m = CAT.gMet.get(key(g)); return m && !isMet(m) ? { ...g, locked: true } : { ...g }; });
  const bells = CAT.bells.map((b) => { const m = CAT.bMet.get(key(b)); return m && !isMet(m) ? { ...b, locked: true } : { ...b }; });
  return {
    id: freeId(L, K), free: true, chapter: 5, title: '自由演奏', from: 'あなた',
    text: '点の記録も★もない。出会った歯車と鐘で、好きな曲を組んで鳴らす。',
    L, K, gears, bells, rules: [],
  };
}

// 組み方に、まだ出会っていない札があるか
export function usesLocked(c, build) {
  return build.some((a) => (a.gear != null && c.gears[a.gear]?.locked) || (a.bell != null && c.bells[a.bell]?.locked));
}
