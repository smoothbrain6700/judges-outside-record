// The one place that names the site folder and the data source.
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SITE_DIR = path.join(ROOT, 'site');
export const DATA_SRC = process.env.DATA_SRC || '/workspace/research';
export const ENTRIES_FILE = 'judges_outside_record.json';
export const SOURCES_FILE = 'judges_outside_record_sources.json';
export const SITE_DATA = path.join(SITE_DIR, 'data');
export const DATA_SRC_DIR = path.join(ROOT, 'data-src'); // public overrides and source kinds
export const REPORTS_DIR = path.join(ROOT, 'reports');
