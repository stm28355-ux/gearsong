import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMMISSIONS, CHAPTERS } from '../src/data/commissions.js';
import { STARS } from '../src/data/stars.js';
import { BELL_KINDS, GEAR_KINDS, RULE_KINDS, bellLabel, gearLabel, ruleLabel } from '../src/data/pieces.js';
import { countBuilds, exhaustive } from '../src/core/solve.js';
import { play } from '../src/core/sim.js';
import { isOpen, starsOf, recordScore } from '../src/core/progress.js';

test('依頼のデータがそろっている', () => {
  const ids = new Set();
  for (const c of COMMISSIONS) {
    assert.ok(!ids.has(c.id), `id が重なる：${c.id}`);
    ids.add(c.id);
    assert.ok(CHAPTERS.some((ch) => ch.id === c.chapter), c.id);
    assert.ok(c.L >= 8 && c.L <= 64, `${c.id}：曲の長さ`);
    assert.ok(c.K >= 2 && c.K <= 6, `${c.id}：軸の数`);
    for (const g of c.gears) { assert.ok(GEAR_KINDS[g.kind], `${c.id}：歯車 ${g.kind}`); assert.ok(gearLabel(g).text); }
    for (const b of c.bells) { assert.ok(BELL_KINDS[b.kind], `${c.id}：鐘 ${b.kind}`); assert.ok(bellLabel(b).text); assert.ok(b.pitch >= 0 && b.pitch <= 7); }
    for (const r of c.rules) { assert.ok(RULE_KINDS[r.kind], `${c.id}：決まり ${r.kind}`); assert.ok(ruleLabel(r).text); }
    const st = STARS[c.id];
    assert.ok(st, `${c.id}：★がない（node tools/design.mjs --write）`);
    assert.ok(st.stars[0] < st.stars[1] && st.stars[1] < st.stars[2] && st.stars[2] <= st.opt, `${c.id}：★の順`);
  }
});

test('★の opt は、全部調べた一番と同じ（組み方が少ない依頼）', () => {
  for (const c of COMMISSIONS) {
    if (countBuilds(c) > 5000) continue;
    assert.equal(exhaustive(c).best, STARS[c.id].opt, c.id);
  }
});

test('どの依頼も ★3 に届く組み方がある（opt の組み方を鳴らす）', () => {
  for (const c of COMMISSIONS) {
    if (countBuilds(c) > 5000) continue;
    const ex = exhaustive(c);
    assert.ok(play(c, ex.build).total >= STARS[c.id].stars[2], c.id);
  }
});

test('進み具合：★1 で次が開く', () => {
  const [a, b] = COMMISSIONS;
  assert.equal(isOpen(a.id, {}), true);
  assert.equal(isOpen(b.id, {}), false);
  const r = recordScore({}, a.id, STARS[a.id].stars[0], [{ gear: 0, bell: 0 }]);
  assert.equal(starsOf(a.id, r.progress[a.id].best), 1);
  assert.equal(isOpen(b.id, r.progress), true);
  const r2 = recordScore(r.progress, a.id, 1, [{ gear: 1, bell: 1 }]);
  assert.equal(r2.better, false);
  assert.equal(r2.progress[a.id].best, STARS[a.id].stars[0]);
});

test('★の一番の組み方（ヒントで見せる）を鳴らすと opt になる', () => {
  for (const c of COMMISSIONS) {
    const b = STARS[c.id].build;
    assert.ok(Array.isArray(b) && b.length <= c.K, `${c.id}：一番の組み方がない`);
    const build = b.map(([gear, bell]) => ({ gear, bell }));
    assert.equal(play(c, build).total, STARS[c.id].opt, c.id);
  }
});

test('どの依頼にもヒント、新しい物が初めて出る依頼には教えがある', () => {
  const seen = new Set();
  for (const c of COMMISSIONS) {
    assert.ok(c.hint && c.hint.length > 8, `${c.id}：ヒントがない`);
    const kinds = [...c.bells.map((b) => b.kind), ...c.gears.map((g) => g.kind), ...c.rules.map((r) => r.kind)];
    const fresh = kinds.filter((k) => !seen.has(k) && k !== 'suzu' && k !== 'fixed');
    if (fresh.length) assert.ok(c.teach, `${c.id}：新しい物 ${fresh.join('・')} の教えがない`);
    kinds.forEach((k) => seen.add(k));
  }
});

test('教えに書いた特別な歯車の拍は、決まりと同じ', () => {
  const ringAt = (gear, L) => {
    const c = { id: 't', L, K: 1, gears: [gear], bells: [{ kind: 'suzu', pitch: 0, v: 1 }], rules: [] };
    return play(c, [{ gear: 0, bell: 0 }]).beats.map((b, i) => (b && b.count ? i + 1 : 0)).filter(Boolean);
  };
  assert.deepEqual(ringAt({ kind: 'speedup', p: 6 }, 22), [6, 11, 15, 18, 20, 21, 22]);
  assert.deepEqual(ringAt({ kind: 'slowdown', p: 1 }, 36), [1, 3, 6, 10, 15, 21, 28, 36]);
  assert.deepEqual(ringAt({ kind: 'alt', p: 2, q: 3 }, 15), [2, 5, 7, 10, 12, 15]);
});
