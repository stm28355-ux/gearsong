// 鐘と歯車と決まりの種類（名前・説明・はじめの数）。数字はボットで決めて docs/measure/ に残す。
// マスと隣は使わない：効果の条件は「いっしょに鳴った」「何回鳴った」「何拍目」だけ。

export const PITCHES = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', '高ド'];
export const PITCH_SHORT = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド↑'];
// ド赤・レ橙・ミ黄・ファ緑・ソ水・ラ青・シ紫・高ド桃
export const PITCH_COLORS = ['#e0524a', '#ee8c35', '#e8c33a', '#5fae4e', '#3fb3c4', '#4a73d6', '#9361c9', '#e46aa0'];
// C5 からの半音
export const PITCH_SEMI = [0, 2, 4, 5, 7, 9, 11, 12];

// 和音の倍率（同じ拍に鳴った鐘の数 → 倍率）
export function chordMult(count) {
  if (count <= 0) return 0;
  return 2 ** (Math.min(count, 8) - 1);
}
export const CHORD_NAMES = ['', '1つ', '二つの和音', '三つの和音', '四つの和音', '五つの和音', '六つの和音', '七つの和音', '八つの和音'];

export const BELL_KINDS = {
  suzu: {
    name: 'すず', chapter: 1, v: 1,
    text: (b) => `音 ${b.v}`,
  },
  ookane: {
    name: 'おおがね', chapter: 1,
    text: () => '前に鳴ってから空いた拍の数が音（歯車8なら音8）',
  },
  sodachi: {
    name: 'そだちがね', chapter: 2, v: 1, step: 1,
    text: (b) => `はじめ音${b.v}。鳴るたびに音 +${b.step}`,
  },
  hibiki: {
    name: 'ひびきがね', chapter: 2, v: 1, per: 2,
    text: (b) => `音${b.v}。いっしょに鳴った鐘1つにつき音 +${b.per}`,
  },
  hitori: {
    name: 'ひとりがね', chapter: 2, v: 2, x: 5,
    text: (b) => `音${b.v}。ひとりで鳴ると音 ×${b.x}`,
  },
  kanazuchi: {
    name: 'かなづち', chapter: 3, v: 1, min: 3,
    text: (b) => `音${b.v}。${b.min}つ以上の和音で鳴ると、その和音の鐘の音が全部ずっと +1`,
  },
  shime: {
    name: 'しめのかね', chapter: 3, v: 2, x: 5,
    text: (b) => `音${b.v}。最後の拍に鳴ると、その拍 ×${b.x}`,
  },
  futago: {
    name: 'ふたごがね', chapter: 4, v: 1,
    text: (b) => `音${b.v}。和音の数を数えるとき2つ分`,
  },
  kagami: {
    name: 'かがみがね', chapter: 4,
    text: () => 'いっしょに鳴った鐘で一番大きい音と同じ音（かなづちの + は足す）',
  },
  shizuku: {
    name: 'しずくがね', chapter: 5,
    text: () => '何も鳴らない拍1つごとに音 +1。鳴ると0に戻る',
  },
  yobi: {
    name: 'よびがね', chapter: 5, v: 1, x: 3,
    text: (b) => `音${b.v}。${PITCHES[b.call]}の鐘といっしょに鳴ると、その拍 ×${b.x}`,
  },
};

// short は手元と軸の下に出す短い文（鳴る間を矢印で並べる）。長い説明は text（図鑑・札の名前）
const seq = (xs) => xs.join('→') + '…';
export const GEAR_KINDS = {
  fixed: { name: '歯車', text: (g) => `${g.p}拍に1回鳴る`, short: (g) => `${g.p}拍ごと` },
  speedup: { name: 'はやまる歯車', text: (g) => `はじめ${g.p}拍。鳴るたびに1拍短くなる（1まで）`, short: (g) => seq([g.p, Math.max(1, g.p - 1), Math.max(1, g.p - 2)]) },
  slowdown: { name: 'おそくなる歯車', text: (g) => `はじめ${g.p}拍。鳴るたびに1拍長くなる`, short: (g) => seq([g.p, g.p + 1, g.p + 2]) },
  alt: { name: 'かわりばんこ歯車', text: (g) => `${g.p}拍、${g.q}拍、${g.p}拍…の間で鳴る`, short: (g) => seq([g.p, g.q, g.p]) },
};

export const RULE_KINDS = {
  strong: { name: '強拍', text: (r) => `${r.every}の倍数の拍は ×${r.x}` },
  claps: { name: '手拍子', text: (r) => `${r.beats.join('・')}拍目は ×${r.x}` },
  finale: { name: '終わりの一打', text: (r) => `最後の拍は ×${r.x}` },
  quiet: { name: 'しずかに', text: (r) => `${r.max}つより多く同時に鳴ると、その拍は0点` },
  spring: { name: 'ぜんまい', text: (r) => `鐘を打てるのは全部で${r.s}回。足りない拍で曲が止まる` },
};

// 札に名前と説明をつける（画面・図鑑・ボットの記録で使う）
export function bellLabel(b) {
  const k = BELL_KINDS[b.kind];
  return { name: k.name, text: k.text(withDefaults(b)), pitch: PITCHES[b.pitch] };
}
export function gearLabel(g) {
  const k = GEAR_KINDS[g.kind || 'fixed'];
  return { name: k.name, text: k.text(g), short: k.short(g) };
}
export function ruleLabel(r) {
  const k = RULE_KINDS[r.kind];
  return { name: k.name, text: k.text(r) };
}

// 札の数字の省略を埋める
export function withDefaults(b) {
  const k = BELL_KINDS[b.kind];
  if (!k) throw new Error(`知らない鐘：${b.kind}`);
  const out = { ...b };
  for (const key of ['v', 'step', 'per', 'x', 'min']) {
    if (out[key] === undefined && k[key] !== undefined) out[key] = k[key];
  }
  if (out.pitch === undefined) out.pitch = 0;
  return out;
}
