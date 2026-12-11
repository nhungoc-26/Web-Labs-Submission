import path from 'node:path';
import { McpServer, type CallToolResult } from '@modelcontextprotocol/server';
import { z } from 'zod/v4';
import { AuditInputError, resolveInsideRoot } from './fs.js';
import { auditWcagButtons } from './tools/auditWcagButtons.js';
import { checkEnvLeaks } from './tools/checkEnvLeaks.js';
import { AuditOutputSchema, type AuditOutput, type Finding } from './tools/types.js';

/** Default audit root: lab6/exercise (all three sprint folders). Override with AUDIT_ROOT. */
export const AUDIT_ROOT = process.env.AUDIT_ROOT ?? path.resolve(import.meta.dirname, '../../..');

const InputSchema = z.object({
  path: z.string().default('.').describe('Directory or file to scan, relative to the audit root. Absolute paths outside the root are rejected.'),
  exclude: z.array(z.string()).default([]).describe('Root-relative path prefixes to skip, e.g. ["ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/mcp-audit/test/fixtures"].'),
});

function summarize(tool: string, out: AuditOutput): string {
  if (out.error) return `${tool}: ${out.error}`;
  if (out.ok) return `${tool}: no findings in ${out.scannedFiles} files.`;
  const lines = out.findings.slice(0, 50).map((f: Finding) => `- [${f.severity}] ${f.rule} ${f.file}:${f.line} – ${f.message}`);
  return `${tool}: ${out.findings.length} finding(s) in ${out.scannedFiles} files.\n${lines.join('\n')}`;
}

/**
 * Wraps a scanner so that:
 *  - findings  → isError: true + structuredContent (the host LLM can read and fix them)
 *  - bad input → isError: true with a readable message (NOT a thrown protocol error), so the
 *                model can self-correct (e.g. retry with a valid path)
 */
export function makeHandler(tool: string, scan: typeof checkEnvLeaks, root = AUDIT_ROOT) {
  return async ({ path: target, exclude }: z.infer<typeof InputSchema>): Promise<CallToolResult> => {
    let out: AuditOutput;
    try {
      const abs = await resolveInsideRoot(root, target);
      const { findings, scannedFiles } = await scan(root, abs, exclude);
      out = { ok: findings.length === 0, scannedFiles, findings };
    } catch (err) {
      if (!(err instanceof AuditInputError)) console.error(`[${tool}]`, err); // stderr only – stdout is JSON-RPC
      out = { ok: false, scannedFiles: 0, findings: [], error: err instanceof Error ? err.message : String(err) };
    }
    return {
      content: [{ type: 'text', text: summarize(tool, out) }],
      structuredContent: out,
      isError: !out.ok,
    };
  };
}

export function buildServer(root = AUDIT_ROOT): McpServer {
  const server = new McpServer({ name: 'lab6-webdev-audit', version: '1.0.0' }, { capabilities: { tools: {} } });

  server.registerTool(
    'check_env_leaks',
    {
      title: 'Check for leaked secrets',
      description:
        'Scans source files for hardcoded secrets (cloud keys, private keys, tokens, VITE_* secrets) and .env files that are not git-ignored. Returns isError=true with structured findings when anything is found.',
      inputSchema: InputSchema,
      outputSchema: AuditOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    makeHandler('check_env_leaks', checkEnvLeaks, root),
  );

  server.registerTool(
    'audit_wcag_buttons',
    {
      title: 'Audit interactive elements (WCAG 2.2 AA)',
      description:
        'Parses .tsx/.jsx/.html and reports clickable <div>/<span>, buttons without accessible names, inputs without labels and obsolete <center>. Returns isError=true with structured findings when violations exist.',
      inputSchema: InputSchema,
      outputSchema: AuditOutputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    makeHandler('audit_wcag_buttons', auditWcagButtons, root),
  );

  return server;
}
