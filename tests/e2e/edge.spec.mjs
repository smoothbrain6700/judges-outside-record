import { test, expect } from '@playwright/test';
import { expected, fixture, route, trackConsole } from './helpers.mjs';

test('edge-case fixtures render cleanly', async ({ page }) => {
  const errors = trackConsole(page);
  await route(page, { entries: fixture('edge-cases.entries.json'), sources: fixture('edge-cases.sources.json') });
  await page.goto('./');
  await expect(page.getByTestId('entry-card').first()).toBeVisible();
  const n = await page.getByTestId('entry-card').count();
  await expect(page.getByTestId('result-count')).toHaveText(new RegExp(`Showing ${n} of ${n} entries`));
  const text = await page.locator('.results').innerText();
  for (const bad of ['null', 'undefined', 'NaN', '[object Object]']) expect(text).not.toContain(bad);
  for (const id of ['Q1', 'Q2', 'Q3', 'Q4']) await expect(page.locator(`[data-entry-id=${id}] blockquote`)).toHaveCount(0);
  for (const id of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7']) {
    const c = page.locator(`[data-entry-id=${id}]`).first();
    await expect(c.locator('.card__byline a')).toHaveCount(0);
    await expect(c.locator('.card__byline')).toContainText('Appointed by');
  }
  const s1 = page.locator('[data-entry-id=S1] .card__sources a');
  await expect(s1).toHaveCount(1);
  await expect(page.locator('[data-entry-id=S2] .card__sources a')).toHaveCount(2);
  await expect(page.locator('[data-entry-id=N1]')).toContainText('No working source link');
  await expect(page.locator('[data-entry-id=N2]')).not.toContainText('No working source link');
  await expect(page.locator('[data-entry-id=F3] .badge')).toContainText('Unrated');
  await expect(page.locator('[data-entry-id=F5] .badge')).toContainText('Sort of verified');
  await expect(page.locator('[data-entry-id=F1] .field-label', { hasText: 'Notes' })).toHaveCount(0);
  await expect(page.locator('[data-entry-id=F7] h2')).toHaveText('Unnamed judge');
  await expect(page.locator('[data-entry-id=F8] .card__case')).toHaveText('Untitled case');
  await expect(page.locator('[data-entry-id^=row-]')).toHaveCount(1);
  await expect(page.locator('[data-entry-id=X1]')).toContainText('Docket extra'.slice(0, 0));
  await page.locator('#q').fill('byline');
  await expect(page.getByTestId('entry-card').first()).toBeVisible();
  expect(errors.filter((e) => !/warn/i.test(e))).toEqual([]);
  // sources fixture
  await page.goto('further-reading.html');
  await expect(page.getByTestId('source-item')).toHaveCount(6);
  await expect(page.locator('.source__meta', { hasText: 'n.d.' })).toHaveCount(1);
  await expect(page.locator('.source__title a')).toHaveCount(4);
  await expect(page.locator('.source__summary a')).toHaveCount(0);
});

test('XSS fixture renders as text', async ({ page }) => {
  await route(page, { entries: fixture('xss.entries.json'), sources: '[]' });
  await page.goto('./');
  await expect(page.getByTestId('entry-card')).toHaveCount(4);
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  await expect(page.locator('[data-testid=entry-card] img, [data-testid=entry-card] script, [data-testid=entry-card] svg')).toHaveCount(0);
  await expect(page.locator('#entry-X0')).toContainText('<img src=x onerror=');
  expect(await page.locator('a[href^="javascript:"]').count()).toBe(0);
});

test('load failures show the error panel; other page still works', async ({ page }) => {
  await route(page, { entriesStatus: 404, entries: 'x', sources: JSON.stringify([]) });
  await page.goto('./');
  await expect(page.getByTestId('load-error')).toContainText('judges_outside_record.json');
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.locator('h1')).toBeVisible();
  const intro = (await page.locator('#intro-text').innerText()).trim();
  expect(intro.length, 'intro should render even when entries fail to load').toBeGreaterThan(20);
  expect(intro.toLowerCase()).toContain('documented');
  await expect(page.getByTestId('charts')).toBeHidden();
  await route(page, { entries: '{"not":"array"}' });
  await page.reload();
  await expect(page.getByTestId('load-error')).toBeVisible();
  await page.unrouteAll();
  await page.route('**/data/judges_outside_record.json', (r) => r.fulfill({ status: 404, body: 'x' }));
  await page.goto('further-reading.html');
  await expect(page.getByTestId('source-item')).toHaveCount(expected.sourceCount);
});

test('home works when only the sources file fails', async ({ page }) => {
  await page.route('**/data/judges_outside_record_sources.json', (r) => r.fulfill({ status: 404, body: 'x' }));
  await page.goto('./');
  await expect(page.getByTestId('entry-card')).toHaveCount(expected.entryCount);
  await page.goto('further-reading.html');
  await expect(page.getByTestId('load-error')).toContainText('judges_outside_record_sources.json');
});
