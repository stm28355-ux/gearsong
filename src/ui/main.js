// 画面。決まり（src/core）を呼ぶだけ。点の計算はここでしない。
import { COMMISSIONS, CHAPTERS, commissionById } from '../data/commissions.js';
import { STARS } from '../data/stars.js';
import { BELL_KINDS, GEAR_KINDS, RULE_KINDS, PITCHES, PITCH_COLORS, CHORD_NAMES, chordMult, bellLabel, gearLabel, ruleLabel, withDefaults } from '../data/pieces.js';
import { play, validateBuild } from '../core/sim.js';
import { starsOf, isPerfect, isOpen, nextCommission, totalStars, recordScore } from '../core/progress.js';
import { gearSVG, gearPath, bellSVG, titleGears, GEAR_MARK } from './art.js';
import { staffSVG, beatXY, STAFF } from './staff.js';
import { createPlayer, axleAngle, BEAT_MS } from './player.js';
import { ringChord, blip, setVolume, fanfare } from './sound.js';
import { encodeBuild, importBuild, decodeBuild } from '../core/code.js';
import { makeFree, parseFreeId, freeId, FREE_L, FREE_K, usesLocked } from '../data/free.js';
import { load, store, wipe, defaultSave } from './save.js';
import { VERSION } from '../version.js';
import { helpHTML } from './help.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fmt = (n) => Math.floor(n).toLocaleString('ja-JP');
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

// 鐘・歯車・決まりの種類ごとに、初めて出る依頼と、その札（図鑑と「新」の印）
const FIRST = {};
for (const c of COMMISSIONS) {
  for (const b of c.bells) if (!FIRST['bell:' + b.kind]) FIRST['bell:' + b.kind] = { id: c.id, piece: b };
  for (const g of c.gears) if (!FIRST['gear:' + g.kind]) FIRST['gear:' + g.kind] = { id: c.id, piece: g };
  for (const r of c.rules) if (!FIRST['rule:' + r.kind]) FIRST['rule:' + r.kind] = { id: c.id, piece: r };
}
const isNew = (c, key) => FIRST[key]?.id === c.id && !['bell:suzu', 'gear:fixed'].includes(key);
const NEW_MARK = '<span class="pc-new" title="この依頼で初めて出る">新</span>';

const app = {
  save: load(),
  screen: 'title',
  work: null,
  dialog: null,
  trayTab: 'gear', // 自由演奏の手元のタブ（gear・bell）
};
setVolume(app.save.settings.volume);
window.__gs = { app, play, COMMISSIONS, STARS, render: () => render() };

function persist() { store(app.save); }

// ───────── 画面の切り替え ─────────
function go(screen, arg) {
  stopPlaying();
  app.screen = screen;
  if (screen === 'work') openWork(arg);
  render();
  window.scrollTo(0, 0);
}

function render() {
  const root = $('#app');
  if (app.screen === 'title') root.innerHTML = titleHTML();
  else if (app.screen === 'list') root.innerHTML = listHTML();
  else if (app.screen === 'work') {
    const tr = $('.tray');
    const trayTop = tr ? tr.scrollTop : 0;
    const y = window.scrollY;
    root.innerHTML = workHTML();
    afterWorkRender();
    const tr2 = $('.tray');
    if (tr2 && trayTop) tr2.scrollTop = trayTop;
    if (window.scrollY !== y) window.scrollTo(0, y);
  }
  root.dataset.screen = app.screen;
}

// ───────── タイトル ─────────
function titleHTML() {
  const any = Object.keys(app.save.progress).length > 0;
  return `<section class="title">
    ${titleGears()}
    <h1>Gearsong</h1>
    <p class="sub">歯車と鐘のオルゴール</p>
    <p class="lead">歯車の数は、何拍に1回鳴るか。<br>ちがう歯車の鐘が同じ拍に重なると、点が ×2・×4・×8 と跳ねる。</p>
    <div class="title-btns">
      <button class="btn primary big" data-act="start">${any ? '続きから' : 'はじめる'}</button>
      <button class="btn" data-act="free" ${freeOpen() ? '' : 'disabled'}>${freeOpen() ? '自由演奏' : '自由演奏（1-1 で ★1 を取ると開く）'}</button>
      <button class="btn" data-act="help">遊び方</button>
      <button class="btn" data-act="book">図鑑</button>
      <button class="btn" data-act="settings">設定</button>
    </div>
    <p class="ver">版 ${VERSION}・★ ${totalStars(app.save.progress)} / ${COMMISSIONS.length * 3}</p>
  </section>`;
}

