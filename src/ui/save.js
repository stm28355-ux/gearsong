// 保存（localStorage）。壊れていたら作り直す。
const KEY = 'gearsong/v1';

export function defaultSave() {
  return { progress: {}, settings: { volume: 0.5, speed: 1 }, tips: {}, lastId: null };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const d = JSON.parse(raw);
    const base = defaultSave();
    return { ...base, ...d, settings: { ...base.settings, ...(d.settings || {}) }, progress: cleanProgress(d.progress), tips: d.tips || {} };
  } catch {
    return defaultSave();
  }
}

// 依頼ごとの記録：物でない物は捨て、点と回数は数にする（壊れた保存で「NaN」が出て進めなくならないように）
function cleanProgress(p) {
  const out = {};
  if (!p || typeof p !== 'object' || Array.isArray(p)) return out;
  for (const [id, rec] of Object.entries(p)) {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
    const best = Number(rec.best);
    const plays = Number(rec.plays);
    out[id] = { ...rec, best: Number.isFinite(best) && best > 0 ? best : 0, plays: Number.isFinite(plays) && plays > 0 ? plays : 0 };
  }
  return out;
}

export function store(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 入らなくても遊べる */ }
}

export function wipe() {
  try { localStorage.removeItem(KEY); } catch { /* なにもしない */ }
}
