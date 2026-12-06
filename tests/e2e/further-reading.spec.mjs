import { test, expect } from '@playwright/test';
import { expected, trackConsole } from './helpers.mjs';

test('Further Reading: count, Academic/Press split, order, links', async ({ page }) => {
  const errors = trackConsole(page);
  await page.goto('further-reading.html');
  await expect(page.getByTestId('source-item')).toHaveCount(expected.sourceCount);
  await expect(page.locator('h1')).toContainText(`${expected.sourceCount} sources`);
  const groups = await page.locator('.source-group').evaluateAll((g) => g.map((x) => [x.dataset.kind, x.querySelectorAll('li.source').length, x.querySelector('h2').textContent]));
  expect(groups.map((g) => g[0])).toEqual(['academic', 'press']);
  expect(groups[0][2]).toBe(`Academic (${expected.sourceKinds.academic})`);
  expect(groups[1][2]).toBe(`Press (${expected.sourceKinds.press})`);
  const links = await page.locator('.source__title a').evaluateAll((a) => a.map((x) => [x.getAttribute('href'), x.target, x.rel]));
  expect(links.length).toBe(expected.sourceAnchors);
  for (const [h, t, r] of links) { expect(h).toMatch(/^https?:\/\//); expect(t).toBe('_blank'); expect(r).toContain('noopener'); }
  // year-descending within each group, undated last
  const years = await page.locator('.source-group').evaluateAll((gs) => gs.map((g) => [...g.querySelectorAll('.source__meta')].map((m) => m.textContent.split(', ').pop())));
  for (const ys of years) { const nums = ys.map((y) => (y === 'n.d.' ? -1 : Number(y))); expect(nums).toEqual([...nums].sort((a, b) => b - a)); }
  await expect(page.getByRole('link', { name: 'Back to cases' })).toBeVisible();
  await expect(page.locator('.source__summary a')).toHaveCount(0);
  expect(errors).toEqual([]);
});
