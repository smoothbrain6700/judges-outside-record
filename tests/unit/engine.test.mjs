import test from 'node:test';
import assert from 'node:assert/strict';
import { applyQuery, deriveFacets } from '../../site/js/core/engine.js';
import { defaultState } from '../../site/js/core/urlstate.js';
import { normalizeEntries } from '../../site/js/core/normalize.js';
import { config, readJson, real, expected } from './helpers.mjs';

const mini = normalizeEntries(readJson('fixtures/mini.entries.json'), config).entries;
const all = normalizeEntries(real, config).entries;
const q = (entries, patch, cfg = config) => applyQuery(entries, { ...defaultState(cfg), ...patch }, cfg).map((e) => e.id);

test('every oracle scenario matches the real data, in order', () => {
  for (const s of expected.scenarios) {
    const patch = { ...s.params };
    assert.deepEqual(q(all, patch), s.ids, s.name);
  }
});
test('search tokens are ANDed, case and diacritic insensitive, substring', () => {
  assert.deepEqual(q(mini, { q: 'alpha beta' }), ['M01']);
  assert.deepEqual(q(mini, { q: 'CAFE resume' }), ['M07']);
  assert.deepEqual(q(mini, { q: 'naïve' }), ['M07']);
  assert.deepEqual(q(mini, { q: 'zzzz' }), []);
  assert.equal(q(mini, { q: '   ' }).length, mini.length);
});
test('each searchable field is searched', () => {
  const rows = normalizeEntries([
    { id: 'a', judge: 'Judgeuniq', case_name: 'x' }, { id: 'b', judge: 'j', case_name: 'Caseuniq' }, { id: 'c', judge: 'j', citation: 'Citeuniq' },
    { id: 'd', judge: 'j', context: 'dissent' }, { id: 'e', judge: 'j', what_researched: 'Whatuniq' }, { id: 'f', judge: 'j', how_used: 'Howuniq' },
    { id: 'g', judge: 'j', quote: 'Quoteuniq' }, { id: 'h', judge: 'j', notes: 'Notesuniq' },
  ], config).entries;
  for (const [w, id] of [['judgeuniq', 'a'], ['caseuniq', 'b'], ['citeuniq', 'c'], ['dissent', 'd'], ['whatuniq', 'e'], ['howuniq', 'f'], ['quoteuniq', 'g'], ['notesuniq', 'h']]) assert.deepEqual(q(rows, { q: w }), [id], w);
});
test('does not search president or urls or ids', () => {
  assert.deepEqual(q(mini, { q: 'reagan' }), []);
  assert.deepEqual(q(mini, { q: 'example.test' }), []);
  assert.deepEqual(q(mini, { q: 'm01' }), []);
});
test('filters: OR within, AND across', () => {
  assert.deepEqual(q(mini, { pres: ['ronald-reagan'] }, config).sort(), ['M02', 'M07', 'M08']);
  assert.deepEqual(q(mini, { pres: ['ronald-reagan', 'bill-clinton'] }).sort(), ['M01', 'M02', 'M03', 'M07', 'M08']);
  assert.deepEqual(q(mini, { pres: ['ronald-reagan'], conf: ['verified'], court: ['scotus'] }).sort(), ['M02', 'M08']);
  assert.deepEqual(q(mini, { judge: ['alice-alpha'], yfrom: 2012 }), ['M03']);
});
test('year range, no-year excluded when bound active', () => {
  const rows = normalizeEntries([{ id: 'a', year: 2000, judge: 'A' }, { id: 'b', year: null, judge: 'B' }], config).entries;
  assert.equal(q(rows, {}).length, 2);
  assert.deepEqual(q(rows, { yfrom: 1999 }), ['a']);
  assert.deepEqual(q(rows, { yto: 2005 }), ['a']);
});
test('sort orders with ties', () => {
  assert.deepEqual(q(mini, { sort: 'year-desc' }), ['M05', 'M08', 'M03', 'M04', 'M01', 'M02', 'M06', 'M07']);
  assert.deepEqual(q(mini, { sort: 'year-asc' }), ['M06', 'M07', 'M01', 'M02', 'M03', 'M04', 'M05', 'M08']);
  const asc = q(mini, { sort: 'judge-asc' });
  assert.deepEqual(q(mini, { sort: 'judge-desc' }), asc.slice().reverse());
  assert.equal(asc[0], 'M01'); // alpha, 2010 before 2012
});
test('empty result', () => assert.deepEqual(q(mini, { court: ['scotus'], conf: ['uncertain'] }), []));
test('facets derive counts from data', () => {
  const f = deriveFacets(mini, config);
  const court = f.facets.find((x) => x.id === 'court');
  assert.deepEqual(court.groups.map((g) => g.id), ['scotus', 'appeals', 'district', 'other']);
  assert.equal(f.facets.find((x) => x.id === 'year').min, 2005);
  assert.deepEqual(f.facets.find((x) => x.id === 'president').options.map((o) => o.value), ['ronald-reagan', 'bill-clinton', 'donald-trump', 'joe-biden', 'jimmy-carter']);
  assert.deepEqual(f.facets.find((x) => x.id === 'confidence').options.map((o) => o.value), ['verified', 'partially_verified', 'uncertain', 'needs_review']);
  assert.equal(f.facets.find((x) => x.id === 'judge').options.length, 7);
});
test('real facets: counts and order', () => {
  const f = deriveFacets(all, config);
  const judges = f.facets.find((x) => x.id === 'judge').options;
  assert.deepEqual(judges.map((o) => o.value), expected.judgeOrder);
  assert.equal(judges.length, expected.judgeCount);
  assert.deepEqual(f.facets.find((x) => x.id === 'year').values, expected.distinctYears);
  const pres = f.facets.find((x) => x.id === 'president').options.map((o) => o.value);
  assert.equal(pres[0], 'gerald-ford'); assert.equal(pres[pres.length - 1], 'joe-biden');
  for (const o of judges) assert.equal(o.count, expected.facetCounts.judge[o.value]);
});
test('modifiability: different searchFields changes results without engine change', () => {
  const cfg = { ...config, fields: { ...config.fields, searchFields: ['judge'] } };
  const rows = normalizeEntries(readJson('fixtures/mini.entries.json'), cfg).entries;
  assert.deepEqual(q(rows, { q: 'amicus' }, cfg), []);
  assert.equal(q(mini, { q: 'amicus' }).length, 1);
});
test('modifiability: different presidentOrder changes facet order', () => {
  const cfg = { ...config, facets: { ...config.facets, presidentOrder: ['Joe Biden', 'Ronald Reagan'] } };
  const rows = normalizeEntries(readJson('fixtures/mini.entries.json'), cfg).entries;
  assert.deepEqual(deriveFacets(rows, cfg).facets.find((x) => x.id === 'president').options.map((o) => o.value).slice(0, 2), ['joe-biden', 'ronald-reagan']);
});
