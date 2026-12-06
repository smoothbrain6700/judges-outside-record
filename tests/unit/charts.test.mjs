import test from 'node:test';
import assert from 'node:assert/strict';
import { partyId, aggregateJudgeBars, aggregateLean } from '../../site/js/core/charts.js';
import { normalizeEntries } from '../../site/js/core/normalize.js';
import { config, real } from './helpers.mjs';

const party = config.party;
const entriesOf = (rows) => normalizeEntries(rows, config).entries;

test('partyId uses the appointing president, and unknown or blank is undetermined', () => {
  assert.equal(partyId('Bill Clinton', party), 'democrat');
  assert.equal(partyId('Joe Biden', party), 'democrat');
  assert.equal(partyId('Ronald Reagan', party), 'republican');
  assert.equal(partyId('Donald Trump', party), 'republican');
  assert.equal(partyId('Gerald Ford', party), 'republican');
  assert.equal(partyId('Jimmy Carter', party), 'undetermined');
  assert.equal(partyId('', party), 'undetermined');
  assert.equal(partyId(undefined, party), 'undetermined');
});

test('bars: one row per judge, sorted by count desc then last name, colors follow the entry appointer', () => {
  const rows = aggregateJudgeBars(entriesOf([
    { id: 'a', judge: 'Ann Alpha', appointed_by: 'Bill Clinton' },
    { id: 'b', judge: 'Ann Alpha', appointed_by: 'Bill Clinton' },
    { id: 'c', judge: 'Bob Bravo', appointed_by: 'Ronald Reagan' },
    { id: 'd', judge: 'Zed Zulu', appointed_by: 'Bill Clinton' },
    { id: 'e', judge: 'Cara Charlie', appointed_by: 'Ronald Reagan' },
  ]), party);
  assert.deepEqual(rows.map((r) => [r.label, r.count, r.party]), [
    ['Ann Alpha', 2, 'democrat'],
    ['Bob Bravo', 1, 'republican'],
    ['Cara Charlie', 1, 'republican'],
    ['Zed Zulu', 1, 'democrat'],
  ]);
});

test('bars: two appointing presidents of the same party stay a single color', () => {
  const rows = aggregateJudgeBars(entriesOf([
    { id: 'a', judge: 'Denny Chin', appointed_by: 'Bill Clinton' },
    { id: 'b', judge: 'Denny Chin', appointed_by: 'Barack Obama' },
  ]), party);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].party, 'democrat');
  assert.deepEqual(rows[0].byParty, { democrat: 2 });
});

test('bars: mixed parties when the same judge has D and R appointers on different entries', () => {
  const rows = aggregateJudgeBars(entriesOf([
    { id: 'a', judge: 'Sonia Sotomayor', appointed_by: 'Barack Obama' },
    { id: 'b', judge: 'Sonia Sotomayor', appointed_by: 'George H. W. Bush' },
  ]), party);
  assert.equal(rows[0].party, 'mixed');
  assert.deepEqual(rows[0].byParty, { democrat: 1, republican: 1 });
});

test('bars: unnamed judge and unknown president', () => {
  const rows = aggregateJudgeBars(entriesOf([
    { id: 'a', appointed_by: 'Bill Clinton' },
    { id: 'b', judge: 'Someone', appointed_by: '' },
  ]), party);
  const unnamed = rows.find((r) => r.id === 'unknown');
  assert.equal(unnamed.label, 'Judge not recorded');
  assert.equal(unnamed.party, 'democrat');
  const someone = rows.find((r) => r.label === 'Someone');
  assert.equal(someone.party, 'undetermined');
});

test('lean counts entries, not distinct judges, and percents sum to 100', () => {
  const entries = entriesOf([
    { id: 'a', judge: 'A', appointed_by: 'Bill Clinton' },
    { id: 'b', judge: 'A', appointed_by: 'Bill Clinton' },
    { id: 'c', judge: 'B', appointed_by: 'Ronald Reagan' },
  ]);
  const lean = aggregateLean(entries, party);
  assert.equal(lean.unit, 'entries');
  assert.equal(lean.total, 3);
  assert.deepEqual(lean.slices.map((s) => [s.id, s.count, s.percent]), [
    ['democrat', 2, 67],
    ['republican', 1, 33],
  ]);
  assert.equal(lean.slices.reduce((n, s) => n + s.percent, 0), 100);
});

test('lean includes an undetermined slice only when needed', () => {
  const lean = aggregateLean(entriesOf([
    { id: 'a', judge: 'A', appointed_by: 'Jimmy Carter' },
    { id: 'b', judge: 'B', appointed_by: 'Bill Clinton' },
  ]), party);
  assert.deepEqual(lean.slices.map((s) => [s.id, s.count, s.percent]), [
    ['democrat', 1, 50],
    ['undetermined', 1, 50],
  ]);
});

test('real data: 18 Democratic-appointee entries, 32 Republican, none undetermined; bar order', () => {
  const all = normalizeEntries(real, config).entries;
  const lean = aggregateLean(all, party);
  const dem = lean.slices.find((s) => s.id === 'democrat');
  const rep = lean.slices.find((s) => s.id === 'republican');
  assert.equal(lean.total, all.length);
  assert.equal(dem.count, 18);
  assert.equal(rep.count, 32);
  assert.equal(dem.percent, 36);
  assert.equal(rep.percent, 64);
  assert.ok(!lean.slices.some((s) => s.id === 'undetermined'));
  const bars = aggregateJudgeBars(all, party);
  assert.deepEqual(bars.map((r) => [r.label, r.count]), [
    ['Stephen Breyer', 8],
    ['Anthony Kennedy', 8],
    ['Antonin Scalia', 5],
    ['Sonia Sotomayor', 5],
    ['Richard A. Posner', 4],
    ['Clarence Thomas', 4],
    ['Samuel Alito', 3],
    ['Ruth Bader Ginsburg', 2],
    ['Neil Gorsuch', 2],
    ['Ketanji Brown Jackson', 2],
    ['John G. Roberts Jr.', 2],
    ['Denny Chin', 1],
    ['Steven M. Colloton', 1],
    ['Matthew J. Kacsmaryk', 1],
    ['Brett Kavanaugh', 1],
    ['John Paul Stevens', 1],
  ]);
  assert.ok(bars.every((r) => r.party === 'democrat' || r.party === 'republican'));
  // Chin is counted as Clinton (Democrat), the appointer on the entry, not Obama
  assert.equal(bars.find((r) => r.label === 'Denny Chin').party, 'democrat');
  assert.equal(bars.find((r) => r.label === 'Sonia Sotomayor').party, 'democrat');
});
