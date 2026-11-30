// 設計図の文字列：組み方を短い文字列にして、コピー・貼り付けで読み込む。
// 形：GS1:<依頼の id>|<軸1>,<軸2>,...   軸は「歯車の札の番号.鐘の札の番号」、空きは「-」
// 例：GS1:3-4|0.2,1.-,-.3   自由演奏は id を free.L40.K5 のようにする
import { validateBuild } from './sim.js';

const HEAD = 'GS1:';

export function encodeBuild(id, build) {
  const part = (v) => (v == null ? '-' : String(v));
  return HEAD + id + '|' + build.map((a) => part(a?.gear) + '.' + part(a?.bell)).join(',');
}

// 読めれば { id, build }、読めなければ { error }
export function decodeBuild(str) {
  const s = String(str ?? '').trim();
  if (!s.startsWith(HEAD)) return { error: '設計図の文字列ではない（GS1: で始まる）' };
  const bar = s.indexOf('|');
  if (bar < 0) return { error: '設計図の文字列が切れている' };
  const id = s.slice(HEAD.length, bar);
  if (!/^[0-9a-zA-Z.\-]{1,24}$/.test(id)) return { error: '依頼の名前が読めない' };
  const body = s.slice(bar + 1);
  if (body.length > 200) return { error: '設計図の文字列が長すぎる' };
  const axles = body === '' ? [] : body.split(',');
  if (axles.length > 12) return { error: '軸が多すぎる' };
  const num = (t) => (t === '-' ? null : /^\d{1,2}$/.test(t) ? Number(t) : NaN);
  const build = [];
  for (const ax of axles) {
    const m = ax.split('.');
    if (m.length !== 2) return { error: '軸の書き方が読めない' };
    const gear = num(m[0]);
    const bell = num(m[1]);
    if (Number.isNaN(gear) || Number.isNaN(bell)) return { error: '札の番号が読めない' };
    build.push({ gear, bell });
  }
  return { id, build };
}

// 依頼 c に読み込む。合わなければ { error }
export function importBuild(c, str) {
  const r = decodeBuild(str);
  if (r.error) return r;
  const name = (id) => (id.startsWith('free') ? '自由演奏' : id);
  if (r.id !== c.id) return { error: `この依頼の設計図ではない（${name(r.id)} の物）` };
  const build = r.build.slice();
  // 末尾の空きの軸は捨てる
  while (build.length > c.K && build[build.length - 1].gear == null && build[build.length - 1].bell == null) build.pop();
  while (build.length < c.K) build.push({ gear: null, bell: null });
  const errs = validateBuild(c, build);
  if (errs.length) return { error: build.length > c.K ? `軸は${c.K}つまで` : '札の番号が、この手元と合わない' };
  return { id: r.id, build };
}