// ───────── 依頼の一覧 ─────────
function starStr(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

function listHTML() {
  const pr = app.save.progress;
  let h = `<header class="bar"><button class="btn" data-act="title">← タイトル</button><h2><span class="lg">依頼の一覧</span><span class="sm">一覧</span></h2>${freeOpen() ? `<button class="btn small" data-act="free">自由演奏</button>` : ""}<span class="tot">★ ${totalStars(pr)} / ${COMMISSIONS.length * 3}</span></header><div class="chapters">`;
  for (const ch of CHAPTERS) {
    const cs = COMMISSIONS.filter((c) => c.chapter === ch.id);
    if (!cs.length) continue;
    const open = isOpen(cs[0].id, pr);
    const chStars = cs.reduce((n, c) => n + starsOf(c.id, pr[c.id]?.best ?? 0), 0);
    const chPerf = cs.filter((c) => isPerfect(c.id, pr[c.id]?.best ?? 0)).length;
    h += `<section class="chap${open ? '' : ' locked'}"><h3>${ch.id}章 ${esc(ch.title)}<span class="chap-stat">★ ${chStars} / ${cs.length * 3}${chPerf ? `　♛ ${chPerf}` : ''}</span></h3><p class="chap-text">${open ? esc(ch.text) : '前の章の最後の依頼で ★1 を取ると開く'}</p><div class="cards">`;
    for (const c of cs) {
      const o = isOpen(c.id, pr);
      const best = pr[c.id]?.best ?? 0;
      const n = starsOf(c.id, best);
      const perf = isPerfect(c.id, best);
      h += `<button class="ccard${o ? '' : ' locked'}${perf ? ' perfect' : ''}" data-open="${c.id}" ${o ? '' : 'disabled'}>
        <span class="cid">${c.id}</span><span class="ctitle">${o ? esc(c.title) : '？'}</span>
        <span class="cstars" aria-label="★${n}">${starStr(n)}${perf ? '<i class="crown" title="完ぺき">♛</i>' : ''}</span>
        <span class="cbest">${best ? '記録 ' + fmt(best) : o ? 'まだ' : ''}</span></button>`;
    }
    h += '</div></section>';
  }
  return h + '</div>';
}

// ───────── 組む画面 ─────────
const freeOpen = () => starsOf('1-1', app.save.progress['1-1']?.best ?? 0) >= 1;
const metFn = () => (id) => isOpen(id, app.save.progress);

function openWork(id) {
  const fp = String(id).startsWith('free') ? (parseFreeId(id) || { L: 40, K: 4 }) : null;
  const c = fp ? makeFree(fp.L, fp.K, metFn()) : commissionById(id);
  const rec = fp ? app.save.free : app.save.progress[id];
  const empty = () => Array.from({ length: c.K }, () => ({ gear: null, bell: null }));
  let build = empty();
  const src = Array.isArray(rec?.cur) ? rec.cur : Array.isArray(rec?.build) ? rec.build : null;
  const num = (v) => (Number.isInteger(v) ? v : null);
  if (src) src.forEach((a, i) => { if (i < c.K && a && typeof a === 'object') build[i] = { gear: num(a.gear), bell: num(a.bell) }; });
  // 依頼の札が変わった版の古い保存は、組み方だけ捨てる（開けなくならないように）
  if (validateBuild(c, build).length || (fp && usesLocked(c, build))) build = empty();
  app.work = { c, build, sel: null, hist: [], res: play(c, build), playing: null, shown: 0, msg: '' };
  if (!fp) app.save.lastId = id;
  persist();
}

// 今の組み方を残す（自由演奏は点を残さず、組み方と長さ・軸だけ）
function saveCur(w) {
  const cur = w.build.map((a) => ({ ...a }));
  if (w.c.free) { app.save.free = { L: w.c.L, K: w.c.K, cur }; return; }
  const rec = app.save.progress[w.c.id] || { best: 0, build: null, plays: 0 };
  app.save.progress[w.c.id] = { ...rec, cur };
}

function usedBy(type, idx) {
  const w = app.work;
  return w.build.findIndex((a) => a[type] === idx);
}

function workHTML() {
  const w = app.work;
  const c = w.c;
  const st = STARS[c.id] || { stars: [0, 0, 0], opt: 0 };
  const best = app.save.progress[c.id]?.best ?? 0;
  const nst = starsOf(c.id, best);
  const goal = c.free ? '<span class="goal-best">記録も★もない。好きに鳴らす</span>' : st.stars.map((x, i) => `<span class="goal-star${nst > i ? ' got' : ''}">★${i + 1} ${fmt(x)}</span>`).join('');
  return `<header class="bar work-bar">
      <button class="btn" data-act="list">← 一覧</button>
      <h2>${c.free ? '' : `<span class="cid">${c.id}</span> `}${esc(c.title)}</h2>
      <div class="goal">${goal}${c.free ? '' : `<span class="goal-best">記録 ${best ? fmt(best) : '—'}${isPerfect(c.id, best) ? ' <i class="crown">♛</i>' : ''}</span>`}</div>
      <button class="btn small" data-act="code" aria-label="設計図"><span class="lg">設計図</span><span class="sm">設</span></button>
      <button class="btn small" data-act="book" aria-label="図鑑"><span class="lg">図鑑</span><span class="sm">図</span></button>
      <button class="btn small" data-act="help" aria-label="遊び方"><span class="lg">遊び方</span><span class="sm">？</span></button>
    </header>
    <div class="work">
      <aside class="info">
        <div class="req"><p class="from">${c.free ? '自由演奏' : esc(c.from) + 'より'}</p><p>${esc(c.text)}</p>${c.teach ? `<p class="teach">${esc(c.teach)}</p>` : ''}${hintHTML()}</div>
        <div class="rules"><h4>決まり</h4><ul>
          <li><b>曲の長さ</b> ${c.L}拍（×1 で ${Math.round(c.L * 0.45)}秒）${c.free ? `<span class="free-pick">${FREE_L.map((L) => `<button class="btn small${L === c.L ? ' on' : ''}" data-act="free-L" data-v="${L}" ${w.playing ? 'disabled' : ''}>${L}</button>`).join('')}</span>` : ''}</li>
          <li><b>軸</b> ${c.K}つ（どの軸につけても同じ）${c.free ? `<span class="free-pick">${FREE_K.map((K) => `<button class="btn small${K === c.K ? ' on' : ''}" data-act="free-K" data-v="${K}" ${w.playing ? 'disabled' : ''}>${K}</button>`).join('')}</span>` : ''}</li>
          ${(c.rules || []).map((r) => { const l = ruleLabel(r); return `<li class="rule-${r.kind}">${isNew(c, 'rule:' + r.kind) ? NEW_MARK : ''}<b>${esc(l.name)}</b> ${esc(l.text)}</li>`; }).join('')}
        </ul></div>
        <div class="chordtab"><h4>和音の倍率</h4><p class="small">同じ拍に鳴った鐘の数</p><table><tr>${[1, 2, 3, 4, 5, 6, 7, 8].filter((n) => n <= maxChord(c)).map((n) => `<td><span class="cn">${n}つ${n === 8 ? '以上' : ''}</span><span class="cx">×${chordMult(n)}</span></td>`).join('')}</tr></table>
          <p class="small formula">点 ＝ 音の合計 × 和音の倍率${(c.rules || []).some((r) => ['strong', 'claps', 'finale'].includes(r.kind)) || c.bells.some((b) => ['shime', 'yobi'].includes(b.kind)) ? ' × 決まり・鐘の効果' : ''}</p></div>
      </aside>
      <section class="box">
        <div class="mini-cond">${miniCondHTML(c)}</div>
        <div class="axles k${c.K}">${w.build.map((a, i) => axleHTML(i)).join('')}</div>
        <div class="readout">
          <div class="ro-beat"><span class="lbl">拍</span><span id="ro-t">0</span><span class="of">/ ${c.L}</span></div>
          <div class="ro-score"><span class="lbl">点</span><span id="ro-score">0</span></div>
          <div class="ro-calc" id="ro-calc">${w.playing ? '' : '「鳴らす」で曲が始まる'}</div>
        </div>
        <div class="staffwrap" id="staffwrap"></div>
      </section>
      <div class="selbar" id="selbar">${selbarHTML()}</div>
      <section class="tray${c.free ? ' tabbed' : ''}" data-tray="1">
        ${c.free ? trayTabsHTML(c) : ''}
        ${!c.free || app.trayTab !== 'bell' ? `<div class="tray-row">${c.free ? '' : '<h4>手元の歯車</h4>'}<div class="pieces">${c.gears.map((g, i) => (g.locked ? '' : gearCardHTML(g, i))).join('')}</div></div>` : ''}
        ${!c.free || app.trayTab === 'bell' ? `<div class="tray-row">${c.free ? '' : '<h4>手元の鐘</h4>'}<div class="pieces">${c.bells.map((b, i) => (b.locked ? '' : bellCardHTML(b, i))).join('')}</div></div>` : ''}
      </section>
      <div class="controls">
        <button class="btn primary big" data-act="play" id="btn-play">${w.playing ? '■ 止める' : '▶ 鳴らす'}</button>
        <button class="btn" data-act="speed" id="btn-speed"><span class="lg">速さ </span>×${app.save.settings.speed}</button>
        <button class="btn" data-act="skip">${w.playing ? '結果へ' : '<span class="lg">飛ばして</span>結果'}</button>
        <button class="btn" data-act="undo" ${w.hist.length && !w.playing ? '' : 'disabled'}><span class="lg">元に</span>戻す</button>
        <button class="btn" data-act="clear" ${w.playing ? 'disabled' : ''}>全部外す</button>
      </div>
    </div>`;
}

// ヒント：1段目は考え方、2段目は AI の一番から1組（答えに近いので段を分ける）
function hintHTML() {
  const w = app.work;
  const c = w.c;
  const lv = w.hint || 0;
  if (!c.hint || c.free) return '';
  if (lv === 0) return '<div class="hint"><button class="btn small" data-act="hint">ヒントを見る</button></div>';
  let h = `<div class="hint"><p class="hint-text"><b>ヒント</b> ${esc(c.hint)}</p>`;
  if (lv === 1) return h + '<button class="btn small" data-act="hint">もっと（AI の一番から1組）</button></div>';
  const st = STARS[c.id];
  const bname = (bi) => { const bl = bellLabel(c.bells[bi]); const dup = c.bells.filter((x) => x.kind === c.bells[bi].kind).length > 1; return dup ? `${bl.pitch}の${bl.name}` : bl.name; };
  const gname = (gi) => { const gg = c.gears[gi]; return `${gearLabel(gg).name}${gg.p}${gg.q ? '/' + gg.q : ''}`; };
  const pair = hintPair();
  if (st && (w.res?.total ?? 0) >= st.opt) h += '<p class="hint-text">今の組み方で、AI の一番と同じ点（完ぺき）。</p>';
  else if (pair) {
    h += `<p class="hint-text"><b>AI の一番では</b> ${esc(gname(pair[0]))} に ${esc(bname(pair[1]))}。${(st?.build || []).length < c.K ? `（一番は軸を${st.build.length}つだけ使う）` : ''}</p>`;
  } else {
    const extra = w.build.findIndex((x) => x.gear != null && x.bell != null && !(st?.build || []).some(([g, bb]) => g === x.gear && bb === x.bell));
    h += extra >= 0
      ? `<p class="hint-text">AI の一番の組は全部ある。軸${extra + 1}の組（${esc(gname(w.build[extra].gear))} に ${esc(bname(w.build[extra].bell))}）は一番にない。外すと？</p>`
      : '<p class="hint-text">今の組み方は、AI の一番と同じ組をもう全部使っている。</p>';
  }
  return h + '</div>';
}
// AI の一番の組のうち、今の組み方にまだない1組（見せるたびに同じ物）
function hintPair() {
  const w = app.work;
  const best = STARS[w.c.id]?.build || [];
  return best.find(([g, b]) => !w.build.some((a) => a.gear === g && a.bell === b)) || null;
}

// その依頼で出せる一番大きい和音（ふたごがねは2つ分）。表は4つまでは必ず出す
function maxChord(c) {
  const tw = c.bells.filter((b) => b.kind === 'futago').length;
  return Math.max(4, Math.min(8, c.K + Math.min(tw, c.K)));
}

// スマホで箱の上に出す短い条件（決まりと和音の倍率。いつも見える所に）
function miniCondHTML(c) {
  const chips = [`${c.L}拍`, `軸${c.K}つ`, ...(c.rules || []).map((r) => { const l = ruleLabel(r); return `${l.name}：${l.text}`; })];
  const chord = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => n <= maxChord(c)).map((n) => `${n}つ×${chordMult(n)}`).join(' ');
  // 自由演奏：スマホでも長さと軸を箱の上で選べる
  const free = c.free ? `<div class="free-mini">${freePickHTML(c)}</div>` : '';
  return (c.teach ? `<p class="mini-teach">${esc(c.teach)}</p>` : '') + free + chips.map((x) => `<span class="chip">${esc(x)}</span>`).join('') + `<span class="chip chord">和音 ${chord}</span>`
    + (c.hint && !c.free ? '<button class="btn small chip-hint" data-act="hint-go">ヒントは下 ↓</button>' : '');
}
function freePickHTML(c) {
  const p = !!app.work?.playing;
  const row = (lbl, act, vals, cur, unit) => `<span class="free-pick"><b>${lbl}</b>${vals.map((v) => `<button class="btn small${v === cur ? ' on' : ''}" data-act="${act}" data-v="${v}" ${p ? 'disabled' : ''}>${v}${unit}</button>`).join('')}</span>`;
  return row('長さ', 'free-L', FREE_L, c.L, '') + row('軸', 'free-K', FREE_K, c.K, '');
}

