// Static server for site/. BASE_PATH=/judges-outside-record/ simulates the GitHub Pages subpath
// (requests outside the base path return 404, so any absolute path in the site shows up as a failure).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { SITE_DIR } from './paths.mjs';

const BASE = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const PORT = Number(process.env.PORT || 4173);
const ROOT = process.env.SITE_ROOT ? path.resolve(process.env.SITE_ROOT) : SITE_DIR;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let p = decodeURIComponent(url.pathname);
  if (BASE !== '/' && p === BASE.slice(0, -1)) { res.writeHead(301, { Location: BASE + url.search }); return res.end(); }
  if (!p.startsWith(BASE)) { res.writeHead(404); return res.end('Not found (outside base path)'); }
  let rel = p.slice(BASE.length);
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});
server.listen(PORT, () => console.log(`serving ${ROOT} at http://localhost:${PORT}${BASE}`));
