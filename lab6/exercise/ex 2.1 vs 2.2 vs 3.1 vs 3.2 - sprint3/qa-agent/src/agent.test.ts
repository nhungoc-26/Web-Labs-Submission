import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ToolLoopAgent, isStepCount } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { describe, expect, it } from 'vitest';
import { applyPatch, readSource, REPO_ROOT } from './repoTools.js';

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 5, text: 5, reasoning: 0 },
};
const toolCall = (toolName: string, input: object, id = Math.random().toString(36).slice(2)) => ({
  content: [{ type: 'tool-call' as const, toolCallId: id, toolName, input: JSON.stringify(input) }],
  finishReason: { unified: 'tool-calls' as const, raw: undefined },
  usage,
  warnings: [],
});

describe('bounded agent loop', () => {
  it('stops at isStepCount(20) even if the model never stops calling tools', async () => {
    const model = new MockLanguageModelV4({ doGenerate: async () => toolCall('readSource', { path: 'ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/AGENTS.md' }) });
    const agent = new ToolLoopAgent({ model, tools: { readSource }, stopWhen: isStepCount(20) });
    const result = await agent.generate({ prompt: 'loop forever' });
    expect(result.steps).toHaveLength(20);
  });

  it('pauses applyPatch for human approval and does not write to disk', async () => {
    const file = 'ex 0.1 vs 0.2 - sprint1/src/components/PostCard.tsx';
    const before = await readFile(path.join(REPO_ROOT, file), 'utf8');
    const model = new MockLanguageModelV4({
      doGenerate: async () => toolCall('applyPatch', { path: file, search: 'Chia sẻ', replace: 'HACKED', rationale: 'test' }),
    });
    const agent = new ToolLoopAgent({
      model,
      tools: { applyPatch },
      stopWhen: isStepCount(20),
      toolApproval: { applyPatch: 'user-approval' },
    });
    const result = await agent.generate({ prompt: 'patch it' });
    expect(result.content.some((p) => p.type === 'tool-approval-request')).toBe(true);
    expect(await readFile(path.join(REPO_ROOT, file), 'utf8')).toBe(before);
  });

  it('applyPatch refuses paths outside the Sprint 1/2 client src folders', async () => {
    const exec = applyPatch.execute;
    if (!exec) throw new Error('missing execute');
    await expect(exec({ path: '../../etc/passwd', search: 'a', replace: 'b', rationale: 'x' }, { toolCallId: '1', messages: [] } as never)).rejects.toThrow(/outside/);
    await expect(exec({ path: 'ex 1.1 vs 1.2 - sprint2/server/src/app.ts', search: 'a', replace: 'b', rationale: 'x' }, { toolCallId: '1', messages: [] } as never)).rejects.toThrow(/not in an editable folder/);
  });
});
