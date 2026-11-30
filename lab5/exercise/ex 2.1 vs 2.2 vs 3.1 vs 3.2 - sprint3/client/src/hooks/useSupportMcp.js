import { useEffect } from 'react';
import { confirmAgentAction, getModelContext } from '../lib/webmcp.js';
import { postMessageToApi } from '../lib/api.js';
import { ROOM_IDS, ROOMS } from '../lib/rooms.js';

const TOOL_NAME = 'sendSupportMessage';
const MAX_LEN = 500;

// ============================================================
// EXERCISE 3.2 – Tool LÀM THAY ĐỔI STATE (đăng tin công khai)
// Luật an toàn:
// 1. Input từ agent là DỮ LIỆU KHÔNG TIN CẬY (có thể bị prompt injection):
//    validate roomId theo allowlist, giới hạn độ dài, không render HTML.
// 2. BẮT BUỘC chờ người dùng xác nhận (requestUserInteraction) TRƯỚC KHI
//    gửi request mạng. Từ chối -> throw, không gửi gì cả.
// 3. Tin được đánh dấu origin: 'agent' để mọi người trong phòng biết.
// ============================================================
export function useSupportMcp() {
  useEffect(() => {
    const modelContext = getModelContext();
    if (!modelContext) return;

    const inputSchema = {
      type: 'object',
      properties: {
        roomId: { type: 'string', enum: ROOM_IDS, description: 'Phòng chat cần đăng' },
        message: { type: 'string', maxLength: MAX_LEN, description: 'Nội dung kháng nghị công khai' },
      },
      required: ['roomId', 'message'],
    };

    const controller = new AbortController();

    try {
      // Bản Chrome mới trả về Promise -> bắt lỗi để không thành unhandled rejection
      const pending = modelContext.registerTool(
        {
          name: TOOL_NAME,
          description:
            'Post a public appeal message to a chat room. Requires explicit human confirmation before sending.',
          inputSchema,
          parameters: inputSchema,
          readOnlyHint: false,
          annotations: { readOnlyHint: false, untrustedContentHint: true },

          execute: async ({ roomId, message } = {}, client) => {
            if (!ROOM_IDS.includes(roomId)) {
              throw new Error(`roomId không hợp lệ. Cho phép: ${ROOM_IDS.join(', ')}`);
            }
            const text = String(message ?? '').trim();
            if (!text) throw new Error('message không được để trống');
            if (text.length > MAX_LEN) throw new Error(`message tối đa ${MAX_LEN} ký tự`);

            // Enforce Human Confirmation Modal for State Mutation
            const roomName = ROOMS.find((r) => r.id === roomId)?.name ?? roomId;
            const confirmed = await confirmAgentAction(client, {
              title: 'AI agent muốn đăng tin công khai',
              prompt: `Post public appeal to room ${roomId}: "${text}"?`,
              details: { roomName, text },
            });

            if (!confirmed) throw new Error('Action canceled by user');
            const doc = await postMessageToApi(roomId, text, { origin: 'agent' });
            return { ok: true, messageId: doc._id, roomId };
          },
        },
        { signal: controller.signal }
      );
      pending?.catch?.((err) => console.warn(`Không đăng ký được ${TOOL_NAME}:`, err));
    } catch (err) {
      console.warn(`Không đăng ký được ${TOOL_NAME}:`, err);
      return;
    }

    return () => {
      controller.abort();
      try {
        modelContext.unregisterTool?.(TOOL_NAME);
      } catch {
        /* đã gỡ qua AbortSignal */
      }
    };
  }, []);
}
