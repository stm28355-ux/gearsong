import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play, scoreOf, validateBuild } from '../src/core/sim.js';
import { chordMult } from '../src/data/pieces.js';

const g = (p) => ({ kind: 'fixed', p });
const suzu = (pitch, v = 1) => ({ kind: 'suzu', pitch, v });
const mk = (L, gears, bells, rules = [], K = 6) => ({ L, K, gears, bells, rules });
const pairs = (n) => Array.from({ length: n }, (_, i) => ({ gear: i, bell: i }));

test('和音の倍率は 1・2・4・8', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(chordMult), [1, 2, 4, 8, 16]);
});

test('2と3の歯車：6拍ごとに和音', () => {
  const c = mk(12, [g(2), g(3)], [suzu(0), suzu(4)]);
  const r = play(c, pairs(2));
  // 2,4,8,10 は1つ（1点）、3,9 は1つ（1点）、6,12 は2つ（(1+1)×2=4）
  assert.equal(r.total, 4 + 2 + 8);
  assert.deepEqual(r.beats[5].ring, [0, 1]);
  assert.equal(r.beats[5].chord, 2);
  assert.deepEqual(r.axles[0].rings, [2, 4, 6, 8, 10, 12]);
});

test('軸の並びは点に効かない（マスと隣を使わない約束）', () => {
  const c = mk(36, [g(2), g(3), g(4), g(6)], [suzu(0, 3), { kind: 'hibiki', pitch: 2 }, { kind: 'hitori', pitch: 4 }, { kind: 'ookane', pitch: 7 }]);
  const a = [{ gear: 0, bell: 1 }, { gear: 1, bell: 2 }, { gear: 2, bell: 0 }, { gear: 3, bell: 3 }];
  const b = [a[3], a[1], a[0], a[2]];
  assert.equal(scoreOf(c, a), scoreOf(c, b));
  assert.equal(scoreOf(c, [null, a[0], null, a[1], a[2], a[3]]), scoreOf(c, a));
});

test('おおがねは空いた拍の数が音', () => {
  const c = mk(12, [g(4)], [{ kind: 'ookane', pitch: 7 }]);
  const r = play(c, pairs(1));
  assert.deepEqual(r.beats.filter((b) => b.count).map((b) => b.tones[0]), [4, 4, 4]);
});

test('そだちがねは鳴るたびに +1', () => {
  const c = mk(4, [g(1)], [{ kind: 'sodachi', pitch: 2 }]);
  assert.equal(scoreOf(c, pairs(1)), 1 + 2 + 3 + 4);
});

test('ひびきがねは、いっしょに鳴った数で大きくなる', () => {
  const c = mk(2, [g(2), g(2), g(2)], [{ kind: 'hibiki', pitch: 5 }, suzu(0), suzu(2)]);
  const r = play(c, pairs(3));
  // 2拍目：ひびき 1+2×2=5、すず1、すず1 → 7 × 4
  assert.equal(r.total, 7 * 4);
});

test('ひとりがねは、ひとりのときだけ ×5', () => {
  const c = mk(6, [g(2), g(3)], [{ kind: 'hitori', pitch: 4 }, suzu(0)]);
  const r = play(c, pairs(2));
  // 2,4：10点ずつ。3：1点。6：(2+1)×2=6
  assert.equal(r.total, 10 + 10 + 1 + 6);
});

test('かなづち：3つ以上の和音で、その和音の鐘がずっと +1', () => {
  const c = mk(4, [g(2), g(2), g(2)], [{ kind: 'kanazuchi', pitch: 1 }, suzu(0), suzu(2)]);
  const r = play(c, pairs(3));
  assert.equal(r.beats[1].score, 3 * 4);
  assert.equal(r.beats[3].score, 6 * 4);
});

test('ふたごがねは2つ分に数える', () => {
  const c = mk(2, [g(2), g(2)], [{ kind: 'futago', pitch: 1 }, suzu(0)]);
  const r = play(c, pairs(2));
  assert.equal(r.beats[1].count, 3);
  assert.equal(r.total, 2 * 4);
});

