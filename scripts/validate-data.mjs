// Validate the data files in site/data (or paths given as arguments) with the site's own normalizer.
// Usage: node scripts/validate-data.mjs [--strict] [entries.json [sources.json]]
import fs from 'node:fs';
import path from 'node:path';
import config from '../site/js/config/site.config.js';
import { normalizeEntries, normalizeSources } from '../site/js/core/normalize.js';
import { SITE_DATA, ENTRIES_FILE, SOURCES_FILE } from './paths.mjs';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const files = args.filter((a) => !a.startsWith('--'));
const entriesPath = files[0] || path.join(SITE_DATA, ENTRIES_FILE);
const sourcesPath = files[1] || path.join(SITE_DATA, SOURCES_FILE);

function read(file) {
  if (!fs.existsSync(file)) { console.error(`validate: missing file ${file}`); process.exit(1); }
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error(`validate: ${file} is not valid JSON: ${e.message}`); process.exit(1); }
  if (!Array.isArray(data)) { console.error(`validate: ${file}: root is not an array`); process.exit(1); }
  return data;
}

const entriesRaw = read(entriesPath);
const { entries, warnings: ew } = normalizeEntries(entriesRaw, config);
let sw = [], sourceCount = null;
if (fs.existsSync(sourcesPath)) {
  const r = normalizeSources(read(sourcesPath), config);
  sw = r.warnings; sourceCount = r.sources.length;
}
const all = [...ew, ...sw];
for (const w of all) console.log(`${w.level.padEnd(4)} ${w.id} ${w.field} [${w.code}] ${w.message}`);
const warns = all.filter((w) => w.level === 'warn').length;
const infos = all.filter((w) => w.level === 'info').length;
console.log(`validate: ${entries.length} entries${sourceCount === null ? '' : `, ${sourceCount} sources`}; ${warns} warnings, ${infos} info`);
process.exit(strict && warns > 0 ? 1 : 0);
