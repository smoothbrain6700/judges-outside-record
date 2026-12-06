import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, parseState, serializeState } from '../../site/js/core/urlstate.js';
import { deriveFacets } from '../../site/js/core/engine.js';
import { normalizeEntries } from '../../site/js/core/normalize.js';
import { config, real } from './helpers.mjs';

const entries = normalizeEntries(real, config).entries;
const facets = deriveFacets(entries, config);
const defaults = defaultState(config);
const parse = (s) => parseState(s, facets, config);
const ser = (s) => serializeState(s, defaults);

test('default state serializes to empty string and parses back', () => {
  assert.equal(ser(defaults), '');
  assert.deepEqual(parse(''), defaults);
});
test('example views', () => {
  assert.equal(parse('?q=wikipedia').q, 'wikipedia');
  const s = parse('?judge=anthony-kennedy,stephen-breyer&yfrom=2008&yto=2012&sort=year-asc');
  assert.deepEqual([s.judge, s.yfrom, s.yto, s.sort], [['anthony-kennedy', 'stephen-breyer'], 2008, 2012, 'year-asc']);
});
test('invalid values dropped; canonical form is empty', () => {
  const s = parse('?court=zzz&sort=nonsense&yfrom=abc');
  assert.deepEqual(s, defaults);
  assert.equal(ser(s), '');
});
test('years clamp and swap', () => {
  assert.equal(parse('?yfrom=1990').yfrom, facets.facets.find((f) => f.id === 'year').min);
  const s = parse('?yfrom=2013&yto=2007');
  assert.deepEqual([s.yfrom, s.yto], [2007, 2013]);
});
test('parameter order is fixed', () => {
  const s = { ...defaults, sort: 'year-asc', conf: ['verified'], yfrom: 2008, pres: ['ronald-reagan'], court: ['scotus'], q: 'x' };
  assert.equal(ser(s), 'q=x&court=scotus&pres=ronald-reagan&yfrom=2008&conf=verified&sort=year-asc');
});
test('round trip property over generated states', () => {
  const courts = facets.facets.find((f) => f.id === 'court').options.map((o) => o.value);
  const judges = facets.facets.find((f) => f.id === 'judge').options.map((o) => o.value);
  const pres = facets.facets.find((f) => f.id === 'president').options.map((o) => o.value);
  const years = facets.facets.find((f) => f.id === 'year').values;
  const confs = facets.facets.find((f) => f.id === 'confidence').options.map((o) => o.value);
  const sorts = config.facets.sortOptions.map((o) => o.id);
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const pick = (arr) => arr.filter(() => rnd(3) === 0);
  for (let i = 0; i < 200; i++) {
    let a = years[rnd(years.length)], b = years[rnd(years.length)];
    if (a > b) [a, b] = [b, a];
    const s = { q: ['', 'kennedy', 'a b', 'x&y=z,+%'][rnd(4)], court: pick(courts), judge: pick(judges), pres: pick(pres), conf: pick(confs), yfrom: rnd(2) ? a : null, yto: rnd(2) ? b : null, sort: sorts[rnd(4)] };
    const text = ser(s);
    assert.deepEqual(parse(text), s, text);
    assert.equal(ser(parse(text)), text);
  }
});
