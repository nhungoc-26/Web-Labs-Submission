import { useEffect, useState } from 'react';

/**
 * Resolve the WebMCP ModelContext across spec revisions:
 *  - Assignment rubric / early drafts & Chrome 146–149: `navigator.modelContext`
 *    (guarded with `'modelContext' in navigator`)
 *  - Current spec & Chrome ≥150: `document.modelContext` (navigator form deprecated)
 */
export function getModelContext() {
  if (typeof navigator !== 'undefined' && 'modelContext' in navigator && navigator.modelContext) {
    return navigator.modelContext;
  }
  if (typeof document !== 'undefined' && 'modelContext' in document && document.modelContext) {
    return document.modelContext;
  }
  return null;
}

/**
 * Registers tools on mount, removes them on unmount.
 * Cleanup is belt-and-braces because the API changed between drafts:
 *   1. abort the AbortSignal passed at registration (current spec), and
 *   2. call unregisterTool(name) when the implementation still has it (rubric / older drafts).
 *
 * @returns {{ status: 'pending'|'unsupported'|'registered'|'error', names: string[], error?: string }}
 */
export function useWebMcpTools(tools) {
  const [state, setState] = useState({ status: 'pending', names: [] });

  useEffect(() => {
    const mc = getModelContext();
    if (!mc || typeof mc.registerTool !== 'function') {
      setState({ status: 'unsupported', names: [] });
      return;
    }

    const controller = new AbortController();
    const registered = [];
    let cancelled = false;

    (async () => {
      try {
        for (const tool of tools) {
          // registerTool is sync in older drafts and returns a Promise in newer ones.
          await mc.registerTool(tool, { signal: controller.signal });
          if (cancelled) break;
          registered.push(tool.name);
        }
        if (!cancelled) setState({ status: 'registered', names: [...registered] });
      } catch (err) {
        if (!cancelled) setState({ status: 'error', names: [...registered], error: err.message });
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      if (typeof mc.unregisterTool === 'function') {
        for (const tool of tools) {
          try {
            mc.unregisterTool(tool.name);
          } catch {
            /* already removed by the abort signal */
          }
        }
      }
    };
  }, [tools]);

  return state;
}
