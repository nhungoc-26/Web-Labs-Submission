/**
 * DEV-ONLY WebMCP shim, enabled with `?webmcp=shim` when the browser has no
 * native navigator.modelContext. It lets you (or a Playwright test) act as an
 * agent from the console:
 *
 *   await __webmcp.list()
 *   await __webmcp.call('queryEvidenceTelemetry', { player: 'Himass' })
 *
 * The shim's requestUserInteraction simply runs the page callback, which opens
 * the real consent dialog — exactly the contract a native agent gets.
 * Never active in production builds unless the query flag is present.
 */
export function installDevShimIfRequested() {
  if (typeof window === 'undefined') return false;
  if ('modelContext' in navigator || 'modelContext' in document) return false;
  if (new URLSearchParams(location.search).get('webmcp') !== 'shim') return false;

  const tools = new Map();
  const client = { origin: 'agent', consentMethod: 'requestUserInteraction', requestUserInteraction: cb => cb() };

  Object.defineProperty(navigator, 'modelContext', {
    configurable: true,
    value: {
      // Mirrors the spec: throws on duplicate names; honours { signal } for removal.
      registerTool(tool, { signal } = {}) {
        if (tools.has(tool.name)) throw new Error(`Tool ${tool.name} already registered`);
        tools.set(tool.name, tool);
        signal?.addEventListener('abort', () => tools.delete(tool.name), { once: true });
      },
      unregisterTool(name) {
        tools.delete(name);
      }
    }
  });

  window.__webmcp = {
    list: () =>
      [...tools.values()].map(t => ({ name: t.name, annotations: t.annotations, inputSchema: t.inputSchema })),
    call: async (name, args) => {
      const t = tools.get(name);
      if (!t) throw new Error(`Unknown tool ${name}`);
      return t.execute(args, client);
    }
  };
  console.info('[webmcp] dev shim installed — use window.__webmcp');
  return true;
}
