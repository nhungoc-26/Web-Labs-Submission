import { useEffect } from 'react';
import { getModelContext } from '../lib/webmcp.js';
import { PLAYERS, queryClips } from '../lib/clips.js';

const TOOL_NAME = 'searchEvidenceClips';

// ============================================================
// EXERCISE 3.1 – Expose React tool qua navigator.modelContext (W3C WebMCP)
// Lab 4 tối ưu HTML/ARIA cho NGƯỜI dùng; Lab 5 mở tool cho AI AGENT.
// Tool CHỈ ĐỌC (readOnlyHint: true) -> agent gọi được mà không cần hỏi.
// ============================================================
export function useEvidenceMcp() {
  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) return; // trình duyệt chưa hỗ trợ WebMCP: bỏ qua, trang vẫn chạy

    const inputSchema = {
      type: 'object',
      properties: {
        player: {
          type: 'string',
          enum: PLAYERS,
          description: 'Tên người chơi. Bỏ trống để lấy tất cả.',
        },
        type: {
          type: 'string',
          enum: ['handcam', 'telemetry', 'replay'],
          description: 'Loại bằng chứng (tuỳ chọn).',
        },
      },
    };

    // Bản draft mới dùng AbortSignal để gỡ tool; vẫn gọi unregisterTool() như slide
    const controller = new AbortController();

    try {
      // Bản Chrome mới trả về Promise -> bắt lỗi để không thành unhandled rejection
      const pending = modelContext.registerTool(
        {
          name: TOOL_NAME,
          description: 'Query FPS telemetry and handcam clips by player',
          inputSchema,
          parameters: inputSchema, // tên field theo slide
          readOnlyHint: true,
          annotations: { readOnlyHint: true },
          // Trình duyệt KHÔNG tự validate input theo schema -> tự kiểm tra
          execute: async ({ player, type } = {}) => {
            if (player && !PLAYERS.includes(player)) {
              throw new Error(`player phải là một trong: ${PLAYERS.join(', ')}`);
            }
            return queryClips(player, { type });
          },
        },
        { signal: controller.signal }
      );
      pending?.catch?.((err) => console.warn(`Không đăng ký được ${TOOL_NAME}:`, err));
    } catch (err) {
      console.warn(`Không đăng ký được ${TOOL_NAME}:`, err);
      return;
    }

    // Teardown khi unmount
    return () => {
      controller.abort();
      try {
        modelContext.unregisterTool?.(TOOL_NAME);
      } catch {
        /* đã được gỡ qua AbortSignal */
      }
    };
  }, []);
}