function axleHTML(i) {
  const w = app.work;
  const c = w.c;
  const a = w.build[i];
  const g = a.gear != null ? c.gears[a.gear] : null;
  const b = a.bell != null ? withDefaults(c.bells[a.bell]) : null;
  const selG = w.sel && w.sel.type === 'gear' && w.sel.axle === i;
  const selB = w.sel && w.sel.type === 'bell' && w.sel.axle === i;
  const target = w.sel ? ' target' : '';
  const r = 40;
  const gearInner = g
    ? `<svg class="axle-gear gk-${g.kind || 'fixed'}" viewBox="-46 -46 92 92" aria-hidden="true">
        <g class="rot" id="rot-${i}"><path d="${gearPath(g.p, r, g.kind)}" class="gear-body" id="gp-${i}"/><circle r="${r * 0.6}" class="gear-face"/><circle cx="0" cy="${-r * 0.92}" r="5.5" class="gear-pin" style="fill:${b ? PITCH_COLORS[b.pitch] : '#8a7a66'}"/></g>
        <text y="13" class="gear-num" id="gn-${i}">${g.p}</text>
        ${GEAR_MARK[g.kind] ? `<text y="34" class="gear-mark">${GEAR_MARK[g.kind]}</text>` : ''}
      </svg>`
    : `<div class="empty-slot">歯車</div>`;
  const bellInner = b ? `<div class="bell-hang" id="bh-${i}">${bellSVG(b.kind, b.pitch, { size: 52 })}</div>` : `<div class="empty-slot bell">鐘</div>`;
  const gl = g ? gearLabel(g) : null;
  const bl = b ? bellLabel(b) : null;
  return `<div class="axle${target}" data-axle="${i}">
    <div class="slot bell-slot${selB ? ' sel' : ''}${b ? ' filled' : ''}" data-slot="bell" data-axle="${i}" tabindex="0" role="button" aria-label="軸${i + 1}の鐘">${bellInner}</div>
    <div class="striker" aria-hidden="true"></div>
    <div class="slot gear-slot${selG ? ' sel' : ''}${g ? ' filled' : ''}" data-slot="gear" data-axle="${i}" tabindex="0" role="button" aria-label="軸${i + 1}の歯車">${gearInner}</div>
    <div class="axle-label">
      <div class="al-gear">${gl ? esc(gl.short) : '<span class="muted">歯車なし</span>'}</div>
      <div class="al-bell">${bl ? `<b style="color:${PITCH_COLORS[b.pitch]}">${esc(bl.pitch)}</b> ${esc(bl.name)}<br><span class="eff">${esc(bl.text)}</span>` : '<span class="muted">鐘なし</span>'}</div>
    </div>
  </div>`;
}

// 自由演奏の手元のタブ（札が多いので、歯車と鐘を分けて流す量を減らす）
function trayTabsHTML(c) {
  const ng = c.gears.filter((g) => !g.locked).length;
  const nb = c.bells.filter((b) => !b.locked).length;
  const tab = (v, label, n) => `<button class="tray-tab${(app.trayTab === 'bell') === (v === 'bell') ? ' on' : ''}" data-act="tray-tab" data-v="${v}" role="tab" aria-selected="${(app.trayTab === 'bell') === (v === 'bell')}">${label} <span class="n">${n}</span></button>`;
  return `<div class="tray-tabs" role="tablist">${tab('gear', '手元の歯車', ng)}${tab('bell', '手元の鐘', nb)}</div>`;
}

function gearCardHTML(g, i) {
  const w = app.work;
  const at = usedBy('gear', i);
  const sel = w.sel && w.sel.type === 'gear' && w.sel.idx === i;
  const l = gearLabel(g);
  return `<button class="piece gear-piece${at >= 0 ? ' used' : ''}${sel ? ' sel' : ''}" data-piece="gear:${i}" title="${esc(l.name + '：' + l.text)}">
    ${isNew(w.c, 'gear:' + g.kind) ? NEW_MARK : ''}${gearSVG(g.p, { size: 46, kind: g.kind, q: g.q })}<span class="pc-text">${esc(l.short)}</span>${at >= 0 ? `<span class="pc-at">軸${at + 1}</span>` : ''}</button>`;
}

