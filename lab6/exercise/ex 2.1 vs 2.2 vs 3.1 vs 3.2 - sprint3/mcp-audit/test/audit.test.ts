import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { makeHandler } from '../src/server.js';
import { auditWcagButtons } from '../src/tools/auditWcagButtons.js';
import { checkEnvLeaks } from '../src/tools/checkEnvLeaks.js';
import { AuditOutputSchema } from '../src/tools/types.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, 'fixtures');
const pkgRoot = path.resolve(here, '..');

describe('check_env_leaks', () => {
  it('detects the planted access key, secret literal and VITE_*SECRET', async () => {
    const { findings } = await checkEnvLeaks(fixtures, fixtures);
    const rules = findings.map((f) => f.rule);
    expect(rules).toContain('aws-access-key');
    expect(rules).toContain('generic-secret-assignment');
    expect(rules).toContain('vite-exposed-secret');
    // secrets are masked in the report
    expect(JSON.stringify(findings)).not.toContain(['AKIA', 'IOSFODNN7EXAMPLE'].join(''));
  });

  it('flags an un-gitignored .env but accepts an ignored one and .env.example', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'leaks-'));
    await mkdir(path.join(dir, 'ignored'));
    await writeFile(path.join(dir, '.env'), 'R2_SECRET_ACCESS_KEY=abc\n');
    await writeFile(path.join(dir, '.env.example'), 'R2_SECRET_ACCESS_KEY=\n');
    await writeFile(path.join(dir, 'ignored', '.gitignore'), '.env\n');
    await writeFile(path.join(dir, 'ignored', '.env'), 'X=1\n');
    const { findings } = await checkEnvLeaks(dir, dir);
    expect(findings).toEqual([expect.objectContaining({ rule: 'env-not-gitignored', file: '.env' })]);
  });
});

describe('audit_wcag_buttons', () => {
  it('flags every planted defect and none of the good patterns', async () => {
    const { findings } = await auditWcagButtons(fixtures, fixtures);
    const byRule = (r: string) => findings.filter((f) => f.rule === r);
    expect(byRule('obsolete-center')).toHaveLength(1);
    expect(byRule('clickable-non-button')).toHaveLength(2);
    expect(byRule('button-missing-name')).toHaveLength(1);
    expect(byRule('input-missing-label')).toHaveLength(1);
    // all findings sit inside BadPostActions (lines 3–13)
    expect(findings.every((f) => f.line <= 13)).toBe(true);
  });
});

describe('tool handler error frames', () => {
  it('returns isError + structuredContent for findings', async () => {
    const res = await makeHandler('audit_wcag_buttons', auditWcagButtons, fixtures)({ path: '.', exclude: [] });
    expect(res.isError).toBe(true);
    expect(AuditOutputSchema.parse(res.structuredContent).findings.length).toBeGreaterThan(0);
  });

  it('returns isError (not a crash) for paths outside the root', async () => {
    const res = await makeHandler('check_env_leaks', checkEnvLeaks, fixtures)({ path: '../../../../etc', exclude: [] });
    expect(res.isError).toBe(true);
    expect(res.content[0]).toMatchObject({ type: 'text', text: expect.stringContaining('outside the audit root') });
  });

  it('returns isError for a missing path', async () => {
    const res = await makeHandler('check_env_leaks', checkEnvLeaks, fixtures)({ path: 'nope', exclude: [] });
    expect(res.isError).toBe(true);
  });

  it('is clean (isError=false) when the planted folder is excluded', async () => {
    const res = await makeHandler('check_env_leaks', checkEnvLeaks, fixtures)({ path: '.', exclude: ['planted'] });
    expect(res.isError).toBe(false);
  });
});

describe('stdio transport (real JSON-RPC over a child process)', () => {
  it('initializes, lists both tools and returns a structured isError result', async () => {
    const child = spawn(process.execPath, ['--import', 'tsx', 'src/stdio.ts'], {
      cwd: pkgRoot,
      env: { ...process.env, AUDIT_ROOT: fixtures },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const frames: Record<string, unknown>[] = [];
    let buf = '';
    child.stdout.on('data', (d: Buffer) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        frames.push(JSON.parse(line)); // throws if anything non-JSON hits stdout
      }
    });
    const send = (m: object) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
    const waitFor = async (id: number) => {
      for (let t = 0; t < 200; t++) {
        const f = frames.find((x) => x.id === id);
        if (f) return f as { result?: Record<string, unknown>; error?: unknown };
        await new Promise((r) => setTimeout(r, 50));
      }
      throw new Error(`timeout waiting for id ${id}`);
    };

    send({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } } });
    await waitFor(1);
    send({ method: 'notifications/initialized' });
    send({ id: 2, method: 'tools/list', params: {} });
    const list = await waitFor(2);
    const names = (list.result?.tools as { name: string }[]).map((t) => t.name).sort();
    expect(names).toEqual(['audit_wcag_buttons', 'check_env_leaks']);

    send({ id: 3, method: 'tools/call', params: { name: 'check_env_leaks', arguments: { path: 'planted' } } });
    const call = await waitFor(3);
    expect(call.result?.isError).toBe(true);
    expect(call.result?.structuredContent).toMatchObject({ ok: false });
    child.kill();
  }, 20_000);
});

describe('Streamable HTTP hardening', () => {
  it('rejects a foreign Origin with 403 and a foreign Host', async () => {
    const { handle } = await import('../src/http.js');
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} });
    const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
    const evil = await handle(new Request('http://127.0.0.1:3333/mcp', { method: 'POST', body, headers: { ...headers, origin: 'https://evil.example' } }));
    expect(evil.status).toBe(403);
    const rebinding = await handle(new Request('http://attacker.example:3333/mcp', { method: 'POST', body, headers }));
    expect(rebinding.status).toBe(403);
  });
});
