// Exercise 2.2 – "Modern Gemini integration": @google/genai calling our audit server over
// remote Streamable HTTP MCP. Start the server first:  cd ../mcp-audit && npm run start:http
//
// Note: @google/genai's mcpToTool() is typed against the MCP *client* from @modelcontextprotocol/sdk.
// The "avoid v1" rule in Exercise 2.1 is about how we BUILD servers (we use the v2
// @modelcontextprotocol/server package); this client only consumes one.
import { GoogleGenAI, mcpToTool } from '@google/genai';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const url = new URL(process.env.AUDIT_MCP_URL ?? 'http://127.0.0.1:3333/mcp');
const client = new Client({ name: 'lab6-gemini-native', version: '1.0.0' });
await client.connect(new StreamableHTTPClientTransport(url));

try {
  const ai = new GoogleGenAI({}); // reads GEMINI_API_KEY / GOOGLE_API_KEY from env
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
    contents:
      'Audit Lab 6: run audit_wcag_buttons and check_env_leaks on path "." with exclude ["ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/mcp-audit/test/fixtures"]. Summarize findings by severity with file:line.',
    config: {
      tools: [mcpToTool(client)],
      automaticFunctionCalling: { maximumRemoteCalls: 6 }, // bounded, like isStepCount
    },
  });
  process.stdout.write(`${response.text ?? '(no text)'}\n`);
} finally {
  await client.close();
}