function bellCardHTML(b0, i) {
  const w = app.work;
  const b = withDefaults(b0);
  const at = usedBy('bell', i);
  const sel = w.sel && w.sel.type === 'bell' && w.sel.idx === i;
  const l = bellLabel(b);
  return `<button class="piece bell-piece${at >= 0 ? ' used' : ''}${sel ? ' sel' : ''}" data-piece="bell:${i}" style="--pc:${PITCH_COLORS[b.pitch]}" title="${esc(l.pitch + 'の' + l.name + '：' + l.text)}">
    ${isNew(w.c, 'bell:' + b.kind) ? NEW_MARK : ''}${bellSVG(b.kind, b.pitch, { size: 40 })}<span class="pc-name"><b>${esc(l.pitch)}</b> ${esc(l.name)}</span><span class="pc-text">${esc(l.text)}</span>${at >= 0 ? `<span class="pc-at">軸${at + 1}</span>` : ''}</button>`;
}

function selbarHTML() {
  const w = app.work;
  if (w.playing) return '<span>鳴らしている間は組めない。「止める」で組み直せる。</span>';
  if (w.msg) return `<span class="warn">${esc(w.msg)}</span>`;
  if (!w.sel) {
    const any = w.build.some((a) => a.gear != null || a.bell != null);
    return any ? '<span>札を押して選ぶ → 軸を押すとつく。ドラッグでも動かせる。</span>' : '<span><b>1.</b> 手元の歯車を押す → <b>2.</b> 軸を押す → 鐘も同じように → <b>3.</b>「鳴らす」</span>';
  }
  const c = w.c;
  const piece = w.sel.type === 'gear' ? gearLabel(c.gears[w.sel.idx]).text : (() => { const l = bellLabel(c.bells[w.sel.idx]); return `${l.pitch} ${l.name}`; })();
  const from = w.sel.axle != null ? `（軸${w.sel.axle + 1}）` : '';
  return `<span>選んでいる：<b>${esc(piece)}</b>${from} ─ 軸を押すとつく${w.sel.axle != null ? '。手元に落としても外れる' : ''}</span>${w.sel.axle != null ? '<button class="btn small" data-act="unplace">外す</button>' : ''}<button class="btn small" data-act="desel">選ぶのをやめる</button>`;
}

function afterWorkRender() {
  drawStaff();
  updateReadout(0, 0, null);
}

function drawStaff() {
  const w = app.work;
  const wrap = $('#staffwrap');
  if (!wrap) return;
  const width = wrap.clientWidth || 800;
  const { svg, lay } = staffSVG(w.c, w.build, w.res, width);
  wrap.innerHTML = svg;
  w.lay = lay;
}

function updateReadout(t, score, beat) {
  const rt = $('#ro-t');
  const rs = $('#ro-score');
  if (rt) rt.textContent = t;
  if (rs) rs.textContent = fmt(score);
  const rc = $('#ro-calc');
  if (!rc || beat === null || beat === undefined) return;
  if (!beat.count && rc.innerHTML) { rc.classList.add('rest'); return; }
  rc.classList.remove('rest');
  rc.innerHTML = calcHTML(beat);
}

function calcHTML(b) {
  if (!b.count) return '<span class="muted">（休み）</span>';
  const c = app.work.c;
  const parts = b.ring.map((i, k) => {
    const bl = withDefaults(c.bells[app.work.build[i].bell]);
    if (bl.kind === 'hitori' && b.count === 1 && bl.x > 1 && b.tones[k] % bl.x === 0) return `<span style="color:${PITCH_COLORS[bl.pitch]}">${fmt(b.tones[k] / bl.x)} ×${bl.x}<small>ひとり</small></span>`;
    return `<span style="color:${PITCH_COLORS[bl.pitch]}">${fmt(b.tones[k])}</span>`;
  }).join('＋');
  const ms = b.mults.map((m) => `×${m.x}<small>${{ strong: '強拍', claps: '手拍子', finale: '終わり', shime: 'しめ', yobi: 'よび' }[m.why] || ''}</small>`).join(' ');
  const res = `<b class="${b.zero ? 'zero' : ''}">${b.zero ? '0（しずかに）' : fmt(b.score)}</b>`;
  // 鐘が1つのときは和音の倍率（×1）を出さない
  if (b.count === 1) return `${parts}${ms ? ' ' + ms : ''} ＝ ${res}`;
  const chordName = CHORD_NAMES[b.count] || `${b.count}つ`;
  return `${parts} ＝ ${fmt(b.sum)} × ${b.chord}<small>${chordName}</small> ${ms} ＝ <b class="${b.zero ? 'zero' : ''}">${b.zero ? '0（しずかに）' : fmt(b.score)}</b>`;
}

// ───────── 札を動かす ─────────
function changeBuild(fn) {
  const w = app.work;
  w.hist.push(w.build.map((a) => ({ ...a })));
  if (w.hist.length > 60) w.hist.shift();
  fn(w.build);
  w.sel = null;
  w.msg = '';
  w.res = play(w.c, w.build);
  saveCur(w);
  persist();
  render();
}

function placeSel(axle) {
  const w = app.work;
  const s = w.sel;
  if (!s) return;
  const type = s.type;
  if (s.axle === axle) { w.sel = null; render(); return; }
  blip('put');
  changeBuild((b) => {
    if (s.axle != null) {
      const there = b[axle][type];
      b[axle][type] = s.idx;
      b[s.axle][type] = there;
    } else {
      b[axle][type] = s.idx;
    }
  });
}

function removeSel() {
  const s = app.work.sel;
  if (!s || s.axle == null) { app.work.sel = null; render(); return; }
  blip('off');
  changeBuild((b) => { b[s.axle][s.type] = null; });
}

function tap(target) {
  const w = app.work;
  if (!w || w.playing) return;
  w.msg = '';
  if (target.kind === 'piece') {
    const at = usedBy(target.type, target.idx);
    const same = w.sel && w.sel.type === target.type && w.sel.idx === target.idx;
    if (same) w.sel = null;
    else w.sel = { type: target.type, idx: target.idx, axle: at >= 0 ? at : null };
    render();
  } else if (target.kind === 'slot') {
    if (w.sel) { placeSel(target.axle); return; }
    const idx = w.build[target.axle][target.slot];
    if (idx == null) return;
    w.sel = { type: target.slot, idx, axle: target.axle };
    if (w.c.free) app.trayTab = target.slot;
    render();
  } else if (target.kind === 'tray') {
    if (w.sel) removeSel();
  }
}

function targetFrom(el) {
  if (!el) return null;
  const p = el.closest('[data-piece]');
  if (p) { const [type, idx] = p.dataset.piece.split(':'); return { kind: 'piece', type, idx: Number(idx) }; }
  const s = el.closest('[data-slot]');
  if (s) return { kind: 'slot', slot: s.dataset.slot, axle: Number(s.dataset.axle) };
  const ax = el.closest('[data-axle]');
  if (ax) return { kind: 'slot', slot: 'gear', axle: Number(ax.dataset.axle) };
  if (el.closest('[data-tray]')) return { kind: 'tray' };
  return null;
}

