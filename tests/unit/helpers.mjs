import fs from 'node:fs';
import config from '../../site/js/config/site.config.js';
export { config };
export const readJson = (rel) => JSON.parse(fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8'));
export const real = JSON.parse(fs.readFileSync(new URL('../../site/data/judges_outside_record.json', import.meta.url), 'utf8'));
export const expected = readJson('expected.snapshot.json');
