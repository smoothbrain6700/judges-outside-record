// Pure URL <-> state conversion. Facets and config arrive as arguments.
import { defaultSortId } from './engine.js';

export function defaultState(config) {
  const s = { q: '' };
  for (const d of config.facets.definitions) {
    if (d.type === 'checkbox') s[d.param] = [];
    else { s[`${d.param}from`] = null; s[`${d.param}to`] = null; }
  }
  s.sort = defaultSortId(config);
  return s;
}

// Validate and canonicalize any state-like object against the derived facets.
export function sanitizeState(input, facets, config) {
  const base = defaultState(config);
  const s = { ...base };
  s.q = typeof input.q === 'string' ? input.q : '';
  for (const d of config.facets.definitions) {
    const facet = facets.facets.find((f) => f.id === d.id);
    if (!facet) continue;
    if (d.type === 'checkbox') {
      const allowed = new Set(facet.options.map((o) => o.value));
      const list = Array.isArray(input[d.param]) ? input[d.param] : [];
      s[d.param] = [...new Set(list.filter((v) => typeof v === 'string' && allowed.has(v)))];
    } else {
      const toInt = (v) => (typeof v === 'number' && Number.isInteger(v) ? v : (typeof v === 'string' && /^-?\d+$/.test(v.trim()) ? Number(v) : null));
      let from = toInt(input[`${d.param}from`]), to = toInt(input[`${d.param}to`]);
      if (facet.values.length === 0) { from = null; to = null; }
      if (from !== null && to !== null && from > to) [from, to] = [to, from];
      const snapUp = (v) => facet.values.find((y) => y >= v) ?? facet.max;
      const snapDown = (v) => [...facet.values].reverse().find((y) => y <= v) ?? facet.min;
      if (from !== null) from = snapUp(from);
      if (to !== null) to = snapDown(to);
      if (from !== null && to !== null && from > to) { from = null; to = null; }
      s[`${d.param}from`] = from;
      s[`${d.param}to`] = to;
    }
  }
  s.sort = config.facets.sortOptions.some((o) => o.id === input.sort) ? input.sort : base.sort;
  return s;
}

export function parseState(search, facets, config) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const raw = { q: params.get('q') ?? '', sort: params.get('sort') ?? '' };
  for (const d of config.facets.definitions) {
    if (d.type === 'checkbox') raw[d.param] = (params.get(d.param) ?? '').split(',').map((v) => v.trim()).filter(Boolean);
    else { raw[`${d.param}from`] = params.get(`${d.param}from`); raw[`${d.param}to`] = params.get(`${d.param}to`); }
  }
  return sanitizeState(raw, facets, config);
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function serializeState(state, defaults) {
  const parts = [];
  const keys = Object.keys(defaults);
  // fixed order: defaultState builds q, each facet in config order, then sort
  for (const k of keys) {
    const v = state[k];
    if (same(v, defaults[k])) continue;
    if (Array.isArray(v)) parts.push(`${k}=${v.map(encodeURIComponent).join(',')}`);
    else if (v === null || v === undefined || v === '') continue;
    else parts.push(`${k}=${encodeURIComponent(String(v))}`);
  }
  return parts.join('&');
}

