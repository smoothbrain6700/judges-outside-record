// Build the public data copy into site/data/, then validate it.
// Entries and sources are read from DATA_SRC (never modified), reader-facing
// notes come from data-src/public-overrides.json, source kinds from data-src/source-kinds.json.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { ROOT, DATA_SRC, ENTRIES_FILE, SOURCES_FILE, SITE_DATA, DATA_SRC_DIR, REPORTS_DIR } from './paths.mjs';

const sha = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const die = (msg) => { console.error(`build: ${msg}`); process.exit(1); };

function readJsonArray(file) {
  if (!fs.existsSync(file)) die(`missing file ${file}`);
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { die(`${file} is not valid JSON: ${e.message}`); }
  if (!Array.isArray(data)) die(`${file}: root is not an array`);
  return data;
}

const srcEntriesPath = path.join(DATA_SRC, ENTRIES_FILE);
const srcSourcesPath = path.join(DATA_SRC, SOURCES_FILE);
const before = { entries: sha(srcEntriesPath), sources: sha(srcSourcesPath) };
const entries = readJsonArray(srcEntriesPath);
const sources = readJsonArray(srcSourcesPath);
const overrides = JSON.parse(fs.readFileSync(path.join(DATA_SRC_DIR, 'public-overrides.json'), 'utf8'));
const kinds = JSON.parse(fs.readFileSync(path.join(DATA_SRC_DIR, 'source-kinds.json'), 'utf8')).kinds;

const AMICUS = /\bamic(us|i)\b/i;
const report = [];
const problems = [];
const pub = entries.map((row) => {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
  const out = { ...row };
  const id = row.id;
  const note = overrides.notes?.[id];
  if (typeof note === 'string' && note.trim()) out.notes = note;
  else problems.push(`${id}: no public note override; original note kept`);
  const cit = overrides.citations?.[id];
  if (typeof cit === 'string' && cit.trim()) out.citation = cit;
  const o = String(row.notes ?? ''), p = String(out.notes ?? '');
  const lost = [];
  if (AMICUS.test(o) !== AMICUS.test(p)) lost.push('amicus flag changed');
  const nums = (s) => (s.match(/\d[\d,.]*\d|\d/g) || []).map((n) => n.replace(/[.,]$/, ''));
  const pn = new Set(nums(p));
  // HTTP status codes (403, 200) are research-log detail that is deliberately dropped
  for (const n of nums(o)) if (!pn.has(n) && !['403', '200'].includes(n) && !(overrides.reviewed?.[id])) lost.push(`number "${n}" missing`);
  const quoted = (s) => (s.match(/(?<![A-Za-z])'[^']{12,}'(?![A-Za-z])/g) || []);
  for (const q of quoted(o)) if (!p.includes(q)) lost.push(`quoted text missing: ${q.slice(0, 50)}`);
  // caveat cues that must survive in some form
  const cues = [
    [/did not (check|determine|find)|not checked|not cross-checked|was not|unknown|unclear|may (have|also|be)|may\b/i, /not (checked|known|cross-checked|re-checked|determined)|unknown|unclear|may\b|was not|were not/i, 'uncertainty'],
    [/blocks? (automated )?fetch|403|curl|fetch timed out|blocks fetch/i, /block|did not load|could not be opened/i, 'blocked-link'],
    [/paraphrase/i, /paraphrase/i, 'paraphrase'],
    [/No (working )?(URL|quote|primary URL)|did not find a working URL|No quote/i, /No (working )?(link|quote)|no link|No primary link/i, 'missing-link-or-quote'],
  ];
  for (const [inO, inP, name] of cues) if (inO.test(o) && !inP.test(p)) lost.push(`caveat cue "${name}" not found in public note`);
  report.push({ id, judge: row.judge, case_name: row.case_name, original: o, public: p, changed: o !== p, possible_losses: lost });
  if (lost.length) problems.push(`${id}: ${lost.join('; ')}`);
  return out;
});
const pubSources = sources.map((s) => {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return s;
  const k = kinds[s.url];
  if (!k) problems.push(`source "${s.title}": no kind in data-src/source-kinds.json`);
  return k ? { ...s, kind: k } : { ...s };
});

fs.mkdirSync(SITE_DATA, { recursive: true });
fs.mkdirSync(REPORTS_DIR, { recursive: true });
fs.writeFileSync(path.join(SITE_DATA, ENTRIES_FILE), JSON.stringify(pub, null, 1) + '\n');
fs.writeFileSync(path.join(SITE_DATA, SOURCES_FILE), JSON.stringify(pubSources, null, 1) + '\n');
const apptSrc = path.join(DATA_SRC_DIR, 'appointments.json');
if (fs.existsSync(apptSrc)) fs.copyFileSync(apptSrc, path.join(SITE_DATA, 'appointments.json'));


fs.writeFileSync(path.join(REPORTS_DIR, 'notes-diff.json'), JSON.stringify(report, null, 1) + '\n');
const md = ['# Notes: original vs public', '',
  'Every entry\'s `notes` field, original research text and the reader-facing public text. `possible_losses` is an automated check (amicus flag, numbers, quoted phrases, caveat cues); a person should still read the pairs.', '',
  `Entries: ${report.length}. Changed: ${report.filter((r) => r.changed).length}. Automated warnings: ${report.filter((r) => r.possible_losses.length).length}.`, ''];
for (const r of report) {
  md.push(`## ${r.id}: ${r.judge}, ${r.case_name}`, '', `**Original:** ${r.original}`, '', `**Public:** ${r.public}`, '');
  if (r.possible_losses.length) md.push(`**Check:** ${r.possible_losses.join('; ')}`, '');
}
fs.writeFileSync(path.join(REPORTS_DIR, 'notes-diff.md'), md.join('\n'));

const after = { entries: sha(srcEntriesPath), sources: sha(srcSourcesPath) };
if (before.entries !== after.entries || before.sources !== after.sources) die('source files changed during build');
console.log(`build: ${pub.length} entries, ${pubSources.length} sources -> ${path.relative(ROOT, SITE_DATA)}/`);
console.log(`build: source sha256 entries ${before.entries.slice(0, 16)}, sources ${before.sources.slice(0, 16)} (unchanged)`);
for (const p of problems) console.log(`build: check: ${p}`);
const v = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'validate-data.mjs')], { stdio: 'inherit' });
process.exit(v.status ?? 1);
