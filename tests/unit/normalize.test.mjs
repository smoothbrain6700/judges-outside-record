import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEntries, normalizeSources, sortSources } from '../../site/js/core/normalize.js';
import { config, readJson, real, expected } from './helpers.mjs';

const edge = readJson('fixtures/edge-cases.entries.json');
const run = (rows) => normalizeEntries(rows, config);
const byId = (res, id) => res.entries.find((e) => e.id === id);
const codes = (res, id) => res.warnings.filter((w) => w.id === id).map((w) => w.code);

test('never throws on odd roots', () => {
  for (const v of [undefined, null, [], [null], [{}], 'x', 5]) assert.doesNotThrow(() => run(v));
  assert.doesNotThrow(() => run(Array.from({ length: 10000 }, (_, i) => ({ id: `r${i}` }))));
  assert.equal(run(Array.from({ length: 10000 }, (_, i) => ({ id: `r${i}` }))).entries.length, 10000);
});
test('returns one entry per object row; non-objects skipped with warning', () => {
  const res = run(edge);
  const objects = edge.filter((r) => r && typeof r === 'object' && !Array.isArray(r)).length;
  assert.equal(res.entries.length, objects);
  assert.ok(res.warnings.some((w) => w.code === 'not-an-object'));
});
test('blank quotes give null quote', () => {
  const res = run(edge);
  for (const id of ['Q2', 'Q3', 'Q4']) assert.equal(byId(res, id).quote, null);
});
test('bad appointed_by urls become null', () => {
  const res = run(edge);
  for (const id of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7']) assert.equal(byId(res, id).appointedBySourceUrl, null, id);
  for (const id of ['B3', 'B4', 'B5', 'B6']) assert.ok(codes(res, id).includes('bad-url'));
});
test('secondary urls: invalid skipped, duplicates removed, single string wrapped', () => {
  const res = run(edge);
  assert.deepEqual(byId(res, 'S1').secondaryUrls, ['https://example.test/valid']);
  assert.equal(byId(res, 'S1').primaryUrl, null);
  assert.deepEqual(byId(res, 'S2').secondaryUrls, ['https://example.test/single']);
  assert.deepEqual(byId(res, 'S3').secondaryUrls, []);
  assert.deepEqual(byId(res, 'S4').secondaryUrls, []);
});
test('hasValidSource', () => {
  const res = run(edge);
  assert.equal(byId(res, 'N1').hasValidSource, false);
  assert.equal(byId(res, 'N2').hasValidSource, true);
});
test('blank fields', () => {
  const res = run(edge);
  const f1 = byId(res, 'F1');
  assert.equal(f1.notes, null); assert.equal(f1.citation, null); assert.equal(f1.whatResearched, null); assert.equal(f1.context, null);
  assert.equal(byId(res, 'F2').courtId, 'unknown');
  assert.equal(byId(res, 'F2').courtGroupId, 'other');
});
test('confidence handling', () => {
  const res = run(edge);
  assert.equal(byId(res, 'F3').confidenceLevel, 'unrated');
  assert.equal(byId(res, 'F4').confidenceLevel, 'unrated');
  assert.equal(byId(res, 'F5').confidenceLabel, 'Sort of verified');
  assert.ok(codes(res, 'F5').includes('unknown-confidence'));
});
test('president and judge blanks', () => {
  const res = run(edge);
  assert.equal(byId(res, 'F6').appointedById, 'unknown');
  assert.equal(byId(res, 'F7').judgeId, 'unknown');
  assert.equal(byId(res, 'F7').judgeSortKey, '~');
});
test('years', () => {
  const res = run(edge);
  assert.equal(byId(res, 'Y1').year, 2008);
  assert.ok(codes(res, 'Y1').includes('wrong-type'));
  assert.equal(byId(res, 'Y2').year, null);
  assert.equal(byId(res, 'Y3').year, null);
});
test('empty object gets row id, duplicate id gets unique domId', () => {
  const res = run(edge);
  const idx = edge.findIndex((r) => r && typeof r === 'object' && Object.keys(r).length === 0);
  assert.ok(byId(res, `row-${idx}`));
  const q1 = res.entries.filter((e) => e.id === 'Q1');
  assert.equal(q1.length, 2);
  assert.notEqual(q1[0].domId, q1[1].domId);
  assert.ok(codes(res, 'Q1').includes('duplicate-id'));
});
test('extra fields kept', () => {
  assert.equal(byId(run(edge), 'X1').extra.docket_note, 'Docket extra');
});
test('real data: counts, flags, no warnings', () => {
  const res = run(real);
  assert.equal(res.entries.length, expected.entryCount);
  assert.equal(res.warnings.filter((w) => w.level === 'warn').length, 0);
  assert.deepEqual(res.entries.filter((e) => e.flags.length).map((e) => e.id).sort(), expected.flaggedIds);
  assert.deepEqual(res.entries.filter((e) => e.quote === null).map((e) => e.id), expected.noQuoteIds);
  assert.deepEqual(res.entries.filter((e) => e.citation === null).map((e) => e.id), expected.noCitationIds);
  assert.equal(res.warnings.filter((w) => w.level === 'info').length, expected.noQuoteIds.length + expected.noCitationIds.length + expected.emptySecondaryIds.length);
});
test('judge sort keys', () => {
  const res = run([{ id: 'a', judge: 'Ketanji Brown Jackson' }, { id: 'b', judge: 'John G. Roberts Jr.' }]);
  assert.deepEqual(res.entries.map((e) => e.judgeSortKey), ['jackson', 'roberts']);
});
test('sources normalization and sort', () => {
  const src = readJson('fixtures/edge-cases.sources.json');
  const { sources } = normalizeSources(src, config);
  assert.equal(sources.length, src.length);
  assert.equal(sources[0].title, 'example.test');
  assert.equal(sources[1].url, null);
  assert.equal(sources[2].url, null);
  assert.equal(sources[3].year, null);
  assert.equal(sources[4].summary, null);
  const sorted = sortSources(sources);
  assert.equal(sorted[sorted.length - 1].title, 'No year');
  assert.equal(normalizeSources(null, config).sources.length, 0);
});
