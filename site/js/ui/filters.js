// Filter panel built generically from derived facets. Reports changes through onChange(patch).
import { el } from './dom.js';

export function createFilters(container, facets, { content, onChange }) {
  const checkboxes = new Map(); // `${param}` -> [input]
  const groupBoxes = []; // [{input, param, values}]
  const selects = new Map(); // `${param}from|to` -> select
  let uid = 0;
  const nextId = (p) => `${p}-${++uid}`;

  function optionLabel(facet, o) {
    const id = nextId(`f-${facet.param}`);
    const input = el('input', { type: 'checkbox', id, value: o.value, dataset: { param: facet.param } });
    input.addEventListener('change', () => {
      const selected = (checkboxes.get(facet.param) || []).filter((i) => i.checked).map((i) => i.value);
      onChange({ [facet.param]: selected });
    });
    if (!checkboxes.has(facet.param)) checkboxes.set(facet.param, []);
    checkboxes.get(facet.param).push(input);
    return el('li', {}, [el('label', { class: 'check', for: id }, [input, el('span', { class: 'check__text' }, [o.label, ' ', el('span', { class: 'count', text: `(${o.count})` })])])]);
  }

  function checkboxFacet(facet) {
    const body = el('div', { class: 'facet__body' });
    if (facet.groups) {
      for (const g of facet.groups) {
        const gid = nextId('g');
        const gInput = el('input', { type: 'checkbox', id: gid, dataset: { group: g.id, param: facet.param } });
        const values = g.values;
        gInput.addEventListener('change', () => {
          const current = new Set((checkboxes.get(facet.param) || []).filter((i) => i.checked).map((i) => i.value));
          for (const v of values) (gInput.checked ? current.add(v) : current.delete(v));
          onChange({ [facet.param]: [...current] });
        });
        groupBoxes.push({ input: gInput, param: facet.param, values });
        const opts = facet.options.filter((o) => o.groupId === g.id);
        body.append(el('div', { class: 'facet-group', dataset: { group: g.id } }, [
          el('label', { class: 'check check--group', for: gid }, [gInput, el('span', { class: 'check__text', text: g.label }), el('span', { class: 'sr-only', text: ` (${content.groupSelectAll})` })]),
          el('ul', { class: 'check-list' }, opts.map((o) => optionLabel(facet, o))),
        ]));
      }
    } else {
      body.append(el('ul', { class: 'check-list' }, facet.options.map((o) => optionLabel(facet, o))));
    }
    return body;
  }

  function rangeFacet(facet) {
    const mk = (suffix, labelText) => {
      const id = nextId(`y-${suffix}`);
      const sel = el('select', { id, class: 'select', dataset: { param: `${facet.param}${suffix}` } }, [
        el('option', { value: '', text: facet.anyLabel }),
        ...facet.values.map((y) => el('option', { value: String(y), text: String(y) })),
      ]);
      sel.addEventListener('change', () => onChange({ [`${facet.param}${suffix}`]: sel.value === '' ? null : Number(sel.value) }));
      selects.set(`${facet.param}${suffix}`, sel);
      return el('div', { class: 'field' }, [el('label', { for: id, text: labelText }), sel]);
    };
    return el('div', { class: 'facet__body facet__body--range' }, [mk('from', facet.fromLabel), mk('to', facet.toLabel)]);
  }

  const nodes = facets.facets.map((facet) => {
    const body = facet.type === 'range' ? rangeFacet(facet) : checkboxFacet(facet);
    const summaryId = nextId('facet');
    body.setAttribute('role', 'group');
    body.setAttribute('aria-labelledby', summaryId);
    return el('details', { class: 'facet', open: facet.collapsed ? null : true, dataset: { facet: facet.id } }, [el('summary', { id: summaryId, text: facet.label }), body]);
  });
  container.replaceChildren(...nodes);

  return {
    setState(state) {
      for (const [param, inputs] of checkboxes) {
        const sel = new Set(state[param] || []);
        for (const i of inputs) i.checked = sel.has(i.value);
      }
      for (const g of groupBoxes) {
        const sel = new Set(state[g.param] || []);
        const n = g.values.filter((v) => sel.has(v)).length;
        g.input.checked = n > 0 && n === g.values.length;
        g.input.indeterminate = n > 0 && n < g.values.length;
      }
      for (const [key, sel] of selects) sel.value = state[key] === null || state[key] === undefined ? '' : String(state[key]);
    },
  };
}
