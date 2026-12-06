import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { expected, trackConsole } from './helpers.mjs';

const SHOTS = new URL('../../qa-screens/', import.meta.url).pathname;
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('layout, tap targets, screenshots', async ({ page }, info) => {
  const errors = trackConsole(page);
  fs.mkdirSync(SHOTS, { recursive: true });
  const tag = info.project.name;
  await page.goto('./');
  await expect(page.getByTestId('entry-card')).toHaveCount(expected.entryCount);
  expect(await noOverflow(page)).toBe(true);
  await page.screenshot({ path: `${SHOTS}${tag}-home.png` });
  const mobile = tag === 'mobile';
  if (mobile) {
    const btn = page.getByTestId('filters-toggle');
    await expect(page.locator('#filter-panel')).toBeHidden();
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#filter-panel')).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    await page.screenshot({ path: `${SHOTS}mobile-filters-open.png` });
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
  } else {
    const box = await page.locator('#filter-panel').boundingBox();
    expect(Math.round(box.width)).toBeGreaterThanOrEqual(298);
    expect(Math.round(box.width)).toBeLessThanOrEqual(302);
    const results = await page.locator('#results').boundingBox();
    expect(results.width).toBeLessThanOrEqual(760);
    await expect(page.getByTestId('filters-toggle')).toBeHidden();
    await page.locator('.facet[data-facet=judge] > summary').click();
    await expect(page.locator('input[data-param=judge]')).toHaveCount(expected.judgeCount);
    for (const i of await page.locator('input[data-param=judge]').all()) await expect(i).toBeVisible();
  }
  // tap targets and font sizes (mobile) over visible interactive elements
  if (mobile) await page.getByTestId('filters-toggle').click();
  const small = await page.evaluate(() => {
    const out = [];
    for (const n of document.querySelectorAll('a, button, input, select, summary, label.check')) {
      const r = n.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (n.classList.contains('skip-link') || n.closest('.sr-only')) continue;
      if (r.width < 43.5 || r.height < 43.5) out.push(`${n.tagName}.${n.className} ${Math.round(r.width)}x${Math.round(r.height)} ${n.textContent.trim().slice(0, 30)}`);
    }
    const fs = [...document.querySelectorAll('input[type=search], select')].map((n) => parseFloat(getComputedStyle(n).fontSize));
    return { out, minForm: Math.min(...fs), body: parseFloat(getComputedStyle(document.body).fontSize) };
  });
  expect(small.minForm).toBeGreaterThanOrEqual(16);
  expect(small.body).toBeGreaterThanOrEqual(16);
  if (mobile) await page.getByTestId('filters-toggle').click();
  expect(small.out, 'targets under 44px').toEqual([]);
  // flagged card and long-notes card
  await page.locator('#entry-J043').scrollIntoViewIfNeeded();
  await page.locator('#entry-J043').screenshot({ path: `${SHOTS}${tag}-flagged-J043.png` });
  await page.locator('#entry-J047').scrollIntoViewIfNeeded();
  expect(await noOverflow(page)).toBe(true);
  await page.locator('#entry-J047').screenshot({ path: `${SHOTS}${tag}-long-J047.png` });
  // sweep: no horizontal overflow after scrolling the page
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(await noOverflow(page)).toBe(true);
  // further reading
  await page.goto('further-reading.html');
  await expect(page.getByTestId('source-item')).toHaveCount(expected.sourceCount);
  expect(await noOverflow(page)).toBe(true);
  await page.screenshot({ path: `${SHOTS}${tag}-further-reading.png` });
  expect(errors).toEqual([]);
});
