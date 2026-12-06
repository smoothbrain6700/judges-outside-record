// Composition root for the Further Reading page.
import config from './config/site.config.js';
import { loadJson } from './data/load.js';
import { normalizeSources, sortSources } from './core/normalize.js';
import { fillTokens } from './core/text.js';
import { applyContent, el } from './ui/dom.js';
import { renderFurtherReading } from './ui/further-reading.js';

const content = config.content;
const further = content.further;
const $ = (id) => document.getElementById(id);

async function start() {
  applyContent(document, { ...content, ...Object.fromEntries(Object.entries(further).filter(([, v]) => typeof v === 'string').map(([k, v]) => [`further_${k}`, v])) });
  document.title = content.pageTitleFurther;
  const list = $('sources');
  list.replaceChildren(el('p', { class: 'status', role: 'status', text: content.loading }));
  const res = await loadJson(config.files.sources);
  if (!res.ok || !Array.isArray(res.data)) {
    const retry = el('button', { type: 'button', class: 'btn', text: content.retry });
    retry.addEventListener('click', () => location.reload());
    list.replaceChildren(el('div', { class: 'error-panel', role: 'alert', dataset: { testid: 'load-error' } }, [
      el('p', { class: 'error-panel__title', text: `${content.errorTitle} ${config.files.sources.split('/').pop()}` }),
      el('p', { text: content.errorFileHint }),
      retry,
    ]));
    return;
  }
  const { sources } = normalizeSources(res.data, config);
  $('source-count').textContent = fillTokens(further.countTemplate, { sourceCount: sources.length });
  renderFurtherReading(list, sortSources(sources), further);
}

start();
