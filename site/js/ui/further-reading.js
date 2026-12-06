// Further Reading list, grouped by `kind` when present.
import { el, safeLink } from './dom.js';

function item(s, content) {
  const byline = [s.author, s.publication, s.year === null ? content.noYear : String(s.year)].filter(Boolean).join(', ');
  return el('li', { class: 'source', dataset: { testid: 'source-item' } }, [
    el('p', { class: 'source__title' }, [safeLink(s.url, s.title, { class: 'tap-link' })]),
    byline ? el('p', { class: 'source__meta', text: byline }) : null,
    s.summary ? el('p', { class: 'source__summary', text: s.summary }) : null,
  ]);
}

// `sources` must already be sorted. `content` is config.content.further.
export function renderFurtherReading(container, sources, content) {
  const known = content.kinds.map((k) => k.id);
  const anyKind = sources.some((s) => s.kind && known.includes(s.kind));
  if (!anyKind) {
    container.replaceChildren(el('ul', { class: 'source-list' }, sources.map((s) => item(s, content))));
    return;
  }
  const groups = content.kinds.map((k) => ({ id: k.id, label: k.label, items: sources.filter((s) => s.kind === k.id) }));
  const rest = sources.filter((s) => !s.kind || !known.includes(s.kind));
  if (rest.length) groups.push({ id: 'other', label: content.otherKind, items: rest });
  container.replaceChildren(...groups.filter((g) => g.items.length).map((g) => el('section', { class: 'source-group', dataset: { kind: g.id } }, [
    el('h2', { class: 'source-group__title', text: `${g.label} (${g.items.length})` }),
    el('ul', { class: 'source-list' }, g.items.map((s) => item(s, content))),
  ])));
}