// ドラッグ：押して6px 動いたら持つ。離した所が軸ならつける、手元なら外す
let drag = null;
document.addEventListener('pointerdown', (e) => {
  if (app.screen !== 'work' || !app.work || app.work.playing) return;
  if (e.button !== 0) return;
  const t = targetFrom(e.target);
  if (!t || t.kind === 'tray') return;
  if (t.kind === 'slot' && app.work.build[t.axle][t.slot] == null) return;
  const d = { t, x: e.clientX, y: e.clientY, moving: false, ghost: null, el: e.target.closest('[data-piece],[data-slot]') };
  // 指のときは長押し（0.22秒）で持つ。その前に動いたら画面を流す
  if (e.pointerType === 'touch') {
    d.touch = true;
    d.armed = false;
    d.timer = setTimeout(() => { if (drag === d) { d.armed = true; d.el?.classList.add('held'); navigator.vibrate?.(10); } }, 220);
  }
  drag = d;
});
function dropDrag() {
  if (!drag) return;
  clearTimeout(drag.timer);
  drag.el?.classList.remove('held');
  if (drag.ghost) drag.ghost.remove();
  document.body.classList.remove('dragging');
  drag = null;
}
// 長押しで持ったあとは画面を流さない
document.addEventListener('touchmove', (e) => { if (drag && (drag.armed || drag.moving)) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => { if (drag?.touch) e.preventDefault(); });
document.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const d = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
  if (drag.touch && !drag.armed && !drag.moving) {
    if (d > 6) dropDrag(); // 長押しの前に動いた → 流す
    return;
  }
  if (!drag.moving && d > (drag.touch ? 2 : 6)) {
    clearTimeout(drag.timer);
    drag.el?.classList.remove('held');
    drag.moving = true;
    const w = app.work;
    // 持った札を選ぶ
    if (drag.t.kind === 'piece') {
      const at = usedBy(drag.t.type, drag.t.idx);
      w.sel = { type: drag.t.type, idx: drag.t.idx, axle: at >= 0 ? at : null };
    } else {
      w.sel = { type: drag.t.slot, idx: w.build[drag.t.axle][drag.t.slot], axle: drag.t.axle };
    }
    const c = w.c;
    const g = document.createElement('div');
    g.className = 'ghost';
    g.innerHTML = w.sel.type === 'gear' ? gearSVG(c.gears[w.sel.idx].p, { size: 56, kind: c.gears[w.sel.idx].kind, q: c.gears[w.sel.idx].q }) : (() => { const b = withDefaults(c.bells[w.sel.idx]); return bellSVG(b.kind, b.pitch, { size: 52 }); })();
    document.body.appendChild(g);
    drag.ghost = g;
    document.body.classList.add('dragging');
    $$('.axle').forEach((a) => a.classList.add('target'));
  }
  if (drag.moving) {
    drag.ghost.style.transform = `translate(${e.clientX - 28}px, ${e.clientY - 28}px)`;
    drag.cy = e.clientY;
    if (!drag.scrolling) { drag.scrolling = true; requestAnimationFrame(edgeScroll); }
    e.preventDefault();
  }
});
// 持って画面の上下の端に来たら、画面を流す（遠い軸まで運べるように）
function edgeScroll() {
  if (!drag?.moving) return;
  const top = 80;
  const bottom = window.innerHeight - (window.innerWidth <= 760 ? 150 : 80);
  const y = drag.cy;
  const v = y < top ? -(top - y) / 3 : y > bottom ? (y - bottom) / 3 : 0;
  if (v) window.scrollBy(0, Math.max(-24, Math.min(24, v)));
  requestAnimationFrame(edgeScroll);
}
document.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag;
  clearTimeout(d.timer);
  d.el?.classList.remove('held');
  drag = null;
  if (!d.moving) return; // ただの押す → click で扱う
  d.ghost.remove();
  document.body.classList.remove('dragging');
  const under = document.elementFromPoint(e.clientX, e.clientY);
  const t = targetFrom(under);
  suppressClick = true;
  setTimeout(() => { suppressClick = false; }, 0);
  if (t && (t.kind === 'slot')) placeSel(t.axle);
  else if (t && (t.kind === 'tray' || t.kind === 'piece')) removeSel();
  else { app.work.sel = null; render(); }
});
document.addEventListener('pointercancel', () => {
  if (drag?.moving) { app.work.sel = null; render(); }
  dropDrag();
});
let suppressClick = false;

// ───────── 鳴らす ─────────
function stopPlaying() {
  const w = app.work;
  if (w && w.playing) { w.playing.stop(); w.playing = null; }
  $('#app')?.classList.remove('is-playing');
}

function startPlay() {
  const w = app.work;
  if (!w.build.some((a) => a.gear != null && a.bell != null)) {
    w.msg = '歯車と鐘の両方がついた軸がない。札を押してから軸を押そう。';
    blip('error');
    render();
    return;
  }
  w.sel = null;
  $$('.sel').forEach((e) => e.classList.remove('sel'));
  $$('.target').forEach((e) => e.classList.remove('target'));
  w.spans = [];
  w.res = play(w.c, w.build);
  const res = w.res;
  let score = 0;
  w.playing = createPlayer({
    res, L: w.c.L, speed: app.save.settings.speed,
    onBeat: (t, quiet) => {
      const b = res.beats[t - 1];
      if (!b) return;
      score += b.score;
      if (!quiet) {
        if (b.count) {
          ringChord(b.ring.map((i) => w.c.bells[w.build[i].bell]), { loud: b.count >= 4 ? 1.35 : 1 });
          if (b.count >= 4) flashBig(b.count);
          b.ring.forEach((i, k) => { swing(i, b.count); toneTag(i, b.tones[k]); });
          popScore(b);
        }
        updateReadout(t, score, b);
      } else {
        updateReadout(t, score, null);
      }
      moveCursor(t);
    },
    onFrame: (tau) => spinGears(tau),
    onEnd: () => {
      const total = res.total;
      updateReadout(res.stoppedAt != null ? res.stoppedAt - 1 : w.c.L, total, null);
      w.playing = null;
      $('#app').classList.remove('is-playing');
      render();
      updateReadout(res.stoppedAt != null ? res.stoppedAt - 1 : w.c.L, total, null);
      finishSong(total);
    },
  });
  // 画面の一部だけ変える（組む所を止める）
  $('#btn-play').textContent = '■ 止める';
  $('[data-act="skip"]').textContent = '結果へ';
  $('#selbar').innerHTML = selbarHTML();
  for (const b of $$('[data-act=undo],[data-act=clear]')) b.disabled = true;
  $('#app').classList.add('is-playing');
  $('#ro-calc').innerHTML = '';
}

