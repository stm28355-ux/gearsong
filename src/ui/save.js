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
    return { ...base, ...d, settings: { ...base.settings, ...(d.settings || {}) }, progress: d.progress || {}, tips: d.tips || {} };
  } catch {
    return defaultSave();
  }
}

export function store(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 入らなくても遊べる */ }
}

export function wipe() {
  try { localStorage.removeItem(KEY); } catch { /* なにもしない */ }
}
