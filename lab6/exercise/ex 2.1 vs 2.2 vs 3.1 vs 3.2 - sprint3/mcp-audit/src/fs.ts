import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next', 'playwright-report', 'test-results']);
const MAX_FILE_BYTES = 512 * 1024;

export class AuditInputError extends Error {}

/**
 * Resolve a user/agent supplied path inside the sandbox root. Rejects traversal (`../`),
 * absolute paths elsewhere and symlink-free escapes, so a prompt-injected agent cannot make
 * the tool read ~/.ssh or /etc.
 */
export async function resolveInsideRoot(root: string, target: string): Promise<string> {
  const absRoot = path.resolve(root);
  const abs = path.resolve(absRoot, target);
  const rel = path.relative(absRoot, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new AuditInputError(`Path "${target}" is outside the audit root`);
  }
  try {
    await stat(abs);
  } catch {
    throw new AuditInputError(`Path "${target}" does not exist`);
  }
  return abs;
}

export interface WalkOptions {
  extensions?: readonly string[];
  includeDotfiles?: boolean;
  exclude?: readonly string[];
  maxFiles?: number;
}

export async function* walk(dir: string, opts: WalkOptions = {}, base = dir, count = { n: 0 }): AsyncGenerator<string> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (count.n >= (opts.maxFiles ?? 5000)) return;
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).split(path.sep).join('/');
    if (opts.exclude?.some((ex) => rel === ex || rel.startsWith(`${ex}/`))) continue;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      yield* walk(full, opts, base, count);
    } else if (entry.isFile()) {
      if (!opts.includeDotfiles && entry.name.startsWith('.') && !entry.name.startsWith('.env')) continue;
      if (opts.extensions && !opts.extensions.some((ext) => entry.name.endsWith(ext)) && !entry.name.startsWith('.env')) continue;
      count.n++;
      yield full;
    }
  }
}

export async function readTextSafe(file: string): Promise<string | null> {
  const s = await stat(file);
  if (s.size > MAX_FILE_BYTES) return null;
  const buf = await readFile(file);
  if (buf.includes(0)) return null; // binary
  return buf.toString('utf8');
}

export function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}
