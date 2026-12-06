// Single normalization step: raw parsed JSON -> safe entries and sources. Never throws, never drops an object row.
import { normalizeText, slugify, asText, isValidHttpUrl, domainLabel, humanize } from './text.js';
import { classifyCourt } from './courts.js';

const warn = (warnings, level, id, field, code, message) => warnings.push({ level, id, field, code, message });
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function judgeSortKey(name, judgeConfig) {
  if (!name) return '~';
  const over = judgeConfig.overrides?.[name];
  if (over) return over;
  const suffixes = new Set((judgeConfig.suffixes || []).map((s) => s.toLowerCase().replace(/\./g, '')));
  const words = name.split(/\s+/).filter(Boolean);
  while (words.length > 1 && suffixes.has(words[words.length - 1].toLowerCase().replace(/[.,]/g, ''))) words.pop();
  return (words[words.length - 1] || '').replace(/,$/, '').toLowerCase() || '~';
}

function parseYear(value, id, warnings) {
  if (typeof value === 'number') return Number.isInteger(value) ? value : null;
  const t = asText(value);
  if (t === null) return null;
  if (/^\d{1,4}$/.test(t)) {
    warn(warnings, 'warn', id, 'year', 'wrong-type', `year "${t}" is not a number; coerced`);
    return Number(t);
  }
  warn(warnings, 'warn', id, 'year', 'wrong-type', `year "${t}" is not numeric; treated as missing`);
  return null;
}

function cleanUrl(value, id, field, warnings, { quiet = false } = {}) {
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
    if (!quiet) warn(warnings, 'info', id, field, 'missing', `${field} is missing`);
    return null;
  }
  if (isValidHttpUrl(value)) return value.trim();
  warn(warnings, 'warn', id, field, 'bad-url', `${field} is not a valid http(s) URL`);
  return null;
}

