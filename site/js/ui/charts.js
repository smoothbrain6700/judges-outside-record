// Inline SVG charts. Text is only ever inserted with textContent / createTextNode.
// No style="" attributes (CSP forbids inline CSS); fills use stylesheet classes.
import { el } from './dom.js';

const SVG = 'http://www.w3.org/2000/svg';

function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'text') node.append(document.createTextNode(String(v)));
    else if (k === 'class') node.setAttribute('class', v);
    else node.setAttribute(k, String(v));
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

function partyClass(party, partyConfig, mixedClass) {
  if (party === 'mixed') return partyConfig.mixedClass || mixedClass || 'chart-fill--undetermined';
  return partyConfig.parties[party]?.colorClass || partyConfig.parties.undetermined.colorClass;
}

function partyLabel(party, partyConfig) {
  return partyConfig.parties[party]?.label || partyConfig.parties.undetermined.label;
}

function polar(cx, cy, r, angle) {
  return [cx + r * Math.cos(angle - Math.PI / 2), cy + r * Math.sin(angle - Math.PI / 2)];
}

function donutPath(cx, cy, r, inner, start, end) {
  const span = end - start;
  if (span <= 0) return '';
  if (span >= 2 * Math.PI - 1e-6) {
    const [x1, y1] = polar(cx, cy, r, 0);
    const [x2, y2] = polar(cx, cy, r, Math.PI);
    const [ix1, iy1] = polar(cx, cy, inner, 0);
    const [ix2, iy2] = polar(cx, cy, inner, Math.PI);
    return `M ${x1} ${y1} A ${r} ${r} 0 1 1 ${x2} ${y2} A ${r} ${r} 0 1 1 ${x1} ${y1} ` +
      `M ${ix1} ${iy1} A ${inner} ${inner} 0 1 0 ${ix2} ${iy2} A ${inner} ${inner} 0 1 0 ${ix1} ${iy1}`;
  }
  const large = span > Math.PI ? 1 : 0;
  const [x1, y1] = polar(cx, cy, r, start);
  const [x2, y2] = polar(cx, cy, r, end);
  const [x3, y3] = polar(cx, cy, inner, end);
  const [x4, y4] = polar(cx, cy, inner, start);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`;
}

function renderBarChart(rows, partyConfig, copy) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  const desc = el('p', { class: 'sr-only', text: `${copy.barDesc} ${rows.map((r) => `${r.label} ${r.count}`).join('; ')}.` });
  const list = el('ol', { class: 'bar-list', dataset: { testid: 'chart-bars-list' } }, rows.map((row) => {
    const track = svg('svg', { class: 'bar-track', viewBox: '0 0 100 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    if (row.party === 'mixed') {
      const order = ['democrat', 'republican', 'undetermined'].filter((p) => row.byParty[p]);
      let x = 0;
      for (const p of order) {
        const w = (row.byParty[p] / max) * 100;
        track.append(svg('rect', { class: `chart-bar ${partyClass(p, partyConfig)}`, x, y: 0, width: Math.max(w, 0.5), height: 10, rx: 2 }));
        x += w;
      }
    } else {
      track.append(svg('rect', { class: `chart-bar ${partyClass(row.party, partyConfig)}`, x: 0, y: 0, width: Math.max((row.count / max) * 100, 1), height: 10, rx: 2 }));
    }
    const party = row.party === 'mixed' ? 'more than one appointing party' : partyLabel(row.party, partyConfig);
    return el('li', { class: 'bar-row', dataset: { testid: 'chart-bar-row', party: row.party } }, [
      el('span', { class: 'bar-name', text: row.label }),
      el('span', { class: 'bar-count', text: String(row.count) }),
      track,
      el('span', { class: 'sr-only', text: `, ${row.count} ${row.count === 1 ? 'entry' : 'entries'}, ${party}` }),
    ]);
  }));
  return el('figure', { class: 'chart chart--bars', dataset: { testid: 'chart-bars' } }, [
    el('figcaption', { class: 'chart__title', id: 'chart-bars-caption', text: copy.barTitle }),
    desc,
    list,
  ]);
}

function renderLeanChart(lean, partyConfig, copy) {
  const cx = 100, cy = 100, r = 84, inner = 48;
  const titleId = 'chart-lean-title';
  const descId = 'chart-lean-desc';
  const parts = lean.slices.map((s) => `${partyConfig.parties[s.id]?.leanLabel || s.id} ${s.count} (${s.percent}%)`).join('; ');
  const desc = `${copy.leanDesc} ${parts}.`;
  const picture = svg('svg', {
    class: 'chart-svg chart-svg--lean',
    viewBox: '0 0 200 200',
    role: 'img',
    'aria-labelledby': `${titleId} ${descId}`,
    'data-testid': 'chart-lean-svg',
  }, [
    svg('title', { id: titleId, text: copy.leanTitle }),
    svg('desc', { id: descId, text: desc }),
  ]);
  let angle = 0;
  for (const slice of lean.slices) {
    const span = lean.total ? (slice.count / lean.total) * 2 * Math.PI : 0;
    const path = donutPath(cx, cy, r, inner, angle, angle + span);
    if (path) picture.append(svg('path', { class: `chart-slice ${partyClass(slice.id, partyConfig)}`, d: path }));
    angle += span;
  }
  const list = el('ul', { class: 'chart-lean-list' }, lean.slices.map((s) => {
    const name = partyConfig.parties[s.id]?.leanLabel || s.id;
    const party = partyConfig.parties[s.id]?.label || '';
    return el('li', { class: 'chart-lean-item', dataset: { party: s.id, testid: `lean-${s.id}` } }, [
      el('span', { class: `chart-swatch ${partyClass(s.id, partyConfig)}`, 'aria-hidden': 'true' }),
      el('span', { class: 'chart-lean-label', text: `${name} (${party}): ${s.count} (${s.percent}%)` }),
    ]);
  }));
  return el('figure', { class: 'chart chart--lean', dataset: { testid: 'chart-lean' } }, [
    el('figcaption', { class: 'chart__title', id: 'chart-lean-caption', text: copy.leanTitle }),
    el('p', { class: 'chart__unit', text: copy.leanUnit }),
    el('div', { class: 'chart-lean-body' }, [picture, list]),
    el('p', { class: 'chart__caption', text: copy.leanCaption }),
  ]);
}

function renderLegend(partyConfig, copy) {
  return el('ul', { class: 'chart-legend', dataset: { testid: 'chart-legend' }, 'aria-label': copy.legendTitle }, ['democrat', 'republican', 'undetermined'].map((id) => el('li', { class: 'chart-legend__item' }, [
    el('span', { class: `chart-swatch ${partyClass(id, partyConfig)}`, 'aria-hidden': 'true' }),
    el('span', { text: id === 'undetermined' ? copy.undeterminedLegend : partyLabel(id, partyConfig) }),
  ])));
}

export function renderCharts(container, { bars, lean, config }) {
  const copy = config.content.charts;
  const partyConfig = config.party;
  if (!bars.length) {
    container.replaceChildren();
    container.hidden = true;
    return;
  }
  container.hidden = false;
  container.replaceChildren(
    el('h2', { class: 'charts__heading', text: copy.heading }),
    renderBarChart(bars, partyConfig, copy),
    renderLegend(partyConfig, copy),
    renderLeanChart(lean, partyConfig, copy),
  );
}
