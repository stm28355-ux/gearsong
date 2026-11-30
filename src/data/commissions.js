// 依頼（お題）。★ と opt（AI が見つけた一番）は tools/design.mjs で測って書き込む。
// 札の書き方：歯車 g(p) / 鐘 suzu(高さ, 音) など。高さは 0=ド 1=レ 2=ミ 3=ファ 4=ソ 5=ラ 6=シ 7=高ド

import { NOTES } from './notes.js';

const g = (p) => ({ kind: 'fixed', p });
const fast = (p) => ({ kind: 'speedup', p });
const slow = (p) => ({ kind: 'slowdown', p });
const alt = (p, q) => ({ kind: 'alt', p, q });
const suzu = (pitch, v = 1) => ({ kind: 'suzu', pitch, v });
const bell = (kind, pitch, extra = {}) => ({ kind, pitch, ...extra });

export const CHAPTERS = [
  { id: 1, title: 'はじめての歯車', text: '歯車の数は、何拍に1回鳴るか。ちがう歯車が同じ拍で重なると和音になって、点が跳ねる。' },
  { id: 2, title: '鐘のくせ', text: '育つ鐘、和音が好きな鐘、ひとりが好きな鐘。どの歯車につけるかで働きが変わる。' },
  { id: 3, title: '拍の決まり', text: '強拍・手拍子・終わりの一打。決まった拍に大きな和音を合わせる。' },
  { id: 4, title: 'かわる歯車', text: '鳴るたびに速くなる歯車、遅くなる歯車。重なる拍が曲の途中で動く。' },
  { id: 5, title: 'ぜんまい', text: '鐘を打てる回数には限りがある。少ない打ち方で、大きく響かせる。' },
];