function spinGears(tau) {
  const w = app.work;
  const res = w.res;
  w.build.forEach((a, i) => {
    const ax = res.axles[i];
    const rot = document.getElementById(`rot-${i}`);
    if (!rot || !ax || a.bell == null) return;
    const { frac, span } = axleAngle(ax, tau);
    // 1回まわるのが 0.5 秒より速いと目で追えないので、まわさずピンを上に置いたまま（鳴るときに鐘が揺れて光る）
    const fast = span && span * BEAT_MS / (app.save.settings.speed || 1) < 600;
    rot.setAttribute('transform', `rotate(${fast ? 0 : (frac * 360).toFixed(1)})`);
    const g = w.c.gears[a.gear];
    if (g.kind !== 'fixed' && span && w.spans[i] !== span) {
      w.spans[i] = span;
      const gn = document.getElementById(`gn-${i}`);
      if (gn) gn.textContent = span;
      const gp = document.getElementById(`gp-${i}`);
      if (gp) gp.setAttribute('d', gearPath(span, 40, g.kind));
    }
  });
}

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function swing(i, count) {
  if (calm()) return;
  const el = document.getElementById(`bh-${i}`);
  if (!el || !el.animate) return;
  const deg = 10 + Math.min(count, 5) * 3;
  el.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${deg}deg)` }, { transform: `rotate(${-deg * 0.7}deg)` }, { transform: `rotate(${deg * 0.4}deg)` }, { transform: 'rotate(0deg)' }], { duration: 520, easing: 'ease-out' });
  const slot = el.closest('.axle');
  if (slot && slot.animate) slot.animate([{ boxShadow: `0 0 0 0 rgba(255,214,120,0)` }, { boxShadow: `0 0 ${10 + count * 6}px ${2 + count * 2}px rgba(255,214,120,.75)` }, { boxShadow: '0 0 0 0 rgba(255,214,120,0)' }], { duration: 600 });
}

// 鳴った軸の上に、その鐘の音を小さく出す（18px、0.7秒）
function toneTag(i, tone) {
  const slot = document.getElementById(`bh-${i}`)?.closest('.axle');
  if (!slot || !slot.animate) return;
  slot.querySelector('.tone-tag')?.remove();
  const f = document.createElement('span');
  f.className = 'tone-tag';
  f.textContent = fmt(tone);
  f.setAttribute('aria-hidden', 'true');
  slot.appendChild(f);
  const a = f.animate([{ opacity: 0, transform: 'translate(-50%, 4px)' }, { opacity: 1, transform: 'translate(-50%, -4px)', offset: 0.1 }, { opacity: 1, transform: 'translate(-50%, -8px)', offset: 0.85 }, { opacity: 0, transform: 'translate(-50%, -12px)' }], { duration: 800, easing: 'ease-out' });
  a.onfinish = () => f.remove();
}

function popScore(b) {
  const el = $('#ro-score');
  if (!el || !el.animate) return;
  floatGain(b);
  const big = b.count >= 3 ? 1.35 : b.count === 2 ? 1.18 : 1.06;
  el.animate([{ transform: 'scale(1)' }, { transform: `scale(${big})` }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
}

// 点の数字の跳ね：その拍の点が点の横から浮かんで消える（大きい拍ほど大きく、0.9秒）
function floatGain(b) {
  const box = document.querySelector('.readout .ro-score');
  if (!box || !box.animate) return;
  if (!b.zero && !b.score) return;
  const f = document.createElement('span');
  f.className = 'ro-gain' + (b.zero ? ' zero' : '') + (b.count >= 4 ? ' big' : '');
  f.textContent = b.zero ? '0' : '+' + fmt(b.score);
  f.style.fontSize = Math.min(18 + b.count * 4, window.innerWidth < 700 ? 24 : 38) + 'px';
  f.setAttribute('aria-hidden', 'true');
  box.appendChild(f);
  const a = f.animate([{ transform: 'translateY(0) scale(.7)', opacity: 0 }, { transform: 'translateY(-14px) scale(1.1)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-34px) scale(1)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
  a.onfinish = () => f.remove();
}

// 大きな和音（4つ以上）：軸の箱がぱっと光る
function flashBig(count) {
  if (calm()) return;
  const box = document.querySelector('.axles');
  if (!box || !box.animate) return;
  const k = Math.min(count, 7);
  box.animate([{ boxShadow: '0 0 0 0 rgba(255,220,130,0)', filter: 'brightness(1)' }, { boxShadow: `0 0 ${20 + k * 8}px ${6 + k * 3}px rgba(255,220,130,.6)`, filter: 'brightness(1.25)' }, { boxShadow: '0 0 0 0 rgba(255,220,130,0)', filter: 'brightness(1)' }], { duration: 700, easing: 'ease-out' });
}

function moveCursor(t) {
  const w = app.work;
  const cur = document.getElementById('staff-cursor');
  if (!cur || !w.lay) return;
  const { x, y } = beatXY(w.lay, t);
  cur.setAttribute('x', x);
  cur.setAttribute('y', y + STAFF.top - 4);
  cur.style.opacity = 1;
}

function finishSong(total) {
  const w = app.work;
  const c = w.c;
  if (c.free) { saveCur(w); persist(); showResult({ total, free: true, nowStars: 0, prevStars: 0 }); return; }
  const before = app.save.progress[c.id]?.best ?? 0;
  const prevStars = starsOf(c.id, before);
  const r = recordScore(app.save.progress, c.id, total, w.build);
  app.save.progress = r.progress;
  app.save.progress[c.id].cur = w.build.map((a) => ({ ...a }));
  persist();
  const n = starsOf(c.id, Math.max(before, total));
  const nowStars = starsOf(c.id, total);
  const perfectNow = isPerfect(c.id, total) && !isPerfect(c.id, before);
  if (nowStars > prevStars || perfectNow) fanfare(prevStars, nowStars, perfectNow);
  showResult({ total, before, better: r.better, prevStars, nowStars, bestStars: n });
}

// ───────── 結果 ─────────
function showResult(info) {
  const w = app.work;
  const c = w.c;
  const res = w.res;
  const st = STARS[c.id] || { stars: [Infinity, Infinity, Infinity], opt: Infinity };
  const next = info.free ? null : nextCommission(c.id);
  const nextOpen = next && isOpen(next.id, app.save.progress);
  let topBeat = null;
  for (const b of res.beats) if (b && (!topBeat || b.score > topBeat.score)) topBeat = b;
  let topBell = -1;
  res.bellScore.forEach((s, i) => { if (topBell < 0 || s > res.bellScore[topBell]) topBell = i; });
  const tb = topBell >= 0 && w.build[topBell].bell != null ? bellLabel(c.bells[w.build[topBell].bell]) : null;
  const perfect = !info.free && isPerfect(c.id, info.total);
  const toNext = st.stars.find((x) => x > info.total);
  const starsRow = [0, 1, 2].map((i) => `<span class="rs${info.nowStars > i ? ' got' : ''}${info.nowStars > i && info.prevStars <= i ? ' new' : ''}" style="--d:${Math.max(0, i - info.prevStars) * 0.17 + 0.18}s">★</span>`).join('');
  const html = `<div class="dlg-box result${perfect ? ' is-perfect' : ''}">
    <h3>${c.free ? '' : `<span class="cid">${c.id}</span> `}${esc(c.title)}</h3>
    <div class="r-score"><span class="lbl">点</span> ${fmt(info.total)}</div>
    ${info.free ? '<p class="r-line">自由演奏（記録はしない）</p>' : `<div class="r-stars">${starsRow}</div>
    <p class="r-line">${perfect ? '<b class="crown">♛ 完ぺき！</b> AI が見つけた一番と同じ点' : toNext ? `次の★まで あと ${fmt(toNext - info.total)}` : `★3！ 完ぺき（${fmt(st.opt)}）まで あと ${fmt(st.opt - info.total)}`}</p>`}
    ${res.stoppedAt != null ? `<p class="r-line">ぜんまいが足りなくなった（${res.stoppedAt - 1}拍目まで鳴った）</p>` : ''}
    ${!info.free && !next && starsOf(c.id, Math.max(info.total, info.before || 0)) > 0 ? `<p class="r-line r-end">全部の依頼を終えた！ ★ ${totalStars(app.save.progress)} / ${COMMISSIONS.length * 3}・♛ ${COMMISSIONS.filter((x) => isPerfect(x.id, app.save.progress[x.id]?.best ?? 0)).length} / ${COMMISSIONS.length}。自由演奏でも遊べる</p>` : ''}
    <ul class="r-facts">
      ${topBeat && topBeat.score ? `<li>一番大きい拍：${topBeat.t}拍目（${topBeat.count === 1 ? '鐘1つ' : CHORD_NAMES[topBeat.count] || topBeat.count + 'つの和音'}）${fmt(topBeat.score)}点</li>` : ''}
      ${tb ? `<li>一番働いた鐘：${esc(tb.pitch)}の${esc(tb.name)}（${fmt(res.bellScore[topBell])}点）</li>` : ''}
      ${info.free ? '' : `<li>${info.better ? (info.before ? `新しい記録！（前は ${fmt(info.before)}）` : 'はじめての記録') : `記録は ${fmt(info.before)}`}</li>`}
    </ul>
    <div class="dlg-btns">
      <button class="btn" data-act="close-dlg">組み直す</button>
      ${next ? `<button class="btn primary" data-act="next" ${nextOpen ? '' : 'disabled'}>${nextOpen ? '次の依頼へ' : '★1 で次が開く'}</button>` : '<button class="btn primary" data-act="list">依頼の一覧へ</button>'}
    </div>
  </div>`;
  openDialog(html, 'result');
}

// ───────── ダイアログ ─────────
function openDialog(inner, kind = '') {
  const root = $('#dialog-root');
  root.innerHTML = `<div class="dlg ${kind}" data-dlg="1">${inner}</div>`;
  app.dialog = kind;
  $('#app').inert = true;
  const btn = root.querySelector('.dlg-btns .primary:not([disabled])') || root.querySelector('button');
  if (btn) btn.focus({ preventScroll: true });
}
function closeDialog() {
  $('#dialog-root').innerHTML = '';
  app.dialog = null;
  $('#app').inert = false;
  if (app.screen === 'work' && !app.work?.playing) render();
}

function showHelp() {
  openDialog(`<div class="dlg-box help"><div class="dlg-head"><h3>遊び方</h3><button class="btn small" data-act="close-dlg">閉じる</button></div><div class="dlg-scroll">${helpHTML(openChapter())}</div></div>`, 'help');
}

// 図鑑：出会った物（その依頼が開いている物）だけ見せる
function bookHTML() {
  const pr = app.save.progress;
  const entry = (key, title, svg, text) => {
    const f = FIRST[key];
    const open = f && isOpen(f.id, pr);
    if (!open) return `<div class="book-item locked"><div class="bi-pic">？</div><div><b>？？？</b><p class="small muted">${f ? f.id + ' で出会う' : ''}</p></div></div>`;
    return `<div class="book-item"><div class="bi-pic">${svg}</div><div><b>${esc(title)}</b><p>${esc(text)}</p><p class="small muted">初めて出る依頼：${f.id}</p></div></div>`;
  };
  const bells = Object.keys(BELL_KINDS).map((k) => {
    const f = FIRST['bell:' + k];
    const b = withDefaults(f ? f.piece : { kind: k, pitch: 0 });
    return entry('bell:' + k, BELL_KINDS[k].name, bellSVG(k, b.pitch, { size: 44 }), k === 'suzu' ? '札に書いてある音（1〜4）' : bellLabel(b).text);
  }).join('');
  const gears = Object.keys(GEAR_KINDS).map((k) => {
    const f = FIRST['gear:' + k];
    const g = f ? f.piece : { kind: k, p: 3 };
    return entry('gear:' + k, GEAR_KINDS[k].name, gearSVG(g.p, { size: 48, kind: k, q: g.q }), k === 'fixed' ? `数の拍ごとに1回鳴る（${g.p}なら ${g.p}・${g.p * 2}・${g.p * 3}…拍目）` : gearLabel(g).text);
  }).join('');
  const rules = Object.keys(RULE_KINDS).map((k) => {
    const f = FIRST['rule:' + k];
    return f ? entry('rule:' + k, RULE_KINDS[k].name, '<span class="bi-rule">決</span>', ruleLabel(f.piece).text + '（依頼によって数がちがう）') : '';
  }).join('');
  const chord = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${n}つ ×${chordMult(n)}`).join('・');
  return `<section><h4>和音の倍率</h4><p>${chord}</p></section>
    <section><h4>鐘</h4><div class="book-grid">${bells}</div></section>
    <section><h4>歯車</h4><div class="book-grid">${gears}</div></section>
    <section><h4>決まり</h4><div class="book-grid">${rules}</div></section>`;
}
function showBook() {
  openDialog(`<div class="dlg-box help book"><div class="dlg-head"><h3>図鑑</h3><button class="btn small" data-act="close-dlg">閉じる</button></div><div class="dlg-scroll">${bookHTML()}</div></div>`, 'book');
}

