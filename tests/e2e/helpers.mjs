import fs from 'node:fs';
export const expected = JSON.parse(fs.readFileSync(new URL('../expected.snapshot.json', import.meta.url), 'utf8'));
export const entriesJson = JSON.parse(fs.readFileSync(new URL('../../site/data/judges_outside_record.json', import.meta.url), 'utf8'));
export const fixture = (name) => fs.readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8');

export function trackConsole(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  return errors;
}
export const cardIds = (page) => page.locator('[data-testid=entry-card]').evaluateAll((els) => els.map((e) => e.dataset.entryId));

export function queryFor(params) {
  const parts = [];
  for (const [k, v] of Object.entries(params)) {
    if (k === 'q') parts.push(`q=${encodeURIComponent(v)}`);
    else if (Array.isArray(v)) parts.push(`${k}=${v.join(',')}`);
    else if (k === 'yfrom' || k === 'yto') parts.push(`${k}=${v}`);
    else if (k === 'sort') parts.push(`sort=${v}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

export async function route(page, { entries, sources, entriesStatus, sourcesStatus }) {
  await page.route('**/data/judges_outside_record.json', (r) => (entriesStatus ? r.fulfill({ status: entriesStatus, body: entries ?? 'nope' }) : r.fulfill({ status: 200, contentType: 'application/json', body: entries })));
  await page.route('**/data/judges_outside_record_sources.json', (r) => (sourcesStatus ? r.fulfill({ status: sourcesStatus, body: sources ?? 'nope' }) : r.fulfill({ status: 200, contentType: 'application/json', body: sources })));
}
