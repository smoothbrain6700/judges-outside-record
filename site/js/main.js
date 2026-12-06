// Composition root for the home page.
import config from './config/site.config.js';
import { loadJson } from './data/load.js';
import { normalizeEntries, normalizeSources, summarizeWarnings } from './core/normalize.js';
import { applyQuery, deriveFacets } from './core/engine.js';
import { aggregateJudgeBars, aggregateLean } from './core/charts.js';
import { defaultState, parseState, sanitizeState, serializeState } from './core/urlstate.js';
import { fillTokens } from './core/text.js';
import { applyContent } from './ui/dom.js';
import { renderCard } from './ui/card.js';
import { createResults } from './ui/results.js';
import { createFilters } from './ui/filters.js';
import { createToolbar } from './ui/toolbar.js';
import { renderLegend } from './ui/legend.js';
import { renderCharts } from './ui/charts.js';

const content = config.content;
const $ = (id) => document.getElementById(id);
const fileLabel = (path) => path.split('/').pop();

function logWarnings(warnings) {
  const loud = warnings.filter((w) => w.level === 'warn');
  if (!loud.length) return;
  const summary = summarizeWarnings(loud);
  console.warn('Data warnings', Object.fromEntries(Object.entries(summary).map(([code, v]) => [code, `${v.count} (${v.ids.join(', ')})`])));
}

async function start() {
  applyContent(document, content);
  document.title = content.pageTitleHome;
  renderLegend($('legend'), config);
  const fillIntro = (counts = {}) => {
    $('intro-text').textContent = fillTokens(content.introText, { entryCount: counts.entryCount ?? '', sourceCount: counts.sourceCount ?? '' });
  };
  fillIntro();
  const results = createResults($('results'), {
    renderCard: (e) => renderCard(e, config),
    content,
    onClear: () => api.clear(),
    onRetry: () => { location.reload(); },
  });
  const api = { clear() {} };
  results.loading();

  const wantsSources = content.introText.includes('{sourceCount}');
  const [entriesRes, sourcesRes] = await Promise.all([loadJson(config.files.entries), wantsSources ? loadJson(config.files.sources) : Promise.resolve(null)]);
  if (!entriesRes.ok || !Array.isArray(entriesRes.data)) {
    results.error(fileLabel(config.files.entries));
    const charts = $('charts');
    if (charts) { charts.replaceChildren(); charts.hidden = true; }
    return;
  }
  const { entries, warnings } = normalizeEntries(entriesRes.data, config);
  logWarnings(warnings);
  const sourceCount = sourcesRes?.ok && Array.isArray(sourcesRes.data) ? normalizeSources(sourcesRes.data, config).sources.length : '';
  fillIntro({ entryCount: entries.length, sourceCount });
  const charts = $('charts');
  if (charts) renderCharts(charts, { bars: aggregateJudgeBars(entries, config.party), lean: aggregateLean(entries, config.party), config });

  const facets = deriveFacets(entries, config);
  const defaults = defaultState(config);
  let state = parseState(location.search, facets, config);

  const filters = createFilters($('filter-panel'), facets, { content, onChange: (patch) => apply({ ...state, ...patch }, 'push') });
  const toolbar = createToolbar($('toolbar'), {
    content, sortOptions: facets.sortOptions, panel: $('filter-panel'),
    onChange: (patch, opts) => apply({ ...state, ...patch }, opts?.replace ? 'replace' : 'push'),
    onClear: () => apply(defaults, 'push'),
  });
  api.clear = () => apply(defaults, 'push');

  function activeFilters(s) {
    return config.facets.definitions.filter((d) => (d.type === 'checkbox' ? s[d.param].length > 0 : s[`${d.param}from`] !== null || s[`${d.param}to`] !== null)).length;
  }

  function apply(next, mode) {
    state = sanitizeState(next, facets, config);
    const list = applyQuery(entries, state, config);
    results.render(list);
    const search = serializeState(state, defaults);
    toolbar.setState(state, { activeFilters: activeFilters(state), isDefault: search === '' });
    toolbar.setCount(list.length, entries.length);
    filters.setState(state);
    if (mode !== 'none') {
      const url = `${location.pathname}${search ? `?${search}` : ''}${location.hash}`;
      const current = `${location.pathname}${location.search}${location.hash}`;
      if (url !== current) history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', url);
    }
  }

  apply(state, 'replace');
  window.addEventListener('popstate', () => apply(parseState(location.search, facets, config), 'none'));
  if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
}

start();
