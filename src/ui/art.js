// 絵（SVG の文字列）。歯車は歯の数＝歯車の数。鐘は物なので顔はない。高さは色。
import { PITCH_COLORS } from '../data/pieces.js';

const f = (x) => Math.round(x * 100) / 100;

// 歯車の形（中心 0,0）。p=1 は出っ張り1つの丸。
// 種類は色と歯の形で分ける（文字を読まなくても見分けられるように）：
//   ふつう＝真ちゅう・四角い歯、はやまる＝赤い銅・とがった歯、おそくなる＝青い鋼・まるい歯、かわりばんこ＝緑・長い歯と短い歯が交互
export function gearPath(p, r = 40, kind = 'fixed') {
  const rIn = r * 0.84;
  const rOut = r;
  const n = Math.max(1, p);
  const pts = [];
  const step = (2 * Math.PI) / n;
  const w = Math.min(step * 0.22, 0.32);
  for (let k = 0; k < n; k++) {
    const c = k * step;
    const a0 = c - w * 1.35;
    const a3 = c + w * 1.35;
    if (kind === 'speedup') {
      pts.push([a0, rIn], [c, rOut * 1.05], [a3, rIn]);
    } else if (kind === 'slowdown') {
      for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([a0 + (a3 - a0) * t, rIn + (rOut - rIn) * 1.05 * Math.sin(Math.PI * t)]); }
    } else {
      const top = kind === 'alt' && k % 2 === 1 ? rIn + (rOut - rIn) * 0.4 : rOut;
      pts.push([a0, rIn], [c - w * 0.75, top], [c + w * 0.75, top], [a3, rIn]);
    }
    // 歯と歯の間は内側の円をなぞる
    const next = (k + 1) * step - w * 1.35;
    const m = Math.max(1, Math.ceil((next - a3) / 0.25));
    for (let i = 1; i < m; i++) pts.push([a3 + ((next - a3) * i) / m, rIn]);
  }
  // 角度は上から時計回り
  return 'M' + pts.map(([a, rr]) => `${f(Math.sin(a) * rr)},${f(-Math.cos(a) * rr)}`).join('L') + 'Z';
}

// 種類の印（数の下に小さく）。色と形が主で、印は添えるだけ
export const GEAR_MARK = { fixed: '', speedup: '▲', slowdown: '▼', alt: '⇄' };

export function gearSVG(p, { size = 64, kind = 'fixed', dim = false, q = null } = {}) {
  const r = 40;
  const mark = GEAR_MARK[kind] || '';
  return `<svg class="gear-ico gk-${kind}${dim ? ' dim' : ''}" viewBox="-46 -46 92 92" width="${size}" height="${size}" aria-hidden="true">
    <path d="${gearPath(p, r, kind)}" class="gear-body"/>
    <circle r="${r * 0.6}" class="gear-face"/>
    <circle cx="0" cy="${-r * 0.92}" r="5" class="gear-pin"/>
    ${kind === 'alt' && q ? `<text y="9" class="gear-num gear-num-alt">${p}/${q}</text>` : `<text y="12" class="gear-num">${p}</text>`}
    ${mark ? `<text y="34" class="gear-mark">${mark}</text>` : ''}
  </svg>`;
}

