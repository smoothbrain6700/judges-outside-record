import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyCourt, buildCourtGroups } from '../../site/js/core/courts.js';
import { config } from './helpers.mjs';

const c = (s) => classifyCourt(s, config.courts);
test('Supreme Court', () => {
  assert.deepEqual([c('U.S. Supreme Court').id, c('U.S. Supreme Court').groupId], ['scotus', 'scotus']);
});
test('circuits', () => {
  assert.equal(c('U.S. Court of Appeals for the 7th Circuit').id, 'ca7');
  assert.equal(c('U.S. Court of Appeals for the 8th Circuit').label, '8th Circuit');
  assert.equal(c('U.S. Court of Appeals for the 3rd Circuit').label, '3rd Circuit');
  assert.equal(c('U.S. Court of Appeals for the D.C. Circuit').label, 'D.C. Circuit');
});
test('districts, parenthetical dropped from label', () => {
  assert.equal(c('U.S. District Court for the Northern District of Texas').id, 'd-northern-texas');
  const s = c('U.S. District Court for the Southern District of New York (affirmed by 2d Cir.)');
  assert.equal(s.id, 'd-southern-new-york');
  assert.equal(s.label, 'Southern District of New York');
});
test('fallback goes to Other courts', () => {
  assert.equal(c('Some Odd Tribunal').groupId, 'other');
  assert.equal(c('U.S. Weird Court').label, 'Weird Court');
  assert.equal(c('').id, 'unknown');
  assert.equal(c(undefined).label, 'Court not recorded');
});
test('group order and in-group order', () => {
  const items = ['Some Odd Tribunal', 'U.S. District Court for the Northern District of Texas', 'U.S. Court of Appeals for the 8th Circuit', 'U.S. Court of Appeals for the 3rd Circuit', 'U.S. Supreme Court'].map((s) => ({ ...c(s), count: 1 }));
  const g = buildCourtGroups(items, config.courts);
  assert.deepEqual(g.map((x) => x.id), ['scotus', 'appeals', 'district', 'other']);
  assert.deepEqual(g[1].options.map((o) => o.id), ['ca3', 'ca8']);
});
