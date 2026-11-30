import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeBuild, decodeBuild, importBuild } from '../src/core/code.js';
import { COMMISSIONS } from '../src/data/commissions.js';

test('設計図の文字列：書いて読むと同じ組み方', () => {
  for (const c of COMMISSIONS) {
    const build = Array.from({ length: c.K }, (_, i) => ({ gear: i < c.gears.length ? i : null, bell: i < c.bells.length && i % 2 === 0 ? i : null }));
    const s = encodeBuild(c.id, build);
    const r = importBuild(c, s);
    assert.equal(r.error, undefined, c.id + ' ' + s);
    assert.deepEqual(r.build, build);
  }
});

test('設計図の文字列：壊れた物は読めなかったと返す', () => {
  const c = COMMISSIONS[0];
  for (const bad of ['', 'abc', 'GS1:1-1', 'GS1:1-1|x.y', 'GS1:1-1|0.0.0', 'GS1:<b>|0.0', 'GS1:1-1|99.0', 'GS1:1-1|0.0,0.1', 'GS1:2-1|0.0']) {
    assert.ok(importBuild(c, bad).error, bad);
  }
  assert.equal(decodeBuild('GS1:free.L40.K5|-.-').id, 'free.L40.K5');
});
