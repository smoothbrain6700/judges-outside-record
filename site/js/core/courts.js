// Pure court classification driven by a rule table passed in as an argument.
import { slugify, ordinal } from './text.js';

function fill(template, m) {
  return String(template ?? '').replace(/\{(\d+)\|ordinal\}/g, (_, i) => ordinal(m[Number(i)])).replace(/\$(\d)/g, (_, i) => (m[Number(i)] ?? '').trim());
}

function groupLabelOf(courtConfig, groupId) {
  return courtConfig.groups.find((g) => g.id === groupId)?.label ?? groupId;
}

export function classifyCourt(raw, courtConfig) {
  const text = typeof raw === 'string' ? raw.trim() : '';
  const other = courtConfig.fallbackGroup;
  if (text && courtConfig.overrides && Object.hasOwn(courtConfig.overrides, text)) {
    const o = courtConfig.overrides[text];
    return { id: o.id, label: o.label, groupId: o.groupId, groupLabel: groupLabelOf(courtConfig, o.groupId), order: o.order ?? 0 };
  }
  if (text) {
    for (const rule of courtConfig.rules) {
      const m = new RegExp(rule.pattern, rule.flags || '').exec(text);
      if (!m) continue;
      let id = fill(rule.id, m);
      if (rule.slug) id = slugify(id);
      const order = typeof rule.order === 'number' ? rule.order : Number(m[rule.order?.fromGroup]) || 0;
      return { id, label: fill(rule.label, m), groupId: rule.groupId, groupLabel: groupLabelOf(courtConfig, rule.groupId), order };
    }
  }
  const label = text ? text.replace(/^U\.S\.\s+/, '') : courtConfig.unknownLabel;
  return { id: text ? slugify(text) || 'unknown' : 'unknown', label, groupId: other, groupLabel: groupLabelOf(courtConfig, other), order: 0 };
}

// items: [{id,label,groupId,groupLabel,order,count}] -> [{id,label,options:[...]}] in config group order.
export function buildCourtGroups(items, courtConfig) {
  const known = courtConfig.groups.map((g) => g.id);
  const groups = new Map();
  for (const it of items) {
    if (!groups.has(it.groupId)) groups.set(it.groupId, { id: it.groupId, label: it.groupLabel, options: [] });
    groups.get(it.groupId).options.push(it);
  }
  const rank = (id) => { const i = known.indexOf(id); return i === -1 ? known.length : i; };
  const cmp = (a, b) => a.order - b.order || a.label.localeCompare(b.label, 'en', { sensitivity: 'base', numeric: true });
  return [...groups.values()]
    .sort((a, b) => rank(a.id) - rank(b.id) || a.label.localeCompare(b.label))
    .map((g) => ({ ...g, options: g.options.slice().sort(cmp) }));
}
