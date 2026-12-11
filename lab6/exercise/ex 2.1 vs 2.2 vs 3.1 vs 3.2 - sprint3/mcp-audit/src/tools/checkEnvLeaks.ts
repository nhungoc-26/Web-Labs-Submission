import { readFile } from 'node:fs/promises';
import path from 'node:path';
import ignore, { type Ignore } from 'ignore';
import { lineOf, readTextSafe, walk } from '../fs.js';
import type { Finding } from './types.js';

interface SecretRule {
  id: string;
  severity: Finding['severity'];
  pattern: RegExp;
  message: string;
}

export const SECRET_RULES: readonly SecretRule[] = [
  { id: 'aws-access-key', severity: 'critical', pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, message: 'AWS/R2-style access key id hardcoded' },
  { id: 'private-key', severity: 'critical', pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g, message: 'PEM private key committed to source' },
  { id: 'stripe-live-key', severity: 'critical', pattern: /\bsk_live_[0-9a-zA-Z]{24,}\b/g, message: 'Stripe live secret key' },
  { id: 'github-token', severity: 'critical', pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g, message: 'GitHub token' },
  { id: 'slack-token', severity: 'critical', pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}/g, message: 'Slack token' },
  { id: 'cloudinary-url', severity: 'critical', pattern: /cloudinary:\/\/\d+:[A-Za-z0-9_-]+@/g, message: 'CLOUDINARY_URL with embedded API secret' },
  { id: 'google-api-key', severity: 'high', pattern: /\bAIza[0-9A-Za-z_-]{35}\b/g, message: 'Google/Firebase API key hardcoded – load it from VITE_* env instead' },
  { id: 'jwt', severity: 'high', pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, message: 'JWT literal in source' },
  {
    id: 'generic-secret-assignment',
    severity: 'high',
    pattern: /\b[A-Za-z_]*(?:api[_-]?key|secret|token|passwd|password)[A-Za-z_]*["']?\s*[:=]\s*["'`][A-Za-z0-9_\-/+=.]{16,}["'`]/gi,
    message: 'Secret-looking value assigned to a literal',
  },
  {
    id: 'vite-exposed-secret',
    severity: 'high',
    pattern: /\bVITE_[A-Z0-9_]*(?:SECRET|PRIVATE|PASSWORD)[A-Z0-9_]*\b/g,
    message: 'VITE_* variables are inlined into the client bundle – server secrets must not use this prefix',
  },
];

const SOURCE_EXT = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.yml', '.yaml', '.html', '.md', '.toml'];
const ENV_TEMPLATES = /\.env\.(example|sample|template|defaults)$/;

const mask = (s: string) => (s.length <= 8 ? '****' : `${s.slice(0, 4)}…${s.slice(-2)} (${s.length} chars)`);

async function loadIgnore(root: string, dir: string, cache: Map<string, Ignore | null>): Promise<{ dir: string; ig: Ignore }[]> {
  const chain: { dir: string; ig: Ignore }[] = [];
  let cur = dir;
  for (;;) {
    if (!cache.has(cur)) {
      try {
        cache.set(cur, ignore().add(await readFile(path.join(cur, '.gitignore'), 'utf8')));
      } catch {
        cache.set(cur, null);
      }
    }
    const ig = cache.get(cur);
    if (ig) chain.push({ dir: cur, ig });
    if (path.resolve(cur) === path.resolve(root)) break;
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return chain;
}

export async function isGitIgnored(root: string, file: string, cache = new Map<string, Ignore | null>()): Promise<boolean> {
  for (const { dir, ig } of await loadIgnore(root, path.dirname(file), cache)) {
    if (ig.ignores(path.relative(dir, file).split(path.sep).join('/'))) return true;
  }
  return false;
}

export async function checkEnvLeaks(root: string, target: string, exclude: readonly string[] = []) {
  const findings: Finding[] = [];
  const cache = new Map<string, Ignore | null>();
  let scanned = 0;

  for await (const file of walk(target, { extensions: SOURCE_EXT, exclude }, root)) {
    scanned++;
    const rel = path.relative(root, file).split(path.sep).join('/');
    const base = path.basename(file);

    if (base.startsWith('.env') && !ENV_TEMPLATES.test(base)) {
      if (!(await isGitIgnored(root, file, cache))) {
        findings.push({ rule: 'env-not-gitignored', severity: 'critical', file: rel, line: 1, message: `${base} is not covered by .gitignore and will be committed` });
      }
      continue; // a git-ignored .env is exactly where secrets belong
    }

    const text = await readTextSafe(file);
    if (text === null) continue;
    for (const rule of SECRET_RULES) {
      for (const m of text.matchAll(rule.pattern)) {
        findings.push({ rule: rule.id, severity: rule.severity, file: rel, line: lineOf(text, m.index), message: `${rule.message}: ${mask(m[0])}` });
      }
    }
  }
  return { findings, scannedFiles: scanned };
}
