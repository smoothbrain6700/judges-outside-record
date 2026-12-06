// Scan the working tree and full git history for secrets and account names.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './paths.mjs';

const PATTERNS = [/ghp_[A-Za-z0-9]{20,}/, /gho_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /AKIA[0-9A-Z]{16}/, /-----BEGIN [A-Z ]*PRIVATE/, /Bearer [A-Za-z0-9._-]{20,}/, /api[_-]?key\s*[:=]\s*['"][^'"]+/i, /password\s*=\s*\S+/i, /token\s*=\s*\S+/i, /secret\s*[:=]\s*['"][^'"]+/i];
const BANNED = [new RegExp(['mlei', 'tner0'].join(''), 'i')];
const SELF = 'scripts/scan-secrets.mjs';
const hits = [];
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });

const files = git('ls-files').split('\n').filter(Boolean);
for (const f of files) {
  if (f === SELF || !fs.existsSync(path.join(ROOT, f))) continue;
  if (/^(\.env|.*\/\.env)/.test(f)) hits.push(`${f}: .env file`);
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const re of [...PATTERNS, ...BANNED]) if (re.test(text)) hits.push(`${f}: matches ${re}`);
}
let history = '';
try { history = git('log', '-p', '--all', '--format=%H %ae %an', '--', '.', `:!${SELF}`); } catch { /* no commits yet */ }
for (const re of [...PATTERNS, ...BANNED]) if (re.test(history)) hits.push(`git history matches ${re}`);
const authors = (() => { try { return git('log', '--all', '--format=%ae').split('\n').filter(Boolean); } catch { return []; } })();
for (const a of new Set(authors)) if (!/noreply\.github\.com$/.test(a)) hits.push(`commit author email not noreply: ${a}`);
const remotes = git('remote', '-v');
if (/\/\/[^/@\s]+@/.test(remotes)) hits.push('git remote has embedded credentials');
if (hits.length) { console.error(hits.join('\n')); process.exit(1); }
console.log(`scan-secrets: clean (${files.length} files, history, ${new Set(authors).size} author address(es), remote)`);
