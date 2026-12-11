// Exercise 2.2 – bounded, human-in-the-loop QA agent.
//   Playwright MCP  → accessibility tree via browser_snapshot (no screenshot tokens)
//   DevTools MCP    → LCP/INP traces, network waterfall, console errors
//   lab6 audit MCP  → check_env_leaks / audit_wcag_buttons on the source
//   applyPatch      → only after the developer approves in the terminal
import { createInterface } from 'node:readline/promises';
import path from 'node:path';
import { google } from '@ai-sdk/google';
import { createMCPClient, type MCPClient } from '@ai-sdk/mcp';
import { Experimental_StdioMCPTransport as StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';
import { ToolLoopAgent, isStepCount, type ModelMessage } from 'ai';
import { applyPatch, readSource, REPO_ROOT } from './repoTools.js';

const target = process.env.QA_TARGET_URL ?? 'http://127.0.0.1:5173';
const modelId = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';

const AUDIT_DIR = path.resolve(import.meta.dirname, '../../mcp-audit');
const FIXTURES = path.relative(REPO_ROOT, path.join(AUDIT_DIR, 'test/fixtures')).split(path.sep).join('/');

const stdio = (command: string, args: string[], extra: { env?: Record<string, string>; cwd?: string } = {}) =>
  createMCPClient({
    transport: new StdioMCPTransport({
      command,
      args,
      ...(extra.cwd ? { cwd: extra.cwd } : {}),
      ...(extra.env ? { env: { ...process.env, ...extra.env } as Record<string, string> } : {}),
    }),
  });

const clients: MCPClient[] = [];
try {
  const [playwright, devtools, audit] = await Promise.all([
    stdio('npx', ['-y', '@playwright/mcp@latest', '--headless', '--isolated']),
    stdio('npx', ['-y', 'chrome-devtools-mcp@latest', '--headless', '--isolated']),
    stdio('npx', ['tsx', 'src/stdio.ts'], { cwd: AUDIT_DIR, env: { AUDIT_ROOT: REPO_ROOT } }),
  ]);
  clients.push(playwright, devtools, audit);

  const tools = {
    ...(await playwright.tools()),
    ...(await devtools.tools()),
    ...(await audit.tools()),
    readSource,
    applyPatch,
  };

  const agent = new ToolLoopAgent({
    model: google(modelId),
    instructions: [
      'You are a QA engineer for the Lab 6 React 19 social evidence feed (Sprint 1 app). Goal: find and fix WCAG 2.2 AA and runtime problems.',
      `1. Open ${target} with Playwright and call browser_snapshot; reason over the accessibility tree, not pixels.`,
      '2. Use chrome-devtools tools to record a performance trace (LCP, INP) and list console errors and failed/oversized network requests (check CORS headers).',
      `3. Run audit_wcag_buttons and check_env_leaks on path "." with exclude ["${FIXTURES}"].`,
      '4. For each real problem, readSource the component and propose ONE minimal applyPatch with a rationale. Only files under "ex 0.1 vs 0.2 - sprint1/src" or "ex 1.1 vs 1.2 - sprint2/client/src" may be patched.',
      '5. Finish with a short report: findings (severity, WCAG criterion, file:line), metrics, patches proposed.',
    ].join('\n'),
    tools,
    stopWhen: isStepCount(20), // hard cap – no runaway token spend
    toolApproval: { applyPatch: 'user-approval' }, // human-in-the-loop for disk writes
  });

  const rl = createInterface({ input: process.stdin, output: process.stderr });
  const messages: ModelMessage[] = [{ role: 'user', content: `Run the QA loop against ${target}.` }];

  // Each pass runs until the step cap, completion, or a pending approval.
  for (let round = 0; round < 5; round++) {
    const result = await agent.generate({ messages });
    messages.push(...result.response.messages);

    const pending = result.content.filter((p) => p.type === 'tool-approval-request');
    if (pending.length === 0) {
      process.stdout.write(`\n${result.text}\n`);
      break;
    }

    const responses = [];
    for (const req of pending) {
      const input = req.toolCall.input as { path: string; search: string; replace: string; rationale: string };
      process.stderr.write(`\n--- applyPatch → ${input.path}\nWHY: ${input.rationale}\n- ${input.search}\n+ ${input.replace}\n`);
      const answer = (await rl.question('Apply this patch? [y/N] ')).trim().toLowerCase();
      responses.push({ type: 'tool-approval-response' as const, approvalId: req.approvalId, approved: answer === 'y' });
    }
    messages.push({ role: 'tool', content: responses });
  }
  rl.close();
} finally {
  await Promise.allSettled(clients.map((c) => c.close()));
}
