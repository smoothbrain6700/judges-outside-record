import { test, expect } from '@playwright/test';
import { expected, entriesJson, trackConsole, cardIds, queryFor } from './helpers.mjs';

test('renders every entry, default order, no console errors', async ({ page }) => {
  const errors = trackConsole(page);
  await page.goto('./');
  await expect(page.getByTestId('entry-card')).toHaveCount(expected.entryCount);
  await expect(page.getByTestId('result-count')).toHaveText(`Showing ${expected.entryCount} of ${expected.entryCount} entries`);
  expect(await cardIds(page)).toEqual(expected.idsDefaultOrder);
  expect(new Set(await cardIds(page)).size).toBe(expected.entryCount);
  expect(errors).toEqual([]);
});

test('subtitle, h1, single h1, landmarks, lang', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.site-subtitle')).toHaveText('When federal judges did their own research or cited the news');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Judges Outside the Record');
  for (const sel of ['header', 'nav', 'main', 'footer']) await expect(page.locator(sel).first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const words = (await page.locator('#intro-text').innerText()).split(/\s+/).length;
  expect(words).toBeLessThanOrEqual(80);
  await page.locator('#legend > summary').click();
  for (const t of ['Verified', 'Partially verified', 'Uncertain', 'Unrated', 'Amicus-based fact']) await expect(page.locator('#legend')).toContainText(t);
});

test('every oracle scenario (URL state) shows the expected cards in order', async ({ page }) => {
  for (const s of expected.scenarios) {
    await page.goto(`./${queryFor(s.params)}`);
    await expect(page.getByTestId('result-count')).toHaveText(new RegExp(`Showing ${s.ids.length} of`));
    expect(await cardIds(page), s.name).toEqual(s.ids);
  }
});

test('card content: order, notes visible and equal to data, flags', async ({ page }) => {
  await page.goto('./');
  const cards = page.getByTestId('entry-card');
  const info = await cards.evaluateAll((els) => els.map((c) => {
    const kids = [...c.children].map((k) => k.className || k.tagName);
    const notes = c.querySelector('.notes-text');
    let hidden = false;
    for (let n = notes; n && n !== c; n = n.parentElement) if (n.tagName === 'DETAILS' || n.hidden || n.getAttribute('aria-hidden')) hidden = true;
    const r = notes.getBoundingClientRect();
    return { id: c.dataset.entryId, kids, notes: notes.textContent, hidden, w: r.width, h: r.height, flagged: c.dataset.flagged || '', hasFlag: !!c.querySelector('.flag-strip'), quote: !!c.querySelector('blockquote'), h2: c.querySelector('h2')?.nextElementSibling?.className, links: [...c.querySelectorAll('a')].map((a) => [a.getAttribute('href'), a.target, a.rel, a.textContent.trim()]) };
  }));
  const byId = Object.fromEntries(entriesJson.map((e) => [e.id, e]));
  let anchors = 0;
  for (const c of info) {
    expect(c.notes, c.id).toBe(byId[c.id].notes);
    expect(c.hidden && c.id).toBeFalsy();
    expect(c.w * c.h, c.id).toBeGreaterThan(0);
    expect(c.h2, c.id).toContain('card__byline');
    expect(c.quote, c.id).toBe(!!byId[c.id].quote);
    expect(c.hasFlag, c.id).toBe(expected.flaggedIds.includes(c.id));
    for (const [href, target, rel, text] of c.links) { anchors++; expect(href).toMatch(/^https?:\/\//); expect(target).toBe('_blank'); expect(rel).toContain('noopener'); expect(text.length).toBeGreaterThan(0); }
    const e = byId[c.id];
    expect(c.links[0][0], c.id).toBe(e.appointed_by_source_url);
    expect(c.links[1][0], c.id).toBe(e.primary_source_url);
  }
  expect(anchors).toBe(expected.cardAnchors);
  expect(info.filter((c) => c.flagged).map((c) => c.id).sort()).toEqual(expected.flaggedIds);
  const j43 = info.find((c) => c.id === 'J043');
  expect(j43.flagged).toContain('uncertain');
  // J047 label
  await expect(page.locator('#entry-J047')).toContainText('Argued Dec 2, 2026, not yet decided.');
  // no research-log phrasing
  const text = await page.locator('.results').innerText();
  expect(text).not.toMatch(/curl did not|I did not determine|I did not check/);
});

test('UI: filters, search, sort, clear, back', async ({ page }) => {
  await page.goto('./');
  if (await page.getByTestId('filters-toggle').isVisible()) await page.getByTestId('filters-toggle').click();
  const clear = page.getByTestId('clear-filters');
  await expect(clear).toBeDisabled();
  await page.locator('input[data-param=court][value=scotus]').check();
  await expect(page.getByTestId('result-count')).toHaveText(/Showing 43 of/);
  await expect(page).toHaveURL(/court=scotus/);
  await page.locator('input[data-param=conf][value=uncertain]').check();
  await expect(page.getByTestId('result-count')).toHaveText(/Showing 0 of/);
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('result-count')).toHaveText(/Showing 43 of/);
  await page.goBack();
  await expect(page.getByTestId('result-count')).toHaveText(/Showing 50 of/);
  await page.locator('#q').fill('wikipedia');
  await expect(page.getByTestId('result-count')).toHaveText(/Showing 2 of/);
  await expect(page).toHaveURL(/q=wikipedia/);
  await page.locator('#sort').selectOption('judge-desc');
  expect((await cardIds(page))[0]).toBe('J040');
  await clear.click();
  await expect(page.getByTestId('result-count')).toHaveText(/Showing 50 of/);
  await expect(page.locator('#q')).toHaveValue('');
  expect(new URL(page.url()).search).toBe('');
  // group select-all
  await page.locator('input[data-group=appeals]').check();
  await expect(page.getByTestId('result-count')).toHaveText(/Showing 5 of/);
  // year selects
  await clear.click();
  await page.locator('select[data-param=yfrom]').selectOption('2013');
  await page.locator('select[data-param=yto]').selectOption('2007');
  await expect(page.getByTestId('result-count')).toHaveText(/Showing 24 of/);
  // bad url state is canonicalized
  await page.goto('./?court=zzz&sort=nonsense&yfrom=abc');
  await expect(page.getByTestId('entry-card')).toHaveCount(50);
  expect(new URL(page.url()).search).toBe('');
});
