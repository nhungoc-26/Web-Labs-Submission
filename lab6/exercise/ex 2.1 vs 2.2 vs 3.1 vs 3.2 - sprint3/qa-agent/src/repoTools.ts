import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tool } from 'ai';
import { z } from 'zod';

/** lab6/exercise – the folder that holds the three sprint folders. */
export const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
const EDITABLE = ['ex 0.1 vs 0.2 - sprint1/src/', 'ex 1.1 vs 1.2 - sprint2/client/src/'];

function resolveRepoPath(rel: string, mustBeEditable: boolean): string {
  const abs = path.resolve(REPO_ROOT, rel);
  const relNorm = path.relative(REPO_ROOT, abs).split(path.sep).join('/');
  if (relNorm.startsWith('..') || path.isAbsolute(relNorm)) throw new Error(`"${rel}" is outside the repository`);
  if (mustBeEditable && !EDITABLE.some((p) => relNorm.startsWith(p))) throw new Error(`"${rel}" is not in an editable folder (${EDITABLE.join(', ')})`);
  return abs;
}

/** Read-only: lets the agent inspect component code after the audit/snapshot points at it. */
export const readSource = tool({
  description: 'Read a source file of Lab 6 (path relative to lab6/exercise, e.g. "ex 0.1 vs 0.2 - sprint1/src/App.tsx").',
  inputSchema: z.object({ path: z.string() }),
  execute: async ({ path: rel }) => {
    try {
      const text = await readFile(resolveRepoPath(rel, false), 'utf8');
      return { ok: true as const, path: rel, text: text.slice(0, 40_000) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : String(err) };
    }
  },
});

/**
 * State-mutating: exact search/replace patch. Gated by `toolApproval: { applyPatch: 'user-approval' }`
 * on the agent, so it never runs without an explicit human "yes".
 */
export const applyPatch = tool({
  description:
    'Propose a targeted fix: replace exactly one occurrence of `search` with `replace` in a file under the Sprint 1 or Sprint 2 client src folder. Requires human approval.',
  inputSchema: z.object({
    path: z.string(),
    search: z.string().min(1),
    replace: z.string(),
    rationale: z.string().describe('Which WCAG criterion / console error this fixes'),
  }),
  execute: async ({ path: rel, search, replace }) => {
    const abs = resolveRepoPath(rel, true);
    const text = await readFile(abs, 'utf8');
    const count = text.split(search).length - 1;
    if (count !== 1) return { ok: false as const, error: `search text found ${count} times; it must match exactly once` };
    await writeFile(abs, text.replace(search, replace));
    return { ok: true as const, path: rel };
  },
});