function showSettings() {
  const v = app.save.settings.volume;
  const opts = [[0, '切る'], [0.25, '小さく'], [0.5, 'ふつう'], [0.85, '大きく']];
  openDialog(`<div class="dlg-box settings"><div class="dlg-head"><h3>設定</h3><button class="btn small" data-act="close-dlg">閉じる</button></div>
    <div class="dlg-scroll">
      <div class="set-row"><span>音</span><div class="seg">${opts.map(([x, l]) => `<button class="btn small${x === v ? ' on' : ''}" data-vol="${x}">${l}</button>`).join('')}</div></div>
      <div class="set-row"><span>鳴らす速さ</span><div class="seg">${[1, 2, 4].map((x) => `<button class="btn small${x === app.save.settings.speed ? ' on' : ''}" data-spd="${x}">×${x}</button>`).join('')}</div></div>
      <div class="set-row"><span>記録</span><button class="btn small danger" data-act="wipe">データを消す</button></div>
      <p class="small muted">版 ${VERSION}</p>
    </div></div>`, 'settings');
}

function confirmWipe() {
  openDialog(`<div class="dlg-box confirm"><h3>データを消す？</h3><p>★・記録・組み方が全部なくなる。元に戻せない。</p>
    <div class="dlg-btns"><button class="btn" data-act="settings">やめておく</button><button class="btn danger" data-act="wipe-yes">消す</button></div></div>`, 'confirm');
}

// ───────── ボタン ─────────
document.addEventListener('click', (e) => {
  if (suppressClick) return;
  const act = e.target.closest('[data-act]');
  const vol = e.target.closest('[data-vol]');
  const spd = e.target.closest('[data-spd]');
  const open = e.target.closest('[data-open]');
  if (vol) { app.save.settings.volume = Number(vol.dataset.vol); setVolume(app.save.settings.volume); persist(); blip('put'); showSettings(); return; }
  if (spd) { app.save.settings.speed = Number(spd.dataset.spd); persist(); showSettings(); return; }
  if (open && !open.disabled) { go('work', open.dataset.open); return; }
  if (act) { doAct(act.dataset.act, act); return; }
  // ダイアログの外を押したら閉じる（結果は閉じない：ボタンで選ぶ）
  if (e.target.matches('.dlg') && app.dialog && app.dialog !== 'result' && app.dialog !== 'confirm') { closeDialog(); return; }
  if (app.screen === 'work' && !app.dialog) {
    const t = targetFrom(e.target);
    if (t) tap(t);
    if (t && t.kind === 'piece' && e.detail === 0) document.querySelector('[data-piece="' + t.type + ':' + t.idx + '"]')?.focus();
  }
});

function freeGo(L, K, build) {
  const w = app.work;
  const src = w?.c.free ? w.build : app.save.free?.cur;
  const keep = build || (Array.isArray(src) ? src : []);
  app.save.free = { L, K, cur: keep.slice(0, K) };
  // 軸を減らして札が外れるときは知らせる（外れた札は「元に戻す」でも戻らない）
  const lost = !build && keep.slice(K).some((a) => a && (a.gear != null || a.bell != null));
  // 長さ・軸を変えても、組み方の「元に戻す」は続ける（軸の数に合わせて切る・足す）
  const oldHist = w?.c.free && !build ? [...w.hist, w.build.map((a) => ({ ...a }))] : [];
  go('work', freeId(L, K));
  const nw = app.work;
  if (nw?.c.free && oldHist.length) {
    const fit = (b) => Array.from({ length: K }, (_, i) => (b[i] ? { gear: b[i].gear, bell: b[i].bell } : { gear: null, bell: null }));
    const same = (a, b) => a.every((x, i) => x.gear === b[i].gear && x.bell === b[i].bell);
    const h = oldHist.map(fit).filter((b) => !validateBuild(nw.c, b).length);
    while (h.length && same(h[h.length - 1], nw.build)) h.pop();
    nw.hist = h.slice(-60);
  }
  if (nw?.c.free && lost) nw.msg = `軸${K + 1}から先の札が外れた（「元に戻す」では戻らない）`;
  if (nw?.c.free && (oldHist.length || lost)) render();
}