export function normalizeEntries(raw, config) {
  const warnings = [];
  const entries = [];
  if (!Array.isArray(raw)) return { entries, warnings };
  const seen = new Map();
  const levels = config.confidence.levels;
  const known = new Set((config.facets.presidentOrder || []).map(slugify));
  const contexts = config.fields.contexts || {};
  const searchFields = config.fields.searchFields || [];
  const handled = new Set(['id', 'judge', 'appointed_by', 'appointed_by_source_url', 'court', 'case_name', 'citation', 'year', 'context', 'what_researched', 'how_used', 'quote', 'primary_source_url', 'secondary_source_urls', 'confidence', 'notes']);

  raw.forEach((row, index) => {
    try {
      if (!isPlainObject(row)) {
        warn(warnings, 'warn', `row-${index}`, '', 'not-an-object', `row ${index} is not an object; skipped`);
        return;
      }
      let id = asText(row.id);
      if (id === null) { id = `row-${index}`; warn(warnings, 'warn', id, 'id', 'missing', 'id is blank; synthesized'); }
      const count = (seen.get(id) || 0) + 1;
      seen.set(id, count);
      let domId = id;
      if (count > 1) { domId = `${id}-${count}`; warn(warnings, 'warn', id, 'id', 'duplicate-id', `duplicate id ${id}`); }

      const judge = asText(row.judge);
      if (judge === null) warn(warnings, 'info', id, 'judge', 'missing', 'judge is blank');
      const appointedBy = asText(row.appointed_by);
      if (appointedBy === null) warn(warnings, 'info', id, 'appointed_by', 'missing', 'appointed_by is blank');
      else if (!known.has(slugify(appointedBy))) warn(warnings, 'info', id, 'appointed_by', 'unknown-president', `${appointedBy} is not in the president order list`);
      const courtRaw = asText(row.court);
      if (courtRaw === null) warn(warnings, 'info', id, 'court', 'missing', 'court is blank');
      const court = classifyCourt(courtRaw, config.courts);
      if (court.groupId === config.courts.fallbackGroup && courtRaw !== null) warn(warnings, 'info', id, 'court', 'unknown-court', `court "${courtRaw}" matches no rule`);
      const caseName = asText(row.case_name);
      const optional = {};
      for (const [prop, key] of [['citation', 'citation'], ['whatResearched', 'what_researched'], ['howUsed', 'how_used'], ['context', 'context'], ['notes', 'notes'], ['quote', 'quote']]) {
        optional[prop] = asText(row[key]);
        if (optional[prop] === null) warn(warnings, 'info', id, key, 'empty', `${key} is blank`);
      }
      const year = parseYear(row.year, id, warnings);
      const confRaw = asText(row.confidence);
      let confidenceLevel = 'unrated';
      let confidenceLabel = config.confidence.fallback.label;
      if (confRaw === null) warn(warnings, 'info', id, 'confidence', 'missing', 'confidence is blank');
      else if (Object.hasOwn(levels, confRaw)) { confidenceLevel = confRaw; confidenceLabel = levels[confRaw].label; }
      else {
        confidenceLevel = slugify(confRaw).replace(/-/g, '_') || 'unrated';
        confidenceLabel = humanize(confRaw);
        warn(warnings, 'warn', id, 'confidence', 'unknown-confidence', `confidence "${confRaw}" is not in config`);
      }

      const appointedBySourceUrl = cleanUrl(row.appointed_by_source_url, id, 'appointed_by_source_url', warnings);
      const primaryUrl = cleanUrl(row.primary_source_url, id, 'primary_source_url', warnings);
      let secRaw = row.secondary_source_urls;
      if (typeof secRaw === 'string') secRaw = [secRaw];
      const secondaryUrls = [];
      if (!Array.isArray(secRaw) || secRaw.length === 0) {
        if (secRaw !== undefined && secRaw !== null && !Array.isArray(secRaw)) warn(warnings, 'warn', id, 'secondary_source_urls', 'wrong-type', 'secondary_source_urls is not a list');
        else warn(warnings, 'info', id, 'secondary_source_urls', 'empty', 'no secondary links');
      } else {
        for (const item of secRaw) {
          if (!isValidHttpUrl(item)) { warn(warnings, 'warn', id, 'secondary_source_urls', 'bad-url', 'a secondary link is not a valid http(s) URL; skipped'); continue; }
          const u = item.trim();
          if (u === primaryUrl || secondaryUrls.includes(u)) continue;
          secondaryUrls.push(u);
        }
      }

      const extra = {};
      for (const k of Object.keys(row)) if (!handled.has(k)) extra[k] = row[k];

      const entry = {
        id, domId, index,
        judge: judge ?? '', judgeId: judge ? slugify(judge) || 'unknown' : 'unknown', judgeSortKey: judgeSortKey(judge, config.judge),
        judgeLabel: judge ?? config.fields.placeholders.judgeFacet,
        appointedBy: appointedBy ?? '', appointedById: appointedBy ? slugify(appointedBy) || 'unknown' : 'unknown',
        appointedByLabel: appointedBy ?? config.fields.placeholders.presidentFacet,
        appointedBySourceUrl,
        court: courtRaw ?? '', courtId: court.id, courtLabel: court.label, courtGroupId: court.groupId, courtGroupLabel: court.groupLabel, courtOrder: court.order,
        caseName: caseName ?? '',
        citation: optional.citation, year,
        context: optional.context, contextLabel: optional.context ? (contexts[optional.context] ?? humanize(optional.context)) : null,
        whatResearched: optional.whatResearched, howUsed: optional.howUsed, quote: optional.quote,
        primaryUrl, secondaryUrls,
        confidence: confRaw, confidenceLevel, confidenceLabel,
        notes: optional.notes,
        flags: [], hasValidSource: Boolean(primaryUrl) || secondaryUrls.length > 0,
        searchText: '', extra,
      };
      for (const rule of config.flags.rules) {
        const value = entry[rule.field];
        let hit = false;
        if (rule.pattern && typeof value === 'string') hit = new RegExp(rule.pattern, rule.flags || '').test(value);
        else if (rule.equals !== undefined) hit = value === rule.equals;
        if (hit) entry.flags.push(rule.id);
      }
      entry.searchText = normalizeText(searchFields.map((k) => asText(row[k]) ?? '').join(' '));
      entries.push(entry);
    } catch (err) {
      warn(warnings, 'warn', `row-${index}`, '', 'not-an-object', `row ${index} could not be read: ${err?.message}`);
    }
  });
  return { entries, warnings };
}

export function normalizeSources(raw, config) {
  const warnings = [];
  const sources = [];
  if (!Array.isArray(raw)) return { sources, warnings };
  raw.forEach((row, index) => {
    const id = `source-${index}`;
    if (!isPlainObject(row)) { warn(warnings, 'warn', id, '', 'not-an-object', `source ${index} is not an object; skipped`); return; }
    const url = isValidHttpUrl(row.url) ? row.url.trim() : null;
    if (url === null) warn(warnings, row.url == null ? 'info' : 'warn', id, 'url', row.url == null ? 'missing' : 'bad-url', 'source url missing or invalid');
    const title = asText(row.title) ?? (url ? domainLabel(url) : config.fields.placeholders.sourceTitle);
    const y = typeof row.year === 'number' && Number.isInteger(row.year) ? row.year : (/^\d{4}$/.test(asText(row.year) ?? '') ? Number(asText(row.year)) : null);
    const kind = asText(row.kind);
    sources.push({ id, index, title, author: asText(row.author), publication: asText(row.publication), year: y, url, summary: asText(row.summary), kind: kind ? kind.toLowerCase() : null });
  });
  return { sources, warnings };
}

// Year descending, then title; no-year last.
export function sortSources(sources) {
  return sources.slice().sort((a, b) => {
    if ((a.year === null) !== (b.year === null)) return a.year === null ? 1 : -1;
    if (a.year !== b.year) return b.year - a.year;
    return a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }) || a.index - b.index;
  });
}

export function summarizeWarnings(warnings) {
  const out = {};
  for (const w of warnings) {
    (out[w.code] ||= { level: w.level, count: 0, ids: [] });
    out[w.code].count += 1;
    if (!out[w.code].ids.includes(w.id)) out[w.code].ids.push(w.id);
  }
  return out;
}
