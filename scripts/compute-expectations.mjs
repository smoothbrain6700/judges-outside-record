// Independent, naive oracle. Computes the expected numbers from the data files in site/data
// WITHOUT importing the site's engine, normalizer or config. Writes tests/expected.snapshot.json.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, SITE_DATA, ENTRIES_FILE, SOURCES_FILE } from './paths.mjs';

const entriesPath = path.join(SITE_DATA, ENTRIES_FILE);
const sourcesPath = path.join(SITE_DATA, SOURCES_FILE);
const E = JSON.parse(fs.readFileSync(entriesPath, 'utf8'));
const S = JSON.parse(fs.readFileSync(sourcesPath, 'utf8'));
const sha = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');

const flat = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const slug = (s) => flat(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lastName = (name) => {
  const w = name.replace(/,/g, '').split(' ').filter(Boolean);
  while (w.length > 1 && ['jr.', 'sr.', 'ii', 'iii', 'iv'].includes(w[w.length - 1].toLowerCase())) w.pop();
  return w[w.length - 1].toLowerCase();
};
function court(c) {
  if (c === 'U.S. Supreme Court') return { id: 'scotus', group: 'scotus' };
  let m = c.match(/Court of Appeals for the (\d+)(st|nd|rd|th) Circuit/);
  if (m) return { id: `ca${m[1]}`, group: 'appeals' };
  if (/Court of Appeals/.test(c)) return { id: 'ca-other', group: 'appeals' };
  m = c.match(/District Court for the (\w+) District of ([A-Za-z .]+?)(\s*\(|$)/);
  if (m) return { id: slug(`d-${m[1]}-${m[2]}`), group: 'district' };
  return { id: slug(c) || 'unknown', group: 'other' };
}
const searchText = (e) => flat(['judge', 'case_name', 'citation', 'context', 'what_researched', 'how_used', 'quote', 'notes'].map((k) => e[k] ?? '').join(' '));
const rows = E.map((e, i) => ({ e, i, court: court(e.court), judge: slug(e.judge), pres: slug(e.appointed_by), st: searchText(e) }));

function select({ q = '', court: cs = [], judge = [], pres = [], conf = [], yfrom = null, yto = null, sort = 'year-desc' } = {}) {
  const toks = flat(q).split(' ').filter(Boolean);
  let out = rows.filter((r) => toks.every((t) => r.st.includes(t))
    && (!cs.length || cs.includes(r.court.id))
    && (!judge.length || judge.includes(r.judge))
    && (!pres.length || pres.includes(r.pres))
    && (!conf.length || conf.includes(r.e.confidence))
    && (yfrom === null && yto === null ? true : (typeof r.e.year === 'number' && (yfrom === null || r.e.year >= yfrom) && (yto === null || r.e.year <= yto))));
  const yearCmp = (a, b, dir) => {
    const an = typeof a.e.year !== 'number', bn = typeof b.e.year !== 'number';
    if (an || bn) return an === bn ? 0 : an ? 1 : -1;
    return dir * (a.e.year - b.e.year);
  };
  const byJudge = (a, b) => (lastName(a.e.judge) < lastName(b.e.judge) ? -1 : lastName(a.e.judge) > lastName(b.e.judge) ? 1 : 0);
  const byId = (a, b) => (a.e.id < b.e.id ? -1 : a.e.id > b.e.id ? 1 : 0);
  const cmp = {
    'year-desc': (a, b) => yearCmp(a, b, -1) || byJudge(a, b) || byId(a, b),
    'year-asc': (a, b) => yearCmp(a, b, 1) || byJudge(a, b) || byId(a, b),
    'judge-asc': (a, b) => byJudge(a, b) || yearCmp(a, b, 1) || byId(a, b),
  };
  if (sort === 'judge-desc') out = out.slice().sort(cmp['judge-asc']).reverse();
  else out = out.slice().sort(cmp[sort]);
  return out.map((r) => r.e.id);
}

const count = (arr) => arr.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {});
const facetCounts = {
  court: count(rows.map((r) => r.court.id)),
  courtGroup: count(rows.map((r) => r.court.group)),
  judge: count(rows.map((r) => r.judge)),
  pres: count(rows.map((r) => r.pres)),
  conf: count(rows.map((r) => r.e.confidence)),
  year: count(rows.map((r) => String(r.e.year))),
};
const years = [...new Set(E.map((e) => e.year))].sort((a, b) => a - b);
const judgeOrder = [...new Set(rows.map((r) => r.judge))].sort((a, b) => {
  const la = lastName(rows.find((r) => r.judge === a).e.judge), lb = lastName(rows.find((r) => r.judge === b).e.judge);
  return la < lb ? -1 : la > lb ? 1 : a < b ? -1 : 1;
});
const AMICUS = /\bamic(us|i)\b/i;
const flagged = E.filter((e) => AMICUS.test(e.notes ?? '') || e.confidence === 'uncertain').map((e) => e.id);
const urlSlots = E.reduce((n, e) => n + 2 + (e.secondary_source_urls?.length ?? 0), 0);

const scenarios = [
  { name: 'all', params: {} },
  ...['scotus', 'ca7', 'ca8', 'd-northern-texas', 'd-southern-new-york'].map((c) => ({ name: `court ${c}`, params: { court: [c] } })),
  { name: 'courts appeals group', params: { court: ['ca7', 'ca8'] } },
  { name: 'district group', params: { court: ['d-northern-texas', 'd-southern-new-york'] } },
  { name: 'scotus + ca7', params: { court: ['scotus', 'ca7'] } },
  ...['anthony-kennedy', 'stephen-breyer', 'sonia-sotomayor', 'john-g-roberts-jr'].map((j) => ({ name: `judge ${j}`, params: { judge: [j] } })),
  { name: 'kennedy + breyer', params: { judge: ['anthony-kennedy', 'stephen-breyer'] } },
  ...['ronald-reagan', 'bill-clinton', 'george-w-bush', 'barack-obama', 'donald-trump', 'george-h-w-bush', 'joe-biden', 'gerald-ford'].map((p) => ({ name: `pres ${p}`, params: { pres: [p] } })),
  { name: 'reagan + trump', params: { pres: ['ronald-reagan', 'donald-trump'] } },
  { name: 'obama + biden', params: { pres: ['barack-obama', 'joe-biden'] } },
  { name: 'year 2008', params: { yfrom: 2008, yto: 2008 } },
  { name: 'years 2007-2013', params: { yfrom: 2007, yto: 2013 } },
  { name: 'from 2020', params: { yfrom: 2020 } },
  { name: 'to 2005', params: { yto: 2005 } },
  { name: 'year 2026', params: { yfrom: 2026, yto: 2026 } },
  { name: 'verified', params: { conf: ['verified'] } },
  { name: 'partially verified', params: { conf: ['partially_verified'] } },
  { name: 'uncertain', params: { conf: ['uncertain'] } },
  { name: 'verified + partial', params: { conf: ['verified', 'partially_verified'] } },
  { name: 'kennedy+breyer 2008-2012', params: { judge: ['anthony-kennedy', 'stephen-breyer'], yfrom: 2008, yto: 2012 } },
  { name: 'trump + uncertain', params: { pres: ['donald-trump'], conf: ['uncertain'] } },
  { name: 'scotus + partial', params: { court: ['scotus'], conf: ['partially_verified'] } },
  { name: 'clinton 2007-2012', params: { pres: ['bill-clinton'], yfrom: 2007, yto: 2012 } },
  ...['wikipedia', 'amicus', 'amici', 'posner', 'heller', 'google', 'video game', '554 U.S. 570', 'hippocratic', 'covid', 'pulverize', 'kennedy', 'WIKIPEDIA', 'xyzzy', 'reagan', 'http'].map((q) => ({ name: `search ${q}`, params: { q } })),
  { name: 'kennedy + judge kennedy', params: { q: 'kennedy', judge: ['anthony-kennedy'] } },
  ...['year-asc', 'judge-asc', 'judge-desc'].map((sort) => ({ name: `sort ${sort}`, params: { sort } })),
  { name: 'filtered keeps sort', params: { judge: ['anthony-kennedy'], sort: 'year-asc' } },
].map((s) => ({ ...s, ids: select(s.params) }));

const snapshot = {
  generatedFrom: { entriesSha256: sha(entriesPath), sourcesSha256: sha(sourcesPath) },
  entryCount: E.length,
  sourceCount: S.length,
  ids: E.map((e) => e.id),
  idsDefaultOrder: select({}),
  noQuoteIds: E.filter((e) => e.quote === null || String(e.quote).trim() === '').map((e) => e.id),
  noCitationIds: E.filter((e) => e.citation === null || String(e.citation).trim() === '').map((e) => e.id),
  emptySecondaryIds: E.filter((e) => !e.secondary_source_urls?.length).map((e) => e.id),
  flaggedIds: flagged,
  uncertainIds: E.filter((e) => e.confidence === 'uncertain').map((e) => e.id),
  amicusIds: E.filter((e) => AMICUS.test(e.notes ?? '')).map((e) => e.id),
  cardAnchors: urlSlots,
  sourceAnchors: S.filter((s) => /^https?:\/\//.test(s.url)).length,
  distinctYears: years,
  yearMin: years[0],
  yearMax: years[years.length - 1],
  judgeOrder,
  judgeCount: judgeOrder.length,
  facetCounts,
  distinctUrls: new Set([...E.flatMap((e) => [e.appointed_by_source_url, e.primary_source_url, ...(e.secondary_source_urls ?? [])]), ...S.map((s) => s.url)]).size,
  longestNotes: E.reduce((b, e) => ((e.notes ?? '').length > b.length ? { id: e.id, length: e.notes.length } : b), { id: '', length: 0 }),
  sourcesOrder: S.map((s, i) => ({ s, i })).sort((a, b) => ((a.s.year === null) !== (b.s.year === null) ? (a.s.year === null ? 1 : -1) : a.s.year !== b.s.year ? b.s.year - a.s.year : a.s.title.toLowerCase() < b.s.title.toLowerCase() ? -1 : 1)).map((x) => x.s.title),
  sourceKinds: count(S.map((s) => s.kind ?? 'none')),
  scenarios,
};
fs.mkdirSync(path.join(ROOT, 'tests'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'tests', 'expected.snapshot.json'), JSON.stringify(snapshot, null, 1) + '\n');
console.log(`expectations: ${snapshot.entryCount} entries, ${snapshot.sourceCount} sources, ${scenarios.length} scenarios, ${flagged.length} flagged, ${snapshot.distinctUrls} distinct urls`);