// 鐘の形（中心 0,0・幅およそ 40）
const BELL_SHAPES = {
  // まるいすず
  suzu: `<circle r="15" cy="2" class="b-fill"/><path d="M-11 6 Q0 12 11 6" class="b-line"/><circle r="3" cy="9" class="b-dark"/><rect x="-3" y="-17" width="6" height="5" rx="2" class="b-dark"/>`,
  // 背の高いおおがね
  ookane: `<path d="M-6 -20 h12 v4 Q14 -12 15 6 L19 14 H-19 L-15 6 Q-14 -12 -6 -16 Z" class="b-fill"/><path d="M-16 9 H16" class="b-line"/><rect x="-3" y="-24" width="6" height="5" rx="2" class="b-dark"/><circle r="3" cy="17" class="b-dark"/>`,
  // 芽のついた鐘
  sodachi: `<path d="M-12 12 Q-13 -8 0 -9 Q13 -8 12 12 Z" class="b-fill"/><path d="M-15 12 H15" class="b-line"/><path d="M0 -9 V-16 M0 -14 Q-8 -20 -10 -14 Q-4 -12 0 -14 M0 -16 Q7 -23 10 -17 Q5 -14 0 -16" class="b-leaf"/><circle r="3" cy="15" class="b-dark"/>`,
  // 波の出る鐘
  hibiki: `<path d="M-10 10 Q-11 -8 0 -9 Q11 -8 10 10 Z" class="b-fill"/><path d="M-13 10 H13" class="b-line"/><path d="M-16 -6 Q-21 2 -16 10 M16 -6 Q21 2 16 10 M-20 -9 Q-27 2 -20 13 M20 -9 Q27 2 20 13" class="b-wave"/><circle r="3" cy="13" class="b-dark"/>`,
  // 持ち手のある細い鐘
  hitori: `<rect x="-3" y="-22" width="6" height="12" rx="2" class="b-dark"/><path d="M-9 12 Q-9 -10 0 -10 Q9 -10 9 12 Z" class="b-fill"/><path d="M-12 12 H12" class="b-line"/><circle r="3" cy="15" class="b-dark"/>`,
  // かなづち
  kanazuchi: `<rect x="-16" y="-14" width="32" height="12" rx="3" class="b-fill"/><rect x="-3" y="-2" width="6" height="20" rx="2" class="b-dark"/><path d="M-16 -8 H16" class="b-line"/>`,
  // リボンの鐘
  shime: `<path d="M-12 12 Q-13 -8 0 -9 Q13 -8 12 12 Z" class="b-fill"/><path d="M-15 12 H15" class="b-line"/><path d="M0 -10 L-10 -18 L-10 -6 Z M0 -10 L10 -18 L10 -6 Z" class="b-ribbon"/><circle r="3" cy="15" class="b-dark"/>`,
  // 2つの鐘
  futago: `<path d="M-19 12 Q-19 -4 -9 -5 Q1 -4 1 12 Z" class="b-fill"/><path d="M-1 12 Q-1 -4 9 -5 Q19 -4 19 12 Z" class="b-fill"/><path d="M-21 12 H21" class="b-line"/><path d="M-9 -5 V-12 H9 V-5" class="b-line"/><circle r="2.5" cx="-9" cy="15" class="b-dark"/><circle r="2.5" cx="9" cy="15" class="b-dark"/>`,
  // 光る鏡の鐘
  kagami: `<path d="M-12 12 Q-13 -8 0 -9 Q13 -8 12 12 Z" class="b-fill"/><path d="M-15 12 H15" class="b-line"/><path d="M-4 -3 L0 -7 L4 -3 L0 1 Z M-6 4 L-3 1" class="b-shine"/><circle r="3" cy="15" class="b-dark"/>`,
  // しずくの形
  shizuku: `<path d="M0 -20 Q14 0 12 8 Q8 16 0 16 Q-8 16 -12 8 Q-14 0 0 -20 Z" class="b-fill"/><path d="M-5 4 Q-6 10 -1 12" class="b-shine"/>`,
  // ラッパのよびがね
  yobi: `<path d="M-16 -6 L4 -2 L16 -14 V14 L4 2 L-16 6 Z" class="b-fill"/><path d="M4 -2 V2" class="b-line"/><rect x="-20" y="-7" width="5" height="14" rx="2" class="b-dark"/>`,
};

export function bellSVG(kind, pitch, { size = 44, cls = '' } = {}) {
  const col = PITCH_COLORS[pitch] ?? '#ccc';
  return `<svg class="bell-ico ${cls}" viewBox="-24 -26 48 46" width="${size}" height="${size}" style="--pc:${col}" aria-hidden="true">${BELL_SHAPES[kind] || BELL_SHAPES.suzu}</svg>`;
}

// タイトルの飾り：重なった2つの歯車
export function titleGears() {
  const teeth = Array.from({ length: 9 }, (_, i) => `<rect x="${-46 + i * 10}" y="64" width="6" height="${16 - i}" rx="1.5" class="tb-comb"/>`).join('');
  return `<svg class="title-gears" viewBox="-130 -78 260 200" aria-hidden="true">
    <path d="M-118 46 L-96 -6 H96 L118 46 Z" class="tb-lid"/><path d="M-104 40 L-88 4 H88 L104 40 Z" class="tb-lid-in"/>
    <rect x="-120" y="52" width="240" height="64" rx="8" class="tb-box"/><rect x="-108" y="58" width="216" height="30" rx="4" class="tb-in"/>
    <rect x="-56" y="60" width="112" height="6" rx="2" class="tb-comb"/>${teeth}
    <path d="M-120 96 H120" class="tb-line"/><circle cx="0" cy="104" r="5" class="tb-key"/>
    <g class="tb-notes"><text x="-92" y="-40" class="tb-note n1">♪</text><text x="92" y="-50" class="tb-note n2">♫</text><text x="-116" y="-14" class="tb-note n3">♩</text></g>
    <g transform="translate(-34 -10)"><g class="spin s1"><path d="${gearPath(8, 54)}" class="gear-body"/><circle r="32" class="gear-face"/><circle cy="-50" r="6" class="gear-pin"/></g></g>
    <g transform="translate(52 -28)"><g class="spin s2"><path d="${gearPath(6, 38)}" class="gear-body"/><circle r="22" class="gear-face"/><circle cy="-35" r="5" class="gear-pin" style="fill:#4a73d6"/></g></g>
  </svg>`;
}