test('かがみがねは一番大きい音をまねる', () => {
  const c = mk(2, [g(2), g(2), g(2)], [{ kind: 'kagami', pitch: 1 }, suzu(0, 5), suzu(2, 2)]);
  assert.equal(scoreOf(c, pairs(3)), (5 + 5 + 2) * 4);
});

test('しずくがねは休みの拍を数える', () => {
  const c = mk(8, [g(4)], [{ kind: 'shizuku', pitch: 3 }]);
  // 1,2,3 休み → 4拍目に音3。5,6,7 休み → 8拍目に音3
  assert.equal(scoreOf(c, pairs(1)), 6);
});

test('よびがね：決まった高さといっしょなら ×3', () => {
  const c = mk(2, [g(2), g(2)], [{ kind: 'yobi', pitch: 0, call: 4 }, suzu(4)]);
  assert.equal(scoreOf(c, pairs(2)), (1 + 1) * 2 * 3);
  const d = mk(2, [g(2), g(2)], [{ kind: 'yobi', pitch: 0, call: 5 }, suzu(4)]);
  assert.equal(scoreOf(d, pairs(2)), (1 + 1) * 2);
});

test('しめのかねと終わりの一打は最後の拍だけ', () => {
  const c = mk(6, [g(3)], [{ kind: 'shime', pitch: 0 }], [{ kind: 'finale', x: 5 }]);
  assert.equal(scoreOf(c, pairs(1)), 2 + 2 * 5 * 5);
});

test('強拍と手拍子', () => {
  const c = mk(8, [g(2)], [suzu(0)], [{ kind: 'strong', every: 4, x: 2 }, { kind: 'claps', beats: [6], x: 3 }]);
  // 2:1, 4:2, 6:3, 8:2
  assert.equal(scoreOf(c, pairs(1)), 1 + 2 + 3 + 2);
});

test('しずかに：多すぎる拍は0点', () => {
  const c = mk(2, [g(1), g(1), g(1)], [suzu(0), suzu(2), suzu(4)], [{ kind: 'quiet', max: 2 }]);
  assert.equal(scoreOf(c, pairs(3)), 0);
});

test('ぜんまい：足りない拍で止まる', () => {
  const c = mk(10, [g(1), g(2)], [suzu(0), suzu(2)], [{ kind: 'spring', s: 4 }]);
  const r = play(c, pairs(2));
  // 1拍目1回、2拍目2回、3拍目1回 → 残り0。4拍目に2回要るので止まる
  assert.equal(r.stoppedAt, 4);
  assert.equal(r.total, 1 + 4 + 1);
});

test('はやまる・おそくなる・かわりばんこの歯車', () => {
  const c = mk(20, [{ kind: 'speedup', p: 4 }, { kind: 'slowdown', p: 2 }, { kind: 'alt', p: 2, q: 3 }], [suzu(0), suzu(2), suzu(4)]);
  const r = play(c, pairs(3));
  assert.deepEqual(r.axles[0].rings, [4, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  assert.deepEqual(r.axles[1].rings, [2, 5, 9, 14, 20]);
  assert.deepEqual(r.axles[2].rings, [2, 5, 7, 10, 12, 15, 17, 20]);
});

test('組み方のまちがいを見つける', () => {
  const c = mk(4, [g(2), g(3)], [suzu(0)], [], 2);
  assert.equal(validateBuild(c, [{ gear: 0, bell: 0 }, { gear: 1, bell: 0 }]).length, 1);
  assert.equal(validateBuild(c, [{ gear: 0, bell: 0 }, { gear: 0, bell: null }]).length, 1);
  assert.equal(validateBuild(c, [{ gear: 0, bell: 0 }, null, null]).length, 1);
  assert.equal(validateBuild(c, [{ gear: 1, bell: 0 }]).length, 0);
});
