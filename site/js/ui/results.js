// Results region: cards, empty state, load-error state. Cards are cached per entry.
import { el } from './dom.js';

export function createResults(container, { renderCard, content, onClear, onRetry }) {
  const cache = new Map();
  const cardFor = (e) => {
    let c = cache.get(e.domId);
    if (!c) { c = renderCard(e); cache.set(e.domId, c); }
    return c;
  };
  return {
    loading() {
      container.replaceChildren(el('p', { class: 'status', role: 'status', text: content.loading }));
    },
    render(entries) {
      if (!entries.length) {
        container.replaceChildren(el('div', { class: 'empty', dataset: { testid: 'empty-state' } }, [
          el('p', { text: content.empty }),
          el('button', { type: 'button', class: 'btn', 'data-action': 'clear-empty', text: content.clear }),
        ]));
        container.querySelector('[data-action="clear-empty"]').addEventListener('click', onClear);
        return;
      }
      container.replaceChildren(...entries.map(cardFor));
    },
    error(fileName) {
      const retry = el('button', { type: 'button', class: 'btn', text: content.retry });
      retry.addEventListener('click', onRetry);
      container.replaceChildren(el('div', { class: 'error-panel', role: 'alert', dataset: { testid: 'load-error' } }, [
        el('p', { class: 'error-panel__title', text: `${content.errorTitle} ${fileName}` }),
        el('p', { text: content.errorFileHint }),
        retry,
      ]));
    },
  };
}
