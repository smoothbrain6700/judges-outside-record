import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText, slugify, isBlank, asText, isValidHttpUrl, domainLabel, ordinal } from '../../site/js/core/text.js';

test('normalizeText lowercases, strips diacritics, collapses spaces', () => {
  assert.equal(normalizeText('  Café   RÉSUMÉ '), 'cafe resume');
  assert.equal(normalizeText(null), '');
});
test('slugify', () => {
  assert.equal(slugify('George H. W. Bush'), 'george-h-w-bush');
  assert.equal(slugify('John G. Roberts Jr.'), 'john-g-roberts-jr');
});
test('isBlank', () => {
  for (const v of [undefined, null, '', '  ', NaN, []]) assert.equal(isBlank(v), true);
  for (const v of [0, 'a', [1], {}]) assert.equal(isBlank(v), false);
});
test('asText', () => {
  assert.equal(asText('  x '), 'x');
  assert.equal(asText(5), '5');
  assert.equal(asText(true), 'true');
  assert.equal(asText({}), null);
  assert.equal(asText([]), null);
  assert.equal(asText('   '), null);
  assert.equal(asText(NaN), null);
});
test('isValidHttpUrl', () => {
  assert.equal(isValidHttpUrl('https://a.test/x'), true);
  assert.equal(isValidHttpUrl('http://a.test'), true);
  for (const v of ['javascript:alert(1)', 'ftp://x.test/a', '//evil.example/x', 'not a url', 'mailto:a@b.c', '', null, 42, 'https://']) assert.equal(isValidHttpUrl(v), false, String(v));
});
test('domainLabel and ordinal', () => {
  assert.equal(domainLabel('https://www.supremecourt.gov/a'), 'supremecourt.gov');
  assert.equal(domainLabel('nope'), '');
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21].map(ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st']);
});
