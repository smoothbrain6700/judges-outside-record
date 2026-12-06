import { test, expect } from '@playwright/test';
import { expected, trackConsole, fixture, route } from './helpers.mjs';
import { normalizeEntries } from '../../site/js/core/normalize.js';
import { aggregateJudgeBars, aggregateLean } from '../../site/js/core/charts.js';
import config from '../../site/js/config/site.config.js';
import { entriesJson } from './helpers.mjs';

const all = normalizeEntries(entriesJson, config).entries;
const bars = aggregateJudgeBars(all, config.party);
const lean = aggregateLean(all, config.party);

test('both charts render, match the data, and leave no console errors', async ({ page }) => {
  const errors = trackConsole(page);
  await page.goto('./');
  await expect(page.getByTestId('entry-card')).toHaveCount(expected.entryCount);
  const section = page.getByTestId('charts');
  await expect(section).toBeVisible();
  await expect(page.getByTestId('chart-bars')).toBeVisible();
  await expect(page.getByTestId('chart-lean')).toBeVisible();
  await expect(page.getByTestId('chart-bars-list')).toBeVisible();
  await expect(page.getByTestId('chart-lean-svg')).toBeVisible();

  const barRows = page.getByTestId('chart-bar-row');
  await expect(barRows).toHaveCount(bars.length);
  const labels = await page.locator('#charts .bar-name').evaluateAll((ns) => ns.map((n) => n.textContent));
  const counts = await page.locator('#charts .bar-count').evaluateAll((ns) => ns.map((n) => n.textContent));
  expect(labels).toEqual(bars.map((b) => b.label));
  expect(counts).toEqual(bars.map((b) => String(b.count)));
  // first bar is the most entries; last is the least
  expect(Number(counts[0])).toBeGreaterThanOrEqual(Number(counts[counts.length - 1]));

  const dem = lean.slices.find((s) => s.id === 'democrat');
  const rep = lean.slices.find((s) => s.id === 'republican');
  await expect(page.getByTestId('lean-democrat')).toContainText(String(dem.count));
  await expect(page.getByTestId('lean-democrat')).toContainText(`${dem.percent}%`);
  await expect(page.getByTestId('lean-republican')).toContainText(String(rep.count));
  await expect(page.getByTestId('lean-republican')).toContainText(`${rep.percent}%`);
  await expect(page.getByTestId('chart-lean')).toContainText("Lean is based on the appointing president's party.");
  await expect(page.getByTestId('chart-lean')).toContainText('Counts are entries, not distinct judges.');
  await expect(page.getByTestId('chart-legend')).toContainText('Party not determined');
  await expect(page.getByTestId('chart-legend')).toContainText('Democratic');
  await expect(page.getByTestId('chart-legend')).toContainText('Republican');

  // colors: first two bars (Breyer, Kennedy) are D then R
  const fills = await page.locator('#charts .chart-bar').evaluateAll((ns) => ns.map((n) => getComputedStyle(n).fill));
  expect(fills[0]).not.toBe(fills[1]);
  expect(fills.length).toBeGreaterThan(10);

  const fontSizes = await page.locator('.chart-legend__item, .chart__unit, .chart__caption').evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)));
  expect(fontSizes.length).toBeGreaterThan(0);
  expect(Math.min(...fontSizes), `font sizes ${fontSizes}`).toBeGreaterThanOrEqual(16);

  const align = await page.evaluate(() => {
    const chart = document.querySelector('.chart');
    const list = document.querySelector('.bar-list');
    const card = document.querySelector('[data-testid=entry-card]');
    const cs = getComputedStyle(chart);
    const ls = getComputedStyle(list);
    const c = chart.getBoundingClientRect();
    const k = card.getBoundingClientRect();
    return {
      figureMargin: { top: cs.marginTop, right: cs.marginRight, left: cs.marginLeft },
      listPaddingLeft: ls.paddingLeft,
      chartLeft: c.left, chartRight: c.right,
      cardLeft: k.left, cardRight: k.right,
      width: window.innerWidth,
    };
  });
  expect(parseFloat(align.figureMargin.left)).toBe(0);
  expect(parseFloat(align.figureMargin.right)).toBe(0);
  expect(parseFloat(align.figureMargin.top)).toBe(0);
  expect(parseFloat(align.listPaddingLeft)).toBe(0);
  // At 390 the chart boxes share the card column. On desktop the cards sit in the sidebar layout, so only the 40px gutters are checked there.
  if (align.width <= 400) {
    expect(Math.abs(align.chartLeft - align.cardLeft)).toBeLessThanOrEqual(1);
    expect(Math.abs(align.chartRight - align.cardRight)).toBeLessThanOrEqual(1);
  }

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('skip-to-results and entry anchors clear the sticky toolbar', async ({ page }, info) => {
  const errors = trackConsole(page);
  await page.goto('./');
  await expect(page.getByTestId('entry-card')).toHaveCount(expected.entryCount);
  const isMobile = info.project.name === 'mobile';

  const clearance = async (selector) => page.evaluate((sel) => {
    const toolbar = document.getElementById('toolbar');
    const target = document.querySelector(sel);
    const t = target.getBoundingClientRect();
    const bar = toolbar.getBoundingClientRect();
    const sticky = getComputedStyle(toolbar).position === 'sticky';
    const name = target.querySelector('h2') || target;
    const nr = name.getBoundingClientRect();
    return { sticky, toolbarBottom: bar.bottom, top: t.top, nameTop: nr.top, nameBottom: nr.bottom, vh: window.innerHeight };
  }, selector);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.locator('.skip-link').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  const skip = await clearance('#results');
  if (isMobile) expect(skip.sticky).toBe(true);
  expect(skip.top + 1).toBeGreaterThanOrEqual(skip.sticky ? skip.toolbarBottom : 0);
  const firstName = await page.locator('#results [data-testid=entry-card] h2').first().evaluate((n) => n.getBoundingClientRect());
  if (isMobile) expect(firstName.top + 1).toBeGreaterThanOrEqual(skip.toolbarBottom);
  expect(firstName.bottom).toBeLessThanOrEqual(skip.vh);

  await page.goto('./#entry-J047');
  await expect(page.locator('#entry-J047')).toBeVisible();
  await page.waitForTimeout(100);
  const deep = await clearance('#entry-J047');
  if (isMobile) expect(deep.nameTop + 1).toBeGreaterThanOrEqual(deep.toolbarBottom);
  expect(deep.nameBottom).toBeLessThanOrEqual(deep.vh);
  expect(await page.locator('#entry-J047 h2').innerText()).toBe('Sonia Sotomayor');
  expect(errors).toEqual([]);
});

test('charts stay hidden when the entries file fails', async ({ page }) => {
  await route(page, { entriesStatus: 404, entries: 'x', sources: '[]' });
  await page.goto('./');
  await expect(page.getByTestId('load-error')).toBeVisible();
  await expect(page.getByTestId('charts')).toBeHidden();
  const intro = (await page.locator('#intro-text').innerText()).trim();
  expect(intro.length).toBeGreaterThan(20);
});
