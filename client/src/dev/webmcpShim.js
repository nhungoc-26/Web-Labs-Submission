import { requestConsent } from '../lib/consent.js';
import { getModelContext } from '../lib/webmcp.js';

// ============================================================
// SHIM CHỈ DÙNG KHI DEV: giả lập navigator.modelContext cho trình duyệt
// chưa hỗ trợ WebMCP, để test tool bằng <AgentPanel> (đóng vai AI agent).
// Nếu trình duyệt đã có modelContext thật thì KHÔNG cài shim.
// ============================================================
export function installWebMcpShim() {
  if (getModelContext()) return false;

  const tools = new Map();
  const listeners = new Set();
  let snapshot = [];

  const emit = () => {
    snapshot = [...tools.values()];
    listeners.forEach((fn) => fn());
  };

  const modelContext = {
    __shim: true,

    registerTool(tool, { signal } = {}) {
      if (tools.has(tool.name)) {
        throw new Error(`Tool "${tool.name}" đã được đăng ký`);
      }
      tools.set(tool.name, tool);
      emit();
      signal?.addEventListener('abort', () => {
        if (tools.get(tool.name) === tool) {
          tools.delete(tool.name);
          emit();
        }
      });
    },

    unregisterTool(name) {
      if (tools.delete(name)) emit();
    },

    // Dạng trên slide: requestUserInteraction({ type: 'confirm', prompt })
    requestUserInteraction({ prompt } = {}) {
      return requestConsent({ title: 'Xác nhận hành động của agent', prompt });
    },

    // ---- API riêng của shim cho AgentPanel ----
    __subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    __getTools() {
      return snapshot;
    },
    async __invoke(name, input) {
      const tool = tools.get(name);
      if (!tool) throw new Error(`Không có tool "${name}"`);
      // client theo draft WebMCP: requestUserInteraction(callback) chạy UI của trang
      const client = { requestUserInteraction: (callback) => callback() };
      return tool.execute(input, client);
    },
  };

  Object.defineProperty(navigator, 'modelContext', {
    value: modelContext,
    configurable: true,
  });
  console.info('🧩 WebMCP shim đã được cài (chỉ chế độ dev).');
  return true;
}
