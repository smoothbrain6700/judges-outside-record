# Judges Outside the Record

A static site listing documented cases where a federal judge or justice researched something outside the case record, or read something in the news, and then used it. Plain HTML, CSS and ES modules. No build step at runtime, no framework, no third-party requests.

Public URL (after publishing): https://smoothbrain6700.github.io/judges-outside-record/

## How the data flows

- Research files (never edited by this repo): `/workspace/research/judges_outside_record.json` and `judges_outside_record_sources.json` (set `DATA_SRC` to read them from somewhere else).
- `data-src/public-overrides.json` holds the reader-facing note for each entry id (and the J047 citation label). `data-src/source-kinds.json` maps each source URL to `academic` or `press`.
- `data-src/appointments.json` is documentation and source data: for each judge, the appointing president, the Federal Judicial Center (or Supreme Court) URL used to confirm it, and the party of each appointing president. The build copies it to `site/data/`. The charts do not read this file at runtime. Party colors and the president-to-party map used at runtime live in `site/js/config/party.config.js`, keyed by the `appointed_by` field already on each entry.
- `npm run build` writes the public copies to `site/data/` (same file names), writes `reports/notes-diff.md` and `reports/notes-diff.json` (original note next to public note for every entry, with automated caveat checks), then validates the result.
- `site/data/` is committed, so GitHub Pages needs nothing else.

## Update the data

1. Edit the research JSON files (or point `DATA_SRC` at new ones).
2. For a new entry, add its reader-facing note to `data-src/public-overrides.json` (otherwise the original note is used and the build prints a check line). For a new source, add its URL and kind to `data-src/source-kinds.json`.
3. `npm run build`, commit, push. Counts on the site come from the data; nothing is hard-coded.

## Commands

| Command | What it does |
|---|---|
| `npm install` | dev dependencies only (Playwright, axe) |
| `npm run build` | public data copy, notes report, validation |
| `npm test` | unit tests (`node --test`), no browser |
| `node scripts/compute-expectations.mjs` | independent oracle -> `tests/expected.snapshot.json` |
| `npx playwright install chromium` then `npm run e2e` | browser tests (desktop 1280x800, mobile 390x844) against `scripts/serve.mjs` under `/judges-outside-record/` |
| `BASE_PATH=/judges-outside-record/ npm run serve` | local server with the Pages subpath (open `http://localhost:4173/judges-outside-record/`) |
| `node scripts/validate-data.mjs [--strict] [entries.json [sources.json]]` | validator; `--strict` fails on warnings |
| `scripts/check-links.sh urls.txt` | quick link pass (curl) |
| `node scripts/scan-secrets.mjs` | secret and account-name scan over tree and history |

## Charts

The home page has two charts, built from the entries file at runtime (they cover the whole collection, not the current filters):

- A horizontal bar chart of **entries per judge**, colored by the appointing president's party (blue Democratic, red Republican, gray if the party cannot be determined).
- A donut of **left-leaning vs right-leaning** that counts **entries**, not distinct judges. The caption is: "Lean is based on the appointing president's party."

A judge later elevated by a different president is counted by the appointer of the court named on that entry.

## Add a card field (config only)

Add the field to an entry in the JSON, then add one entry to `cardFields` in `site/js/config/fields.config.js`:

```js
{ key: 'docket_note', label: 'Docket note', kind: 'text' }
```

Kinds: `text`, `quote`, `links`, `badge`, `notes`, `chips` (see `RENDERERS` in `site/js/ui/card.js`). Labels, court rules, president order, confidence levels, flags, sort options and site copy all live in `site/js/config/`.

## Layout

`site/js/core` is pure (no DOM, no config import), `site/js/ui` renders, `site/js/config` is data only, and `main.js` / `further-reading-main.js` wire them together.

## Security notes

All data text is inserted with `textContent`; link URLs are validated before use. The page carries a CSP meta tag (`default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'`). `frame-ancestors` is left out of the meta tag because browsers ignore it there and log a console error.