export const COMMISSIONS = [
  // ── 1章 はじめての歯車 ──
  {
    id: '1-1', chapter: 1, title: 'はじめの音', from: 'パン屋のおかみさん',
    text: '朝の開店に鳴らす、短い曲をお願い。2つの軸に、歯車と鐘をつけてみて。',
    L: 12, K: 2, gears: [g(2), g(3)], bells: [suzu(0), suzu(4)], rules: [],
  },
  {
    id: '1-2', chapter: 1, title: '重なる拍', from: '時計屋の見習い',
    text: '3つの鐘が全部そろう拍を作りたい。どの歯車を選ぶ？',
    L: 24, K: 3, gears: [g(2), g(3), g(4), g(5), g(6)], bells: [suzu(0), suzu(2), suzu(4)], rules: [],
  },
  {
    id: '1-3', chapter: 1, title: '大きな音は速い歯車に', from: '学校の先生',
    text: '音の大きいすずを、よく鳴る所に。',
    L: 24, K: 3, gears: [g(2), g(3), g(4), g(6), g(8)], bells: [suzu(0, 3), suzu(2, 1), suzu(4, 1)], rules: [],
  },
  {
    id: '1-4', chapter: 1, title: 'おおがね', from: '教会の鐘守り',
    text: 'おおがねは、待つほど大きく鳴る。遅い歯車でも、和音に入れば大きい。',
    L: 24, K: 3, gears: [g(2), g(3), g(4), g(6), g(12)], bells: [suzu(0, 2), suzu(4, 1), bell('ookane', 7)], rules: [],
  },
  {
    id: '1-5', chapter: 1, title: '四つの和音', from: '花屋の姉妹',
    text: '4つの鐘が全部重なると ×8。でも、重なる拍は少なくなる。',
    L: 40, K: 4, gears: [g(1), g(2), g(4), g(5), g(8), g(10)], bells: [suzu(0, 3), suzu(2, 2), suzu(4, 1), bell('ookane', 7)], rules: [],
  },
  {
    id: '1-6', chapter: 1, title: '町の広場の時計', from: '町長',
    text: '広場の時計に、長めの曲を。1章のまとめ。',
    L: 48, K: 4, gears: [g(2), g(3), g(4), g(5), g(8), g(12)], bells: [suzu(0, 3), suzu(2, 2), suzu(5, 2), bell('ookane', 7), bell('ookane', 4)], rules: [],
  },

  // ── 2章 鐘のくせ ──
  {
    id: '2-1', chapter: 2, title: 'そだちがね', from: '庭師のおじいさん',
    text: 'そだちがねは、鳴るたびに音が大きくなる。たくさん鳴らすと？',
    L: 32, K: 3, gears: [g(1), g(2), g(4), g(8)], bells: [suzu(0, 3), suzu(4, 2), bell('sodachi', 2)], rules: [],
  },
  {
    id: '2-2', chapter: 2, title: 'ひびきがね', from: '合唱団の指揮者',
    text: 'ひびきがねは、いっしょに鳴る鐘が多いほど大きい。',
    L: 36, K: 4, gears: [g(2), g(3), g(4), g(5), g(8)], bells: [suzu(0, 2), suzu(2, 2), suzu(4, 1), bell('hibiki', 5)], rules: [],
  },
  {
    id: '2-3', chapter: 2, title: 'ひとりがね', from: '灯台守',
    text: 'ひとりがねは、ひとりで鳴ると5倍。ひとりで鳴る回数が一番多い歯車は？',
    L: 40, K: 3, gears: [g(2), g(4), g(5), g(7), g(10)], bells: [suzu(0, 2), suzu(4, 1), bell('hitori', 2)], rules: [],
  },
  {
    id: '2-4', chapter: 2, title: '育つ和音', from: '果物屋',
    text: 'そだちがねとひびきがね。どちらを速い歯車に？',
    L: 40, K: 4, gears: [g(2), g(3), g(4), g(5), g(6), g(10)], bells: [suzu(0, 2), bell('sodachi', 2), bell('hibiki', 4), bell('ookane', 7)], rules: [],
  },
  {
    id: '2-5', chapter: 2, title: '重ならない工夫', from: '図書館の司書',
    text: 'ひとりがねが2つ。ひとりで鳴る拍が一番多くなる歯車は？ 全部はよけられない。',
    L: 40, K: 4, gears: [g(2), g(3), g(4), g(5), g(7), g(8)], bells: [suzu(0, 2), suzu(4, 1), bell('hitori', 2), bell('hitori', 6)], rules: [],
  },
  {
    id: '2-6', chapter: 2, title: '収穫祭', from: '村の楽団',
    text: '3つのくせを全部使う、お祭りの曲。2章のまとめ。',
    L: 48, K: 5, gears: [g(2), g(3), g(4), g(5), g(6), g(8), g(12)], bells: [suzu(0, 2), bell('sodachi', 2), bell('hitori', 4, { v: 4 }), bell('hibiki', 5), bell('ookane', 7), suzu(3, 1)], rules: [],
  },

  // ── 3章 拍の決まり ──
  {
    id: '3-1', chapter: 3, title: '強拍', from: '行進曲の太鼓たたき',
    text: '4の倍数の拍は強拍で ×2。そこに和音を合わせたい。',
    L: 32, K: 3, gears: [g(2), g(3), g(4), g(6), g(8)], bells: [suzu(0, 2), suzu(2, 1), suzu(4, 1)],
    rules: [{ kind: 'strong', every: 4, x: 2 }],
  },
  {
    id: '3-2', chapter: 3, title: '手拍子の拍', from: '劇場の支配人',
    text: 'お客さんが10・20・30拍目に手をたたく。その拍は ×3。',
    L: 30, K: 3, gears: [g(2), g(3), g(4), g(5), g(6), g(10)], bells: [suzu(0, 2), suzu(2, 2), suzu(4, 1)],
    rules: [{ kind: 'claps', beats: [10, 20, 30], x: 3 }],
  },
  {
    id: '3-3', chapter: 3, title: 'しめのかね', from: '仕立て屋',
    text: 'しめのかねは、最後の拍に鳴ると ×5。最後の拍に鳴る歯車は？',
    L: 40, K: 3, gears: [g(2), g(3), g(4), g(5), g(7), g(8)], bells: [suzu(0, 2), suzu(4, 1), bell('shime', 7)],
    rules: [],
  },
  {
    id: '3-4', chapter: 3, title: 'かなづち', from: '鍛冶屋',
    text: 'かなづちは、3つ以上の和音で鳴るたびに、その和音の鐘をずっと強くする。',
    L: 40, K: 4, gears: [g(2), g(3), g(4), g(5), g(8), g(10)], bells: [suzu(0, 2), suzu(2, 1), suzu(4, 1), bell('kanazuchi', 1)],
    rules: [],
  },
  {
    id: '3-5', chapter: 3, title: '終わりの一打', from: '楽団の団長',
    text: '最後の拍は ×3、強拍は ×2。曲の終わりに、一番大きな和音を。',
    L: 40, K: 4, gears: [g(2), g(3), g(4), g(5), g(8), g(10)], bells: [suzu(0, 2), suzu(4, 2), bell('ookane', 7), bell('kanazuchi', 1)],
    rules: [{ kind: 'strong', every: 4, x: 2 }, { kind: 'finale', x: 3 }],
  },
  {
    id: '3-6', chapter: 3, title: '港の祭り', from: '港の漁師たち',
    text: '強拍・手拍子・終わりの一打。全部の決まりがある祭りの曲。3章のまとめ。',
    L: 48, K: 5, gears: [g(2), g(3), g(4), g(5), g(6), g(8), g(12)],
    bells: [bell('sodachi', 2), bell('hibiki', 5), bell('hitori', 4), bell('kanazuchi', 1), bell('ookane', 7), suzu(0, 2)],
    rules: [{ kind: 'strong', every: 4, x: 2 }, { kind: 'claps', beats: [18, 30, 42], x: 4 }, { kind: 'finale', x: 3 }],
  },

  // ── 4章 かわる歯車 ──
  {
    id: '4-1', chapter: 4, title: 'はやまる歯車', from: '駅の時計番',
    text: 'はやまる歯車は、鳴るたびに1拍ずつ速くなる。曲の後ろほど、よく鳴る。',
    L: 30, K: 3, gears: [fast(6), g(2), g(3), g(4), g(5)], bells: [suzu(0, 2), suzu(4, 1), bell('sodachi', 2)],
    rules: [],
  },
  {
    id: '4-2', chapter: 4, title: 'おそくなる歯車', from: '眠れない王子',
    text: 'おそくなる歯車は、鳴るたびに間が1拍のびる（1・3・6・10・15…拍目）。手拍子の拍と合わせると？',
    L: 36, K: 3, gears: [slow(1), g(2), g(3), g(4), g(5)], bells: [suzu(0, 4), suzu(4, 1), bell('ookane', 7)],
    rules: [{ kind: 'claps', beats: [10, 21, 36], x: 5 }],
  },
  {
    id: '4-3', chapter: 4, title: 'かわりばんこ', from: '踊りの先生',
    text: '2拍・3拍・2拍・3拍…。この歯車と5の歯車を合わせると、どうなる？',
    L: 40, K: 3, gears: [alt(2, 3), g(2), g(3), g(4), g(5)], bells: [suzu(0, 2), suzu(2, 2), suzu(4, 1)],
    rules: [{ kind: 'claps', beats: [15, 25, 35], x: 3 }],
  },
  {
    id: '4-4', chapter: 4, title: 'ふたごがね', from: 'ふたごの姉妹',
    text: 'ふたごがねは、和音の数を数えるとき2つ分。小さな和音を大きくする。',
    L: 36, K: 3, gears: [g(2), g(3), g(4), g(6), alt(3, 1), fast(5)], bells: [suzu(0, 2), bell('futago', 2), bell('sodachi', 4)],
    rules: [],
  },
  {
    id: '4-5', chapter: 4, title: 'しずかに、かがみ', from: '病院の院長',
    text: '4つより多く同時に鳴らすと0点。かがみがねは、いっしょに鳴った一番大きい音をまねる。',
    L: 40, K: 4, gears: [g(2), g(3), g(4), g(5), g(6), fast(7)], bells: [suzu(0, 3), bell('kagami', 2), bell('futago', 4), bell('ookane', 7), bell('sodachi', 5)],
    rules: [{ kind: 'quiet', max: 4 }],
  },
  {
    id: '4-6', chapter: 4, title: '時計塔の大修理', from: '時計職人の組合',
    text: 'かわる歯車がたくさん入った、時計塔の曲。どれを使うかも考えどころ。4章のまとめ。',
    L: 48, K: 5, gears: [fast(8), slow(2), alt(2, 3), g(3), g(4), g(5), g(6)],
    bells: [bell('sodachi', 2), bell('futago', 4), bell('kagami', 5), bell('ookane', 7), bell('kanazuchi', 1), suzu(0, 2)],
    rules: [{ kind: 'strong', every: 4, x: 2 }, { kind: 'finale', x: 3 }],
  },

  // ── 5章 ぜんまい ──
  {
    id: '5-1', chapter: 5, title: 'ぜんまい', from: '旅の人形師',
    text: '鐘を打てるのは全部で18回。止まっても、それまでの点は残る。',
    L: 36, K: 3, gears: [g(1), g(2), g(3), g(4), g(6), g(9)], bells: [suzu(0, 3), suzu(2, 2), suzu(4, 1)],
    rules: [{ kind: 'spring', s: 18 }],
  },
  {
    id: '5-2', chapter: 5, title: 'しずくがね', from: '雨の日の画家',
    text: 'しずくがねは、何も鳴らない拍の数だけ大きくなる。休みも曲のうち。',
    L: 40, K: 3, gears: [g(2), g(3), g(4), g(5), g(8), g(10)], bells: [suzu(0, 2), suzu(4, 1), bell('shizuku', 3)],
    rules: [{ kind: 'spring', s: 24 }],
  },
  {
    id: '5-3', chapter: 5, title: 'よびがね', from: '羊飼い',
    text: 'よびがねは、ソの鐘といっしょに鳴ると、その拍 ×3。',
    L: 36, K: 4, gears: [g(2), g(3), g(4), g(6), g(9), g(12)], bells: [bell('yobi', 0, { call: 4 }), suzu(4, 1), suzu(2, 2), bell('ookane', 5)],
    rules: [],
  },
  {
    id: '5-4', chapter: 5, title: '少ない打ち方', from: '山の上の修道院',
    text: 'ぜんまいは18回。少ない打ち方で、大きな和音だけを鳴らしたい。軸は全部使わなくてもよい。',
    L: 48, K: 4, gears: [g(2), g(3), g(4), g(6), g(8), g(12), g(16)], bells: [bell('kanazuchi', 1), bell('ookane', 7), suzu(0, 3), bell('shizuku', 4), bell('hibiki', 2)],
    rules: [{ kind: 'spring', s: 18 }, { kind: 'finale', x: 5 }],
  },
  {
    id: '5-5', chapter: 5, title: '呼び合う鐘', from: '灯台と港',
    text: 'よびがねが2つ。ラとソを呼ぶ。',
    L: 40, K: 4, gears: [g(2), g(3), g(4), g(5), alt(2, 3), fast(6)], bells: [bell('yobi', 0, { call: 4 }), bell('yobi', 2, { call: 5 }), suzu(4, 2), suzu(5, 2), bell('sodachi', 1)],
    rules: [{ kind: 'spring', s: 30 }],
  },
  {
    id: '5-6', chapter: 5, title: '星祭りのオルゴール', from: '町じゅうのみんな',
    text: '今までの鐘と歯車がたくさん入った、一番長い曲。',
    L: 64, K: 6, gears: [g(2), g(3), g(4), g(6), g(8), fast(8), alt(2, 3), slow(1)],
    bells: [bell('sodachi', 2), bell('hibiki', 5), bell('kanazuchi', 1), bell('shime', 7), bell('yobi', 0, { call: 4 }), suzu(4, 2), bell('futago', 3), bell('kagami', 6)],
    rules: [{ kind: 'strong', every: 4, x: 2 }, { kind: 'finale', x: 5 }, { kind: 'spring', s: 70 }],
  },
];

// 教え（teach）とヒント（hint）は notes.js から
for (const c of COMMISSIONS) Object.assign(c, NOTES[c.id] || {});

export function commissionById(id) {
  return COMMISSIONS.find((c) => c.id === id) || null;
}
export const _helpers = { g, fast, slow, alt, suzu, bell };
