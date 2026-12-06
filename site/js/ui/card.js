// Card rendering, driven by config.fields.cardFields and a RENDERERS registry keyed by field kind.
import { el, safeLink } from './dom.js';
import { domainLabel } from '../core/text.js';

const valueOf = (entry, field) => (field.key in entry ? entry[field.key] : entry.extra?.[field.key]);
const blank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);
const show = (v) => (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : null);

export const RENDERERS = {
  flags(entry, field, config) {
    if (!entry.flags.length) return null;
    const rules = config.flags.rules.filter((r) => entry.flags.includes(r.id));
    return el('div', { class: 'flag-strip' }, rules.map((r) => el('span', { class: `flag ${r.className || ''}`, dataset: { flag: r.id } }, [el('span', { class: 'flag__icon', 'aria-hidden': 'true', text: r.icon }), el('span', { text: r.label })])));
  },
  title(entry, field) {
    return el('h2', { class: 'card__judge', text: entry.judge || field.placeholder });
  },
  byline(entry, field) {
    if (!entry.appointedBy) return el('p', { class: 'card__byline card__byline--plain', text: field.missing });
    const text = `${field.prefix} ${entry.appointedBy}`;
    if (entry.appointedBySourceUrl) return el('p', { class: 'card__byline' }, [safeLink(entry.appointedBySourceUrl, text, { class: 'tap-link' })]);
    return el('p', { class: 'card__byline card__byline--plain', text });
  },
  case(entry, field) {
    const kids = [el('strong', { class: 'card__case', text: entry.caseName || field.placeholder })];
    if (entry.citation) kids.push(' ', el('span', { class: 'card__citation', text: entry.citation }));
    if (entry.court) kids.push(el('span', { class: 'card__court', text: entry.court }));
    return el('p', { class: 'card__caseline' }, kids);
  },
  year(entry) {
    if (entry.year === null) return null;
    const text = entry.contextLabel ? `${entry.year} · ${entry.contextLabel}` : String(entry.year);
    return el('p', { class: 'card__year', text });
  },
  text(entry, field) {
    const v = show(valueOf(entry, field));
    if (blank(v)) return null;
    return el('p', { class: 'card__field' }, [el('span', { class: 'field-label', text: `${field.label}:` }), ' ', el('span', { class: 'field-text', text: v })]);
  },
  quote(entry, field) {
    const v = show(valueOf(entry, field));
    if (blank(v)) return null;
    return el('blockquote', { class: 'card__quote', 'aria-label': field.label }, [el('p', { text: v })]);
  },
  links(entry, field) {
    const items = [];
    if (entry.primaryUrl) items.push([entry.primaryUrl, `${field.primaryLabel}: ${domainLabel(entry.primaryUrl)}`]);
    for (const u of entry.secondaryUrls) items.push([u, domainLabel(u)]);
    if (!items.length) return el('p', { class: 'card__nosource', text: field.noSource });
    return el('ul', { class: 'card__sources', 'aria-label': 'Sources' }, items.map(([u, t]) => el('li', {}, [safeLink(u, t, { class: 'tap-link' })])));
  },
  badge(entry, field, config) {
    const level = config.confidence.levels[entry.confidenceLevel];
    const cls = level ? level.badgeClass : config.confidence.unknownBadgeClass;
    const icon = level ? level.icon : config.confidence.unknownIcon;
    return el('p', { class: 'card__confidence' }, [el('span', { class: `badge ${cls}`, dataset: { confidence: entry.confidenceLevel } }, [el('span', { class: 'badge__icon', 'aria-hidden': 'true', text: icon }), el('span', { text: entry.confidenceLabel })])]);
  },
  notes(entry, field) {
    const v = show(valueOf(entry, field));
    if (blank(v)) return null;
    return el('p', { class: 'card__notes' }, [el('span', { class: 'field-label', text: `${field.label}:` }), ' ', el('span', { class: 'notes-text', dataset: { testid: 'notes' }, text: v })]);
  },
  chips(entry, field) {
    const v = valueOf(entry, field);
    const list = (Array.isArray(v) ? v : [v]).map(show).filter((x) => !blank(x));
    if (!list.length) return null;
    return el('ul', { class: 'card__chips', 'aria-label': field.label }, list.map((x) => el('li', { class: 'chip', text: x })));
  },
};

export function renderCard(entry, config) {
  const attrs = { id: `entry-${entry.domId}`, class: 'card', dataset: { entryId: entry.id, testid: 'entry-card' } };
  if (entry.flags.length) {
    attrs.dataset.flagged = entry.flags.join(' ');
    attrs.class += ' card--flagged';
    const first = config.flags.rules.find((r) => entry.flags.includes(r.id));
    if (first?.className) attrs.class += ` card--${first.id}`;
  }
  const card = el('article', attrs);
  for (const field of config.fields.cardFields) {
    const render = RENDERERS[field.kind];
    if (!render) continue;
    const node = render(entry, field, config);
    if (node) card.append(node);
  }
  return card;
}
