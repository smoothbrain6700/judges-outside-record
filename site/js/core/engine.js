// Pure query engine: search, filters, sort, and facet derivation. Everything it needs comes from `config`.
import { normalizeText, slugify } from './text.js';
import { buildCourtGroups } from './courts.js';

const cmpStr = (a, b) => {
  const aLast = a.startsWith('~'), bLast = b.startsWith('~');
  if (aLast !== bLast) return aLast ? 1 : -1;
  return a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true });
};

function compareBy(spec, a, b) {
  const va = a[spec.by], vb = b[spec.by];
  const aNull = va === null || va === undefined || va === '', bNull = vb === null || vb === undefined || vb === '';
  if (aNull || bNull) {
    if (aNull && bNull) return 0;
    return aNull ? 1 : -1; // missing values go last in either direction
  }
  let c = typeof va === 'number' && typeof vb === 'number' ? va - vb : cmpStr(String(va), String(vb));
  if (spec.dir === 'desc') c = -c;
  return c;
}

function comparatorFor(sortId, config) {
  const opts = config.facets.sortOptions;
  const opt = opts.find((o) => o.id === sortId) || opts[0];
  if (opt.reverseOf) {
    const base = comparatorFor(opt.reverseOf, config);
    return (a, b) => base(b, a) || b.index - a.index;
  }
  return (a, b) => {
    for (const spec of opt.keys) {
      const c = compareBy(spec, a, b);
      if (c) return c;
    }
    return a.index - b.index;
  };
}

export function defaultSortId(config) {
  return config.facets.sortOptions[0].id;
}

export function applyQuery(entries, state, config) {
  const tokens = normalizeText(state.q || '').split(' ').filter(Boolean);
  const defs = config.facets.definitions;
  let out = entries.filter((e) => {
    for (const t of tokens) if (!e.searchText.includes(t)) return false;
    for (const d of defs) {
      if (d.type === 'checkbox') {
        const sel = state[d.param];
        if (Array.isArray(sel) && sel.length && !sel.includes(e[d.entryField])) return false;
      } else if (d.type === 'range') {
        const from = state[`${d.param}from`], to = state[`${d.param}to`];
        if (from === null || from === undefined) { if (to === null || to === undefined) continue; }
        const v = e[d.entryField];
        if (v === null || v === undefined) return false;
        if (from !== null && from !== undefined && v < from) return false;
        if (to !== null && to !== undefined && v > to) return false;
      }
    }
    return true;
  });
  out = out.slice().sort(comparatorFor(state.sort, config));
  return out;
}

function countBy(entries, field) {
  const m = new Map();
  for (const e of entries) m.set(e[field], (m.get(e[field]) || 0) + 1);
  return m;
}

export function deriveFacets(entries, config) {
  const facets = [];
  for (const d of config.facets.definitions) {
    if (d.type === 'range') {
      const years = [...new Set(entries.map((e) => e[d.entryField]).filter((v) => v !== null && v !== undefined))].sort((a, b) => a - b);
      facets.push({ id: d.id, type: 'range', param: d.param, label: d.label, collapsed: Boolean(d.collapsed), values: years, min: years[0] ?? null, max: years[years.length - 1] ?? null, fromLabel: d.fromLabel, toLabel: d.toLabel, anyLabel: d.anyLabel });
      continue;
    }
    const counts = countBy(entries, d.entryField);
    const first = new Map();
    for (const e of entries) if (!first.has(e[d.entryField])) first.set(e[d.entryField], e);
    let options = [...counts.entries()].map(([value, count]) => {
      const e = first.get(value);
      return { value, label: e[d.labelField], count, sortKey: d.sortField ? e[d.sortField] : null, entry: e };
    });
    let groups = null;
    if (d.order === 'court-groups') {
      groups = buildCourtGroups(options.map((o) => ({ id: o.value, value: o.value, label: o.entry.courtLabel, groupId: o.entry.courtGroupId, groupLabel: o.entry.courtGroupLabel, order: o.entry.courtOrder, count: o.count })), config.courts);
      options = groups.flatMap((g) => g.options.map((o) => ({ value: o.id, label: o.label, count: o.count, groupId: g.id })));
    } else if (d.order === 'sort-key') {
      options.sort((a, b) => cmpStr(a.sortKey, b.sortKey) || a.label.localeCompare(b.label));
    } else if (d.order === 'president-order') {
      const order = config.facets.presidentOrder.map(slugify);
      const rank = (v) => { const i = order.indexOf(v); return i === -1 ? order.length : i; };
      options.sort((a, b) => (a.value === 'unknown') - (b.value === 'unknown') || rank(a.value) - rank(b.value) || a.label.localeCompare(b.label));
    } else if (d.order === 'confidence-rank') {
      const levels = config.confidence.levels;
      const rank = (v) => (Object.hasOwn(levels, v) ? levels[v].rank : v === 'unrated' ? 1000 : 500);
      options.sort((a, b) => rank(a.value) - rank(b.value) || a.label.localeCompare(b.label));
      options = options.map((o) => ({ ...o, label: o.entry.confidenceLabel }));
    } else {
      options.sort((a, b) => a.label.localeCompare(b.label));
    }
    facets.push({ id: d.id, type: 'checkbox', param: d.param, label: d.label, collapsed: Boolean(d.collapsed), groupSelectAll: Boolean(d.groupSelectAll), groups: groups && groups.map((g) => ({ id: g.id, label: g.label, values: g.options.map((o) => o.id) })), options: options.map(({ value, label, count, groupId }) => ({ value, label, count, groupId })) });
  }
  return { facets, sortOptions: config.facets.sortOptions.map(({ id, label }) => ({ id, label })) };
}
