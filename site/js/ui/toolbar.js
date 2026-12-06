// Toolbar: search (debounced), sort, count, Filters toggle, Clear.
import { el } from './dom.js';
import { fillTokens } from '../core/text.js';

export function createToolbar(container, { content, sortOptions, panel, onChange, onClear, debounceMs = 150 }) {
  const search = el('input', { type: 'search', id: 'q', class: 'input', placeholder: content.searchPlaceholder, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search' });
  const sort = el('select', { id: 'sort', class: 'select' }, sortOptions.map((o) => el('option', { value: o.id, text: o.label })));
  const filtersBtn = el('button', { type: 'button', class: 'btn btn--filters', 'aria-expanded': 'false', 'aria-controls': panel.id, dataset: { testid: 'filters-toggle' } });
  const clearBtn = el('button', { type: 'button', class: 'btn btn--clear', dataset: { testid: 'clear-filters' }, text: content.clear });
  const count = el('p', { class: 'count-line', 'aria-live': 'polite', dataset: { testid: 'result-count' } });
  let activeCount = 0;
  const paintFilters = () => { filtersBtn.textContent = activeCount ? `${content.filtersButton} (${activeCount})` : content.filtersButton; };
  paintFilters();

  container.replaceChildren(
    el('div', { class: 'toolbar__row toolbar__row--search' }, [el('label', { for: 'q', class: 'sr-only', text: content.searchLabel }), search]),
    el('div', { class: 'toolbar__row toolbar__row--controls' }, [
      filtersBtn,
      el('div', { class: 'toolbar__sort' }, [el('label', { for: 'sort', class: 'sr-only', text: content.sortLabel }), sort]),
      clearBtn,
    ]),
    count,
  );

  let timer = null;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => onChange({ q: search.value }, { replace: true }), debounceMs);
  });
  sort.addEventListener('change', () => onChange({ sort: sort.value }));
  clearBtn.addEventListener('click', () => { clearTimeout(timer); onClear(); });
  filtersBtn.addEventListener('click', () => {
    const open = filtersBtn.getAttribute('aria-expanded') !== 'true';
    filtersBtn.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('is-open', open);
  });

  return {
    setState(state, { activeFilters, isDefault }) {
      if (search.value !== state.q) search.value = state.q;
      sort.value = state.sort;
      activeCount = activeFilters;
      paintFilters();
      clearBtn.disabled = isDefault;
    },
    setCount(shown, total) {
      count.textContent = fillTokens(content.countTemplate, { shown, total });
    },
  };
}