function doAct(act, el) {
  const w = app.work;
  switch (act) {
    case 'free': if (freeOpen()) { const f = app.save.free; closeDialogQuiet(); freeGo(parseFreeId(freeId(f?.L, f?.K)) ? f.L : 40, parseFreeId(freeId(f?.L, f?.K)) ? f.K : 4); } break;
    case 'free-L': if (w?.c.free && !w.playing) freeGo(Number(el.dataset.v), w.c.K); break;
    case 'tray-tab': if (w?.c.free && app.trayTab !== el.dataset.v) { app.trayTab = el.dataset.v; render(); const tr = $('.tray'); if (tr) tr.scrollTop = 0; } break;
    case 'free-K': if (w?.c.free && !w.playing) freeGo(w.c.L, Number(el.dataset.v)); break;
    case 'start': {
      go('list');
      break;
    }
    case 'title': go('title'); break;
    case 'list': closeDialogQuiet(); go('list'); break;
    case 'help': showHelp(); break;
    case 'book': showBook(); break;
    case 'code': if (w) showCode(); break;
    case 'code-load': loadCode(); break;
    case 'code-copy': copyCode(); break;
    case 'hint-go': { const el = $('.hint'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.querySelector('button')?.focus({ preventScroll: true }); } } break;
    case 'hint': if (w) { w.hint = Math.min(2, (w.hint || 0) + 1); const el = $('.hint'); if (el) el.outerHTML = hintHTML(); } break;
    case 'settings': showSettings(); break;
    case 'close-dlg': closeDialog(); break;
    case 'wipe': confirmWipe(); break;
    case 'wipe-yes': wipe(); app.save = defaultSave(); setVolume(app.save.settings.volume); closeDialogQuiet(); go('title'); break;
    case 'next': { const n = nextCommission(w.c.id); closeDialogQuiet(); if (n) go('work', n.id); break; }
    case 'unplace': if (w && !w.playing) removeSel(); break;
    case 'desel': if (w) { w.sel = null; render(); } break;
    case 'play':
      if (w.playing) { stopPlaying(); $('#app').classList.remove('is-playing'); render(); } else startPlay();
      break;
    case 'speed': {
      const s = { 1: 2, 2: 4, 4: 1 }[app.save.settings.speed] || 1;
      app.save.settings.speed = s; persist();
      if (w.playing) w.playing.setSpeed(s);
      $('#btn-speed').innerHTML = `<span class="lg">速さ </span>×${s}`;
      break;
    }
    case 'skip':
      if (w.playing) w.playing.finish();
      else {
        if (!w.build.some((a) => a.gear != null && a.bell != null)) { startPlay(); return; }
        w.res = play(w.c, w.build);
        finishSong(w.res.total);
      }
      break;
    case 'undo':
      if (w.playing) break;
      if (w.hist.length) { w.build = w.hist.pop(); w.sel = null; w.res = play(w.c, w.build); saveCur(w); persist(); render(); }
      break;
    case 'clear':
      if (w.playing) break;
      if (w.build.some((a) => a.gear != null || a.bell != null)) changeBuild((b) => b.forEach((a) => { a.gear = null; a.bell = null; }));
      break;
    default: break;
  }
}
// 設計図：今の組み方を文字列で写す・貼った文字列を読み込む
function showCode(msg = '') {
  const w = app.work;
  const s = encodeBuild(w.c.id, w.build);
  openDialog(`<div class="dlg-box code-dlg">
    <h3>設計図（${w.c.free ? '自由演奏' : w.c.id}）</h3>
    <p class="small">今の組み方を短い文字列にした物。写して残したり、人に渡したりできる。</p>
    <div class="code-row"><input class="code-text" id="code-out" readonly value="${esc(s)}" aria-label="今の組み方の文字列"><button class="btn" data-act="code-copy">写す</button></div>
    <p class="small" id="code-copied" aria-live="polite"></p>
    <h4>読み込む</h4>
    <div class="code-row"><input class="code-text" id="code-in" placeholder="GS1:… を貼る" aria-label="読み込む文字列" ${w.playing ? 'disabled' : ''}><button class="btn primary" data-act="code-load" ${w.playing ? 'disabled' : ''}>読み込む</button></div>
    <p class="small warn" id="code-msg" aria-live="polite">${esc(msg)}</p>
    <div class="dlg-btns"><button class="btn" data-act="close-dlg">閉じる</button></div>
  </div>`, 'code');
}

function loadCode() {
  const w = app.work;
  if (!w || w.playing) return;
  const raw = $('#code-in')?.value;
  if (w.c.free) {
    const d = decodeBuild(raw);
    const fp = d.error ? null : parseFreeId(d.id);
    if (fp && (fp.L !== w.c.L || fp.K !== w.c.K)) {
      const c2 = makeFree(fp.L, fp.K, metFn());
      const r2 = importBuild(c2, raw);
      if (!r2.error && usesLocked(c2, r2.build)) r2.error = 'まだ出会っていない札がある';
      if (r2.error) { $('#code-msg').textContent = '読めなかった：' + r2.error; blip('error'); return; }
      closeDialogQuiet(); freeGo(fp.L, fp.K, r2.build); blip('put'); return;
    }
  }
  if (w.c.free) { const d = decodeBuild(raw); if (!d.error && !parseFreeId(d.id)) { $('#code-msg').textContent = '読めなかった：自由演奏の設計図ではない（依頼の物）'; blip('error'); return; } }
  const r = importBuild(w.c, raw);
  if (!r.error && w.c.free && usesLocked(w.c, r.build)) r.error = 'まだ出会っていない札がある';
  if (r.error) { $('#code-msg').textContent = '読めなかった：' + r.error; blip('error'); return; }
  closeDialogQuiet();
  changeBuild((b) => r.build.forEach((a, i) => { b[i].gear = a.gear; b[i].bell = a.bell; }));
  blip('put');
}

async function copyCode() {
  const el = $('#code-out');
  if (!el) return;
  let ok = false;
  try { await navigator.clipboard.writeText(el.value); ok = true; } catch { el.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } }
  $('#code-copied').textContent = ok ? '写した（貼り付けられる）' : '写せなかった。文字列を長押しか選んで写す';
}

function closeDialogQuiet() { $('#dialog-root').innerHTML = ''; app.dialog = null; $('#app').inert = false; }

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'code-in') { e.preventDefault(); loadCode(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.slot[data-slot]') && app.screen === 'work' && !app.dialog && !app.work?.playing) { e.preventDefault(); const t = targetFrom(e.target); if (t) tap(t); const k = '.axle[data-axle="' + e.target.dataset.axle + '"] [data-slot="' + e.target.dataset.slot + '"]'; document.querySelector(k)?.focus(); return; }
  if (e.key === 'Escape') {
    if (app.dialog && app.dialog !== 'result') closeDialog();
    else if (app.work?.sel) { app.work.sel = null; render(); }
  }
});

let rz = 0;
window.addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => { if (app.screen === 'work' && !app.work?.playing) drawStaff(); }, 120);
});

$('#app').classList.remove('is-playing');
render();

// 開いている一番大きい章（遊び方の章ごとの説明に使う）
function openChapter() {
  let n = 1;
  for (const ch of CHAPTERS) {
    const first = COMMISSIONS.find((c) => c.chapter === ch.id);
    if (first && isOpen(first.id, app.save.progress)) n = Math.max(n, ch.id);
  }
  return n;
}
