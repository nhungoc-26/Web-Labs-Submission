// Streamable HTTP transport, hardened per Exercise 2.1:
//  - bind to 127.0.0.1 only
//  - reject foreign Origin headers with HTTP 403 (DNS-rebinding / drive-by browser attacks)
//  - reject foreign Host headers
import { createServer, type IncomingMessage } from 'node:http';
import { Readable } from 'node:stream';
import {
  createMcpHandler,
  hostHeaderValidationResponse,
  localhostAllowedHostnames,
  localhostAllowedOrigins,
  originValidationResponse,
} from '@modelcontextprotocol/server';
import { buildServer } from './server.js';

const HOST = '127.0.0.1';
const PORT = Number(process.env.MCP_PORT ?? 3333);

const handler = createMcpHandler(() => buildServer());

export async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== '/mcp') return new Response('Not found', { status: 404 });
  return (
    hostHeaderValidationResponse(request, localhostAllowedHostnames()) ??
    originValidationResponse(request, localhostAllowedOrigins()) ??
    handler.fetch(request)
  );
}

function toWebRequest(req: IncomingMessage): Request {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
    else if (v !== undefined) headers.set(k, v);
  }
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(`http://${req.headers.host ?? `${HOST}:${PORT}`}${req.url ?? '/'}`, {
    method: req.method ?? 'GET',
    headers,
    ...(hasBody ? { body: Readable.toWeb(req) as ReadableStream, duplex: 'half' } : {}),
  } as RequestInit);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  createServer(async (req, res) => {
    try {
      const response = await handle(toWebRequest(req));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      if (response.body) Readable.fromWeb(response.body as never).pipe(res);
      else res.end();
    } catch (err) {
      console.error('[lab6-webdev-audit] http error', err);
      res.writeHead(500).end();
    }
  }).listen(PORT, HOST, () => console.error(`[lab6-webdev-audit] Streamable HTTP on http://${HOST}:${PORT}/mcp`));
}
