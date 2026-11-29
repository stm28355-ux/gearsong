// 依頼（お題）。★ と opt（AI が見つけた一番）は tools/design.mjs で測って書き込む。
// 札の書き方：歯車 g(p) / 鐘 suzu(高さ, 音) など。高さは 0=ド 1=レ 2=ミ 3=ファ 4=ソ 5=ラ 6=シ 7=高ド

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
    teach: '手元の札を押してから軸を押すとつく。2と3の歯車は6拍ごとに重なって和音になる。',
  },
  {
    id: '1-2', chapter: 1, title: '重なる拍', from: '時計屋の見習い',
    text: '3つの鐘が全部そろう拍を作りたい。どの歯車を選ぶ？',
    L: 24, K: 3, gears: [g(2), g(3), g(4), g(5), g(6)], bells: [suzu(0), suzu(2), suzu(4)], rules: [],
    teach: '3つ重なると ×4。2・3・6 なら6拍ごとに3つそろう。5 はほかと重なりにくい。',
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
    L: 36, K: 4, gears: [g(1), g(2), g(3), g(4), g(5), g(6)], bells: [suzu(0, 3), suzu(2, 2), suzu(4, 1), bell('ookane', 7)], rules: [],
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
    L: 36, K: 4, gears: [g(2), g(3), g(4), g(6), g(9)], bells: [suzu(0, 2), suzu(2, 2), suzu(4, 1), bell('hibiki', 5)], rules: [],
  },
  {
    id: '2-3', chapter: 2, title: 'ひとりがね', from: '灯台守',
    text: 'ひとりがねは、ひとりで鳴ると5倍。ほかと重ならない歯車は？',
    L: 36, K: 3, gears: [g(2), g(3), g(4), g(5), g(6)], bells: [suzu(0, 2), suzu(4, 2), bell('hitori', 2)], rules: [],
  },
  {
    id: '2-4', chapter: 2, title: '育つ和音', from: '果物屋',
    text: 'そだちがねとひびきがね。どちらを速い歯車に？',
    L: 40, K: 4, gears: [g(2), g(3), g(4), g(5), g(6), g(10)], bells: [suzu(0, 2), bell('sodachi', 2), bell('hibiki', 4), bell('ookane', 7)], rules: [],
  },
  {
    id: '2-5', chapter: 2, title: '重ならない工夫', from: '図書館の司書',
    text: 'ひとりがねを2つ。ほかの鐘とも、おたがいとも、重ならないように。',
    L: 40, K: 4, gears: [g(2), g(3), g(4), g(5), g(7), g(8)], bells: [suzu(0, 2), suzu(4, 1), bell('hitori', 2), bell('hitori', 6)], rules: [],
  },
  {
    id: '2-6', chapter: 2, title: '収穫祭', from: '村の楽団',
    text: '3つのくせを全部使う、お祭りの曲。2章のまとめ。',
    L: 48, K: 5, gears: [g(2), g(3), g(4), g(5), g(6), g(8), g(12)], bells: [suzu(0, 2), bell('sodachi', 2), bell('hitori', 4), bell('hibiki', 5), bell('ookane', 7), suzu(3, 1)], rules: [],
  },
];

export function commissionById(id) {
  return COMMISSIONS.find((c) => c.id === id) || null;
}
export const _helpers = { g, fast, slow, alt, suzu, bell };
