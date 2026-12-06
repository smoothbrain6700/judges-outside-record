// "How to read the badges" body, built from confidence levels and flag rules in config.
import { el } from './dom.js';

export function renderLegend(container, config) {
  const { content, confidence, flags } = config;
  const levels = Object.values(confidence.levels).sort((a, b) => a.rank - b.rank).concat([confidence.fallback]);
  container.replaceChildren(
    el('summary', { text: content.legendTitle }),
    el('div', { class: 'legend__body' }, [
      el('ul', { class: 'legend__list' }, levels.map((l) => el('li', {}, [
        el('span', { class: `badge ${l.badgeClass}` }, [el('span', { class: 'badge__icon', 'aria-hidden': 'true', text: l.icon }), el('span', { text: l.label })]),
        ' ', el('span', { text: l.description }),
      ]))),
      el('p', { class: 'legend__sub', text: content.legendFlagsTitle }),
      el('ul', { class: 'legend__list' }, flags.rules.map((r) => el('li', {}, [
        el('span', { class: `flag ${r.className || ''}` }, [el('span', { class: 'flag__icon', 'aria-hidden': 'true', text: r.icon }), el('span', { text: r.label })]),
        ' ', el('span', { text: r.description }),
      ]))),
    ]),
  );
}
