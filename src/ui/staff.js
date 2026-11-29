// 楽譜：どの拍に、どの高さの鐘が鳴るか。置く場所ではなく、結果の見え方（マスの遊びではない）。
import { PITCH_COLORS, chordMult } from '../data/pieces.js';

export const STAFF = { colW: 26, lvl: 6.5, top: 16, bottom: 18 };

export function staffLayout(L, width) {
  let colW = width < 500 ? Math.max(20, Math.floor((width - 8) / 12)) : STAFF.colW;
  // 短い曲は1行に広げる（列は 40px まで）
  if (Math.floor((width - 8) / L) >= colW) colW = Math.min(40, Math.floor((width - 8) / L));
  const perRow = Math.max(8, Math.min(L, Math.floor((width - 8) / colW)));
  // 行を均等にする（最後の行だけ短くならないように、4の倍数でそろえる）
  const rows = Math.ceil(L / perRow);
  let per = Math.ceil(L / rows);
  if (per % 4 && per > 4) per = Math.min(perRow, Math.ceil(per / 4) * 4);
  const rowH = STAFF.top + STAFF.lvl * 8 + STAFF.bottom;
  return { colW, per, rows: Math.ceil(L / per), rowH, width: per * colW + 8, height: Math.ceil(L / per) * rowH };
}

export function beatXY(lay, t) {
  const i = t - 1;
  const row = Math.floor(i / lay.per);
  const col = i % lay.per;
  return { x: 4 + col * lay.colW, y: row * lay.rowH, row, col };
}

function ruleMarks(c) {
  const marks = new Map();
  const add = (t, m) => { if (t >= 1 && t <= c.L) marks.set(t, [...(marks.get(t) || []), m]); };
  for (const r of c.rules || []) {
    if (r.kind === 'strong') for (let t = r.every; t <= c.L; t += r.every) add(t, 'strong');
    if (r.kind === 'claps') for (const t of r.beats) add(t, 'claps');
    if (r.kind === 'finale') add(c.L, 'finale');
  }
  return marks;
}

export function staffSVG(c, build, res, width) {
  const lay = staffLayout(c.L, width);
  const marks = ruleMarks(c);
  const bells = build.map((a) => (a && a.bell != null ? c.bells[a.bell] : null));
  let s = `<svg class="staff" viewBox="0 0 ${lay.width} ${lay.height}" width="${lay.width}" height="${lay.height}" role="img" aria-label="楽譜">`;
  // 行ごとの五線のかわりに、高さの薄い線
  for (let r = 0; r < lay.rows; r++) {
    const y0 = r * lay.rowH + STAFF.top;
    const n = Math.min(lay.per, c.L - r * lay.per);
    s += `<rect x="2" y="${y0 - 3}" width="${n * lay.colW + 4}" height="${STAFF.lvl * 8 + 6}" rx="4" class="st-bg"/>`;
    for (const k of [1, 3, 5, 7]) s += `<line x1="4" x2="${4 + n * lay.colW}" y1="${y0 + k * STAFF.lvl}" y2="${y0 + k * STAFF.lvl}" class="st-line"/>`;
  }
  for (let t = 1; t <= c.L; t++) {
    const { x, y } = beatXY(lay, t);
    const m = marks.get(t) || [];
    const b = res.beats[t - 1];
    const y0 = y + STAFF.top;
    if (m.length) s += `<rect x="${x + 1}" y="${y0 - 3}" width="${lay.colW - 2}" height="${STAFF.lvl * 8 + 6}" class="st-mark ${m.join(' ')}"/>`;
    if (t % 4 === 0 || t === 1 || m.length) s += `<text x="${x + lay.colW / 2}" y="${y + 11}" class="st-num${m.length ? ' marked' : ''}">${t}</text>`;
    if (res.stoppedAt != null && t >= res.stoppedAt) {
      if (t === res.stoppedAt) s += `<text x="${x + lay.colW / 2}" y="${y0 + STAFF.lvl * 4 + 4}" class="st-stop">止</text>`;
      continue;
    }
    if (!b || !b.count) continue;
    const seen = {};
    for (const i of b.ring) {
      const bl = bells[i];
      if (!bl) continue;
      const k = seen[bl.pitch] = (seen[bl.pitch] || 0) + 1;
      const cx = x + lay.colW / 2 + (k - 1) * 4 - (k > 1 ? 2 : 0);
      const cy = y0 + (7 - bl.pitch) * STAFF.lvl + STAFF.lvl / 2;
      s += `<circle cx="${cx}" cy="${cy}" r="3.6" fill="${PITCH_COLORS[bl.pitch]}" class="st-note"/>`;
    }
    if (b.count >= 2) {
      const cls = b.zero ? 'zero' : b.count >= 4 ? 'big' : b.count === 3 ? 'mid' : '';
      s += `<text x="${x + lay.colW / 2}" y="${y0 + STAFF.lvl * 8 + 13}" class="st-chord ${cls}">${b.zero ? '0' : '×' + chordMult(b.count)}</text>`;
    }
  }
  s += `<rect id="staff-cursor" x="0" y="0" width="${lay.colW}" height="${STAFF.lvl * 8 + 8}" rx="3" class="st-cursor" style="opacity:0"/>`;
  s += '</svg>';
  return { svg: s, lay };
}
